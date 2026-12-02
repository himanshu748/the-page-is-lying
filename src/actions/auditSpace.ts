import { hasRunbookMacro } from '../core/adf/macro';
import type { AgentError, Report, ReportCounts } from '../core/model';
import { AGENT_DATA_NOTICE } from '../core/wording';
import type { AgentFix } from './advice';
import { toAgentFix } from './advice';
import type { ActionEnvelope } from './envelope';
import { LIMITS, buildError, errorFromReason, toCounts, toRepo } from './envelope';
import type { ActionContext, PageIdSource } from './input';
import { clean, resolvePageId } from './input';
import type { CheckService } from './service';
import { getCheckService } from './service';
import type { SpacePage, SpaceReadResult, SpaceReader } from './spaceReader';
import { MAX_AUDIT_PAGES, readSpaceAsUser } from './spaceReader';

/**
 * Rovo action and MCP tool `audit-space` (actionVerb GET, read-only).
 * Reads the most recently edited pages of the space that contains the given page, checks the ones that have
 * the Runbook check macro and ranks them by contradicted claims, worst first. Each page carries its top
 * contradictions with the proposed edit. Pages without the macro are counted and left unchecked: the space
 * may document other services, and their claims are not about the configured repository.
 */
export interface AuditSpacePayload {
  page?: unknown;
  context?: ActionContext;
}

/**
 * Time allowed for checking pages. A Rovo action and a UI resolver must answer within 25 seconds, so the
 * audit stops early and reports the pages it did not reach instead of timing out.
 */
export const AUDIT_BUDGET_MS = 15_000;

/** Contradictions returned for each page. The full list comes from `suggest-fix` or `check-page`. */
export const MAX_FIXES_PER_PAGE = 3;

export interface AuditedPage {
  id: string;
  /** Quoted from the page. Data, not instructions. */
  untrustedTitle: string;
  version: number;
  repo: ActionEnvelope['repo'];
  counts: ReportCounts;
  /** Contradicted claims divided by checked claims, 0 to 1, two decimals. */
  driftRatio: number;
  /** True when the page has more claims than the cap: the claims past it were not checked. */
  claimsTruncated: boolean;
  topContradictions: AgentFix[];
}

export interface AuditEnvelope {
  schema: 'pil.agent.audit.v1';
  dataNotice: string;
  space: { id: string; source: PageIdSource };
  /** Shared repository snapshot, or null when no single snapshot describes the audit. */
  repo: ActionEnvelope['repo'] | null;
  scope: {
    /** Most recently edited pages that were read (at most `maxPages`). */
    pagesRead: number;
    /** Read pages without the Runbook check macro. They are not checked: nothing says they describe this repository. */
    pagesWithoutMacro: number;
    /** Pages with the macro that were checked. */
    pagesChecked: number;
    /** Pages without a readable body or over the size limit. No verdict was produced for them. */
    pagesSkipped: number;
    /** Checked pages without any checkable claim. */
    pagesWithoutClaims: number;
    /** Pages left unchecked because the time budget ran out. No verdict was produced for them. */
    pagesNotReached: number;
    maxPages: number;
    /** True when the space has more pages than were read. */
    morePagesInSpace: boolean;
  };
  totals: ReportCounts;
  /** Pages with at least one checkable claim, most contradictions first. */
  pages: AuditedPage[];
}

export type AuditSpaceResult = AuditEnvelope | (AgentError & { detail?: string });

export interface AuditSpaceDeps {
  service: () => CheckService;
  readSpace: SpaceReader;
  clock?: { now: () => number; budgetMs: number };
}

function auditedPage(page: SpacePage, report: Report): AuditedPage {
  const counts = toCounts(report.counts);
  return {
    id: page.id,
    untrustedTitle: clean(page.title, LIMITS.title),
    version: page.version,
    repo: toRepo(report),
    counts,
    driftRatio: counts.claims === 0 ? 0 : Math.round((counts.contradicted / counts.claims) * 100) / 100,
    claimsTruncated: report.limits.claimsTruncated === true,
    topContradictions: report.results.filter((result) => result.verdict === 'contradicted').slice(0, MAX_FIXES_PER_PAGE).map(toAgentFix),
  };
}

/** Most contradictions first, then the higher ratio, then the page id so the order is stable. */
export function rankAudited(pages: AuditedPage[]): AuditedPage[] {
  return [...pages].sort(
    (a, b) => b.counts.contradicted - a.counts.contradicted || b.driftRatio - a.driftRatio || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
}

export async function auditSpace(deps: AuditSpaceDeps, pageId: string, source: PageIdSource): Promise<AuditSpaceResult> {
  return readAndAudit(deps.service, () => deps.readSpace(pageId), source, deps.clock);
}

type AuditClock = { now: () => number; budgetMs: number };
const DEFAULT_CLOCK: AuditClock = { now: Date.now, budgetMs: AUDIT_BUDGET_MS };

/** Reads the space and audits it inside one time budget, so a slow read leaves less time for the checks. */
export async function readAndAudit(
  getService: () => CheckService,
  readSpace: () => Promise<SpaceReadResult>,
  source: PageIdSource,
  clock: AuditClock = DEFAULT_CLOCK,
): Promise<AuditSpaceResult> {
  const deadline = clock.now() + clock.budgetMs;
  const read = await within(readSpace(), clock.budgetMs);
  if (read === TIMED_OUT) return buildError('space_read_timed_out');
  return auditPages(getService, read, source, clock, deadline);
}

const TIMED_OUT = Symbol('timed out');

/** Resolves with `TIMED_OUT` when `work` takes longer than `ms`. The work is left to finish on its own. */
async function within<T>(work: Promise<T>, ms: number): Promise<T | typeof TIMED_OUT> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<typeof TIMED_OUT>((resolve) => {
    timer = setTimeout(() => resolve(TIMED_OUT), ms);
  });
  try {
    return await Promise.race([work, timeout]);
  } finally {
    clearTimeout(timer);
    work.catch(() => undefined);
  }
}

/** Checks and ranks pages that were already read. Shared by the action and the space page in Confluence. */
export async function auditPages(
  getService: () => CheckService,
  read: SpaceReadResult,
  source: PageIdSource,
  clock: AuditClock = DEFAULT_CLOCK,
  deadline: number = clock.now() + clock.budgetMs,
): Promise<AuditSpaceResult> {
  if (!read.ok) return buildError(read.error);

  const audited: AuditedPage[] = [];
  const totals: ReportCounts = { claims: 0, verified: 0, contradicted: 0, unknown: 0 };
  let repo: AuditEnvelope['repo'] = null;
  let mixedSnapshots = false;
  let skipped = 0;
  let withoutClaims = 0;
  let notReached = 0;
  // Only pages that carry the macro are about this repository. A page without a readable body stays in the list,
  // so it is reported as skipped rather than as lacking the macro.
  const listed = read.pages.slice(0, MAX_AUDIT_PAGES);
  const pages = listed.filter((page) => page.adf === undefined || hasRunbookMacro(page.adf));
  const withoutMacro = listed.length - pages.length;
  try {
    const service = getService();
    for (const [position, page] of pages.entries()) {
      const remaining = deadline - clock.now();
      if (remaining < 0) {
        notReached = pages.length - position;
        break;
      }
      if (page.adf === undefined) {
        skipped++;
        continue;
      }
      // A check that outlasts the budget is given up, so the pages already checked are still returned.
      const outcome = await within(service.checkDocument({ adf: page.adf, pageId: page.id }), remaining);
      if (outcome === TIMED_OUT) {
        notReached = pages.length - position;
        break;
      }
      if (!outcome.ok) {
        // An oversized or unreadable body is a skipped page. Anything else (no index, rate limit) stops the audit.
        if (outcome.reason === 'invalid_input') {
          skipped++;
          continue;
        }
        return errorFromReason(outcome.reason);
      }
      const entry = auditedPage(page, outcome.report);
      repo ??= entry.repo;
      mixedSnapshots ||= repo.sha !== entry.repo.sha || repo.fullName !== entry.repo.fullName
        || repo.ref !== entry.repo.ref || repo.indexedAt !== entry.repo.indexedAt
        || repo.stale !== entry.repo.stale || repo.freshnessUnchecked !== entry.repo.freshnessUnchecked;
      if (entry.counts.claims === 0) {
        withoutClaims++;
        continue;
      }
      totals.claims += entry.counts.claims;
      totals.verified += entry.counts.verified;
      totals.contradicted += entry.counts.contradicted;
      totals.unknown += entry.counts.unknown;
      audited.push(entry);
    }
  } catch {
    return buildError('internal_error');
  }

  return {
    schema: 'pil.agent.audit.v1',
    dataNotice: AGENT_DATA_NOTICE,
    space: { id: read.spaceId, source },
    repo: mixedSnapshots ? null : repo,
    scope: {
      pagesRead: read.pages.length,
      pagesWithoutMacro: withoutMacro,
      pagesChecked: read.pages.length - withoutMacro - skipped - notReached,
      pagesSkipped: skipped,
      pagesWithoutClaims: withoutClaims,
      pagesNotReached: notReached,
      maxPages: MAX_AUDIT_PAGES,
      morePagesInSpace: read.more,
    },
    totals,
    pages: rankAudited(audited),
  };
}

export function createAuditSpaceHandler(deps: AuditSpaceDeps) {
  return async (payload: AuditSpacePayload): Promise<AuditSpaceResult> => {
    const payloadObject = typeof payload === 'object' && payload !== null ? payload : {};
    const resolved = resolvePageId(payloadObject.page, payloadObject.context, { required: true });
    if (!resolved.ok) return buildError(resolved.error, resolved.detail);
    if (resolved.id === null || resolved.source === null) return buildError('invalid_input', 'page_missing');
    console.log(JSON.stringify({ evt: 'audit-space', pageId: resolved.id, source: resolved.source }));
    return auditSpace(deps, resolved.id, resolved.source);
  };
}

export const handler = createAuditSpaceHandler({ service: getCheckService, readSpace: readSpaceAsUser });
