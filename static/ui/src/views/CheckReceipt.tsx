import { useRef, useState } from 'react';
import type { ReasonCode, Report } from '@core/model';
import type { PageInfo } from '../../../../src/resolvers/contract';
import { STATUS_LABEL } from '../status';

function freshnessReason(reason: ReasonCode): string {
  if (reason === 'repo_not_found_or_private') return 'the indexed ref was not found or is not accessible';
  if (reason === 'index_missing') return 'the repository host could not resolve the indexed ref';
  return reason.replaceAll('_', ' ');
}

function receiptText(report: Report, page: PageInfo | undefined, freshnessFailure?: ReasonCode) {
  const { repo, counts, limits } = report;
  const lines = [
    'Runbook check receipt',
    page ? `Page: ${page.title} (ID ${page.id}, version ${page.version})` : 'Page version unavailable',
    `Code: ${repo.fullName} @ ${repo.sha} (${repo.ref})`,
    `Index built: ${repo.indexedAt}`,
    freshnessFailure
      ? `Freshness check failed: ${freshnessReason(freshnessFailure)}.`
      : report.stale ? 'Index is stale.' : report.freshnessUnchecked ? 'Index freshness could not be checked.' : 'No newer commit was known at check time.',
    counts.claims === 0
      ? '0 claims found.'
      : `${counts.verified} verified, ${counts.contradicted} contradicted, ${counts.unknown} without evidence.`,
  ];
  if (limits.claimsTruncated || limits.indexTruncated || limits.filesSkipped) {
    lines.push('Coverage is incomplete; this receipt does not certify the whole runbook.');
  }
  for (const result of report.results) {
    lines.push('', `${STATUS_LABEL[result.verdict]}: ${result.claim.raw}`, result.statement);
    for (const evidence of result.evidence) {
      if (evidence.permalink) lines.push(`  ${evidence.kind}: ${evidence.permalink}`);
    }
  }
  return lines.join('\n');
}

export function CheckReceipt({ report, page, freshnessFailure }: { report: Report; page: PageInfo | undefined; freshnessFailure: ReasonCode | undefined }) {
  const field = useRef<HTMLTextAreaElement>(null);
  const [notice, setNotice] = useState('');
  const receipt = receiptText(report, page, freshnessFailure);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(receipt);
      setNotice('Receipt copied.');
    } catch {
      field.current?.focus();
      field.current?.select();
      setNotice('Text selected. Copy it with your keyboard or device menu.');
    }
  };
  return (
    <details className="check-receipt">
      <summary>Check receipt</summary>
      <p>Share the checked page version, code revision and verdict evidence as plain text.</p>
      <textarea ref={field} aria-label="Runbook check receipt" readOnly rows={8} value={receipt} />
      <button type="button" className="btn" onClick={() => void copy()}>Copy receipt</button>
      <p role="status">{notice}</p>
    </details>
  );
}
