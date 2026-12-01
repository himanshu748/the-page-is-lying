import type { AgentError, ReasonCode } from '../core/model';
import type { ActionEnvelope } from './envelope';
import { buildEnvelope, buildError, errorFromReason } from './envelope';
import type { ActionContext } from './input';
import { resolvePageId } from './input';
import type { PageReader } from './pageReader';
import { readPageAsUser } from './pageReader';
import type { CheckService } from './service';
import { getCheckService } from './service';

/**
 * Rovo action and MCP tool `check-page` (actionVerb GET, read-only).
 * Page id: Atlassian-provided context first, validated LLM input only as a fallback.
 */
export interface CheckPagePayload {
  page?: unknown;
  context?: ActionContext;
}

export interface CheckPageDeps {
  service: () => CheckService;
  readPage: PageReader;
}

export type CheckPageResult = (ActionEnvelope & { freshnessFailure?: ReasonCode }) | (AgentError & { detail?: string });

export function createCheckPageHandler(deps: CheckPageDeps, preferInput = false) {
  return async (payload: CheckPagePayload): Promise<CheckPageResult> => {
    const payloadObject = typeof payload === 'object' && payload !== null ? payload : {};
    const resolved = resolvePageId(payloadObject.page, payloadObject.context, { required: true, preferInput });
    if (!resolved.ok) return buildError(resolved.error, resolved.detail);
    if (resolved.id === null || resolved.source === null) return buildError('invalid_input', 'page_missing');

    console.log(JSON.stringify({ evt: 'check-page', pageId: resolved.id, source: resolved.source }));
    const read = await deps.readPage(resolved.id);
    if (!read.ok) return buildError(read.error);

    try {
      const outcome = await deps.service().checkDocument({ adf: read.page.adf, pageId: read.page.id });
      if (!outcome.ok) return errorFromReason(outcome.reason);
      const envelope = buildEnvelope(outcome.report, {
        id: read.page.id,
        title: read.page.title,
        version: read.page.version,
        source: resolved.source,
      });
      return outcome.freshnessFailure === undefined ? envelope : { ...envelope, freshnessFailure: outcome.freshnessFailure };
    } catch {
      return buildError('internal_error');
    }
  };
}

const deps = { service: getCheckService, readPage: readPageAsUser };

export const handler = createCheckPageHandler(deps);

export function createCheckReceiptHandler(deps: CheckPageDeps) {
  const check = createCheckPageHandler(deps, true);
  return async (payload: CheckPagePayload) => {
    const checked = await check(payload);
    if ('error' in checked) return checked;
    const { dataNotice, page, repo, counts, limits, results, freshnessFailure } = checked;
    return {
      schema: 'pil.check-receipt.v1',
      dataNotice,
      page,
      repo,
      counts,
      limits,
      freshness: freshnessFailure !== undefined ? { state: 'failed', reason: freshnessFailure }
        : { state: repo.stale ? 'stale' : repo.freshnessUnchecked ? 'unchecked' : 'no_known_newer_commit' },
      citations: results.map(({ claimId, verdict, untrustedClaimText, evidence }) => ({
        claimId, verdict, untrustedClaimText,
        evidence: evidence.map(({ id, kind, file, line, permalink }) => ({ id, kind, file, line, permalink })),
      })),
    };
  };
}

export const receipt = createCheckReceiptHandler(deps);
