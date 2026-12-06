# Judge proof

A Confluence app that checks runbook assertions against pinned repository evidence.

## Follow one native check: Confluence → Rovo → MCP

The [recorded development run](docs/integration-results.md) used the Payments API runbook and repository revision `0383355`:

1. **Confluence:** Open the runbook's Runbook check macro. The captured page shows **2 Verified, 3 Contradicted, 1 No evidence**. Check the contradicted `POST /v1/charge` claim against the replacement route, `POST /v2/payments`, in `src/routes.ts:88`.
2. **Rovo:** On that page, ask Runbook checker “Can I still call POST /v1/charge?” The [recorded reply](docs/screenshots/rovo-v1-charge-answer.png) cites the same line with evidence ID `ev_39dd3751`.
3. **MCP:** Against the same page and index, call `check-page` with the page URL and compare the claim's evidence. The recorded MCP Inspector result (tool name `check-page_development`) reports `ev_39dd3751` at `src/routes.ts:88`, and `check-claim_development` returns that ID for the single claim too.

Compare evidence IDs only at the same indexed revision. The [December production Rovo receipt](docs/evidence/native-rovo-2026-12-02.md) uses the public payments demo at `44c8112`: [line 88 declares `POST /v2/payments`](https://github.com/himanshu748/payments-api-demo/blob/44c8112e1bc0f3be63fe45fbcb70bfaf6bfb03a5/src/routes.ts#L88), the nearest route cited for the missing `POST /v1/charge` as `ev_c81e6689`. This is a recorded chat result, not a fresh pass across all MCP tools.

## Browser demo and limits

[Try the public judge demo](https://himanshu748.github.io/the-page-is-lying/).

| Claim | Evidence | How to verify |
| --- | --- | --- |
| The public demo exports an evidence review packet. | [Open evidence](docs/DEVPOST.md) | Run the bundled checker and open the review packet. The native Forge audit is separate. |
| Native Runbook checker chat returned a source citation for a contradicted claim. | [Native Rovo receipt](docs/evidence/native-rovo-2026-12-02.md) | Compare the captured fixture verdict with the pinned line in the public demo repository. |

**Limits.** The public demo has no Confluence account requirement. The native checks used a synthetic runbook, not an entire space or an action-permission matrix.
