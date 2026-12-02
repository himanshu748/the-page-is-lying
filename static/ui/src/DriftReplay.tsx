import { useState } from 'react';
import { buildRepoIndex } from '@core/index/build';
import beforeSource from '../../../demo/fixtures/json-server-before.txt?raw';
import afterSource from '../../../demo/fixtures/json-server-after.txt?raw';
import licenseUrl from '../../../demo/fixtures/json-server-LICENSE.txt?no-inline';

const repo = 'typicode/json-server';
const beforeSha = '9efcee25097f56e41516526cbc6d382caaded089';
const afterSha = '959edc8059279a19cb9bf19ce53e85af9f81e47f';
const path = 'src/app.ts';
const commit = `https://github.com/${repo}/commit/${afterSha}`;
const runbooks = [
  { title: 'Browser smoke test', text: 'The homepage embeds the icon. Do not probe GET /favicon.ico as a dedicated route.', method: 'GET', path: '/favicon.ico' },
  { title: 'Edge cache runbook', text: 'There is no dedicated GET /favicon.ico handler to include in the cache policy.', method: 'GET', path: '/favicon.ico' },
  { title: 'Homepage availability check', text: 'Probe the dedicated GET / handler.', method: 'GET', path: '/' },
];

function routes(text: string, sha: string) {
  return buildRepoIndex([{ path, text }], {
    repo: { provider: 'github', fullName: repo, ref: sha, sha, indexedAt: '2026-11-27T00:00:00Z' },
    stats: { filesIndexed: 1, filesSkipped: 0, truncated: false },
  }).routes;
}

export function DriftReplay() {
  const [ran, setRan] = useState(false);
  const before = routes(beforeSource, beforeSha);
  const after = routes(afterSource, afterSha);
  const changed = after.flatMap((route) => {
    if (before.some((prior) => prior.path === route.path && prior.method === route.method)) return [];
    const affected = runbooks.filter((book) => book.path === route.path && book.method === route.method);
    return affected.length ? [{ route, affected }] : [];
  });
  const unchanged = runbooks.filter((book) => !changed.some(({ affected }) => affected.includes(book)));
  const packet = {
    scope: 'Pinned public source snapshots; replay runbooks are examples, not upstream documents.',
    repository: repo,
    parent: beforeSha,
    head: afterSha,
    changed: changed.map(({route, affected}) => ({
      method: route.method, path: route.path, before: 'not declared', after: 'declared',
      evidence: `https://github.com/${repo}/blob/${afterSha}/${route.file}#L${route.line}`,
      review: affected.map(({title, text}) => ({title, text})),
    })),
    unchanged: unchanged.map(({title}) => title),
  };
  return (
    <section className="local-demo-custom" aria-labelledby="drift-replay-title">
      <h2 id="drift-replay-title">One commit, multiple runbooks</h2>
      <p>Compare two pinned copies of the public JSON Server v2 route file. These three example runbooks are written for this replay, not upstream documents. The comparison checks explicit route declarations, not runtime behavior.</p>
      <p><a href={commit}>View the upstream commit</a> · <code>{beforeSha.slice(0, 7)} → {afterSha.slice(0, 7)}</code></p>
      <p><a href={licenseUrl}>JSON Server MIT license</a></p>
      <button className="btn" type="button" onClick={() => setRan(true)} disabled={ran}>Compare runbooks</button>
      <div aria-live="polite">
        {ran && <>
          <p>{changed.reduce((count, group) => count + group.affected.length, 0)} of {runbooks.length} runbooks need review.</p>
          {changed.map(({ route, affected }) => (
            <article key={`${route.method} ${route.path}`}>
              <h3><code>{route.method} {route.path}</code></h3>
              <p>No explicit declaration in the parent · Declared in the changed commit.</p>
              <p className="local-demo-evidence">
                <a href={`https://github.com/${repo}/blob/${afterSha}/${route.file}#L${route.line}`}>{route.file}:{route.line}</a>
                <code>{route.snippet}</code>
              </p>
              <ul>{affected.map(({ title, text }) => <li key={title}><strong>{title}</strong> · {text}</li>)}</ul>
            </article>
          ))}
          <p>Unchanged: {unchanged.map(({title}) => title).join(', ') || 'none'}.</p>
          <a href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(packet, null, 2))}`} download="runbook-review-packet.json">Download the review packet</a>
        </>}
      </div>
    </section>
  );
}
