/**
 * check-receipt end to end with the REAL extractor, the REAL index builder and the demo runbook.
 * Only the page reader and index loader are replaced, so the receipt is produced by the same
 * pipeline the macro, Rovo actions and MCP tools share. This is a local test, not a production run.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createCheckPageHandler, createCheckReceiptHandler } from '../../src/actions/checkPage';
import type { PageReader } from '../../src/actions/pageReader';
import { buildRepoIndex } from '../../src/core/index/build';
import type { RepoIndex } from '../../src/core/model';
import { createAgentService } from '../../src/service/agentService';
import type { CheckDeps } from '../../src/service/check';
import { createClaimExtractor } from '../../src/service/extractor';

const root = join(import.meta.dirname, '..', '..');
const demoRepo = join(root, 'demo', 'payments-api');
const confluence = join(root, 'demo', 'confluence');

function readFiles(dir: string, base = dir, out: { path: string; text: string }[] = []): { path: string; text: string }[] {
  for (const name of readdirSync(dir).sort()) {
    if (name === 'node_modules' || name === '.git') continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) readFiles(full, base, out);
    else out.push({ path: full.slice(base.length + 1), text: readFileSync(full, 'utf8') });
  }
  return out;
}

const SHA = '3f2c1a9d0e5b7c8a1b2c3d4e5f60718293a4b5c6';
function demoIndex(): RepoIndex {
  const files = readFiles(demoRepo);
  return buildRepoIndex(files, {
    repo: { provider: 'github', fullName: 'himanshu748/payments-api', ref: 'main', sha: SHA, indexedAt: '2026-12-01T10:00:00.000Z' },
    stats: { filesIndexed: files.length, filesSkipped: 0, truncated: false },
  });
}

const index = demoIndex();
const deps: CheckDeps = {
  indexLoader: { loadIndex: async () => ({ ok: true, index, stale: false }) },
  extractor: createClaimExtractor(),
  clock: { now: () => new Date('2026-12-01T12:00:00.000Z') },
};
const service = createAgentService(deps);

const pageReader = (file: string): PageReader => async (pageId) => ({
  ok: true,
  page: { id: pageId, title: 'Payments API runbook', version: 4, adf: JSON.parse(readFileSync(join(confluence, file), 'utf8')) },
});

interface Expected { counts: { claims: number; verified: number; contradicted: number; unknown: number } }
const expected = (file: string) => JSON.parse(readFileSync(join(confluence, file), 'utf8')) as Expected;

describe('check-receipt over the real pipeline', () => {
  it.each([
    ['broken runbook', 'payments-api-runbook.adf.json', 'expected-results.json'],
    ['fixed runbook', 'payments-api-runbook.fixed.adf.json', 'expected-results.fixed.json'],
  ])('%s: counts match the golden expectations and the receipt pins page and commit', async (_n, page, exp) => {
    const receipt = createCheckReceiptHandler({ service: () => service, readPage: pageReader(page) });
    const out = await receipt({ page: '8617986' });
    if ('error' in out) throw new Error(`unexpected error ${out.error}`);
    expect(out.schema).toBe('pil.check-receipt.v1');
    expect(out.counts).toMatchObject(expected(exp).counts);
    expect(out.page).toMatchObject({ id: '8617986', version: 4, source: 'input' });
    expect(out.repo.sha).toBe(SHA);
    expect(out.freshness).toEqual({ state: 'no_known_newer_commit' });
    expect(out.citations).toHaveLength(expected(exp).counts.claims);
  });

  it('cites src/routes.ts:88 for the contradicted POST /v1/charge claim', async () => {
    const receipt = createCheckReceiptHandler({ service: () => service, readPage: pageReader('payments-api-runbook.adf.json') });
    const out = await receipt({ page: '8617986' });
    if ('error' in out) throw new Error(out.error);
    const charge = out.citations.find((c) => c.untrustedClaimText === 'POST /v1/charge');
    expect(charge?.verdict).toBe('contradicted');
    expect(charge?.evidence.map((e) => `${e.file}:${e.line}`)).toContain('src/routes.ts:88');
  });

  it('returns the same verdicts and evidence ids as check-page for the same page and index', async () => {
    const readPage = pageReader('payments-api-runbook.adf.json');
    const page = await createCheckPageHandler({ service: () => service, readPage }, true)({ page: '8617986' });
    const receipt = await createCheckReceiptHandler({ service: () => service, readPage })({ page: '8617986' });
    if ('error' in page || 'error' in receipt) throw new Error('unexpected error');
    const fromPage = page.results.map((r) => [r.claimId, r.verdict, r.evidence.map((e) => e.id)]);
    const fromReceipt = receipt.citations.map((c) => [c.claimId, c.verdict, c.evidence.map((e) => e.id)]);
    expect(fromReceipt).toEqual(fromPage);
  });
});
