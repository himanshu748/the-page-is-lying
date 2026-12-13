# Devpost submission copy — The Page Is Lying

- **Category:** Apps for Software Teams
- **Bonus:** Best app with Atlassian MCP (`rovo:mcp`)
- **Devpost URL:** https://devpost.com/software/the-page-is-lying
- **Demo video:** https://www.youtube.com/watch?v=GAsxA1YAr-4
- **Interactive browser demo:** https://himanshu748.github.io/the-page-is-lying/
- **Repository:** https://github.com/himanshu748/the-page-is-lying

## Tagline

A Confluence app that flags runbook paragraphs the code no longer agrees with, and cites the exact repo file and line as evidence.

## Gallery captions (update caption #5 in Devpost web UI)

1. The Runbook check macro on a Confluence runbook: 2 Verified, 3 Contradicted, 1 No evidence at payments-api-demo@44c8112. Production install.
2. Evidence card for POST /v1/charge: contradicted by code, with file, line, evidence id, suggested edit and who to ask. Local test build.
3. The Rovo agent Runbook checker answers "Can I still call POST /v1/charge?" with file, line and evidence id ev_c81e6689. Production install.
4. An MCP client lists all five tools and calls check-page: same verdicts, files, lines and evidence ids as the page. Production install.
5. **UPDATED (replaces "every contradiction in the space"):** The Doc drift space page: bounded audit of up to 25 recently edited pages with the Runbook check macro, ranking contradictions with file, line, evidence id and suggested edits. Production install.
6. After the page is fixed: POST /v2/payments is verified in code, 3 Verified, 2 Contradicted, 1 No evidence. Production install.
7. The Get started page after setup: a sample runbook to copy, the counts to expect and the public demo repository. Production install.
8. The admin settings page: repository, branch, optional read-only token, index status and Index now. Production install.
9. Architecture: one deterministic check service and repository index behind the Confluence macro, Doc drift page, Rovo agent and MCP clients.

---

## Project description (paste into Devpost)

### At a glance

**Category:** Apps for Software Teams. **Bonus:** Best app with Atlassian MCP.

- [Interactive browser demo](https://himanshu748.github.io/the-page-is-lying/) (no Atlassian account needed): try `GET /health`, `POST /v1/charge`, or apply the sample route correction to compare verdicts.
- [Confluence judge setup and install link](https://github.com/himanshu748/the-page-is-lying/blob/main/docs/setup.md#judge-setup) (requires Confluence Cloud with Rovo).
- [Watch the captioned 3:53 demo](https://www.youtube.com/watch?v=GAsxA1YAr-4) · [Judge proof and limits](https://github.com/himanshu748/the-page-is-lying/blob/main/PROOF.md) · [Production vs current source](https://github.com/himanshu748/the-page-is-lying/blob/main/docs/PROD_VS_HEAD.md).

A Confluence app that marks supported claims in a runbook **Verified in code**, **Contradicted by code**, or **No evidence found**, and cites the repository file and line. The same deterministic check service answers in the page, in Rovo, and over Atlassian MCP.

**Verified on production (version 3.0.0, 23 Nov 2026) against `himanshu748/payments-api-demo@44c8112`:**
- 6 claims on the demo runbook: **2 verified, 3 contradicted, 1 no evidence found** across 9 indexed files.
- `POST /v1/charge` is contradicted with `src/routes.ts:88` (`ev_c81e6689`), where `POST /v2/payments` is declared as the nearest route. The December 2 native Rovo receipt reports the same citation. (A separate development walkthrough indexed revision `0383355` and returned `ev_39dd3751` for the same line.)
- The November 23 production MCP run exercised five read-only tools through Atlassian's OAuth endpoint. Current `main` declares a sixth tool, `check-receipt`, backed by an end-to-end test over the real extractor and index (`test/service/receipt.real.test.ts`); that sixth tool is not part of the November production receipt (see [Production vs current source](https://github.com/himanshu748/the-page-is-lying/blob/main/docs/PROD_VS_HEAD.md)).
- Bounded space audit: 7 pages read, 2 with the Runbook check macro checked (12 claims: 4 verified, 6 contradicted, 2 no evidence found), 5 without the macro excluded and counted.
- Strict TypeScript, unit and browser tests with axe accessibility checks, no LLM in the check, and no paid API.

### Inspiration

Runbooks are written once and trusted until an incident proves them wrong. Someone follows "call `POST /v1/charge`" at 3 a.m., and the service stopped serving that route two releases ago. Nothing on a Confluence page changes when the code changes.

In the State of the Developer Nation Q1 2025 survey (10,500+ developers across 127 countries), 31% named outdated or insufficient documentation a top challenge (46% in organizations over 1,000 people). Atlassian's State of Teams 2024 found 55% of knowledge workers struggle to track down information. A runbook that silently disagrees with the codebase makes that worse.

### What it does

- **Runbook check macro & page byline:** Scans a Confluence section or page for checkable claims — HTTP endpoints, environment variables, CLI commands and flags, config keys, file paths, and package versions. Marks each claim **Verified**, **Contradicted by code**, or **No evidence found** with an icon, label, and underline (never color alone). Each evidence card links directly to the pinned commit file and line, and the byline can copy a plain-text check receipt without editing the page.
- **Bounded Doc drift space page:** Reads up to 25 recently edited pages visible to the viewer, checks only pages containing the Runbook check macro, ranks contradicted claims with suggested edits, and explicitly reports incomplete coverage.
- **Atlassian MCP (`rovo:mcp`) + open `SKILL.md`:** Exposes six read-only tools (`check-page`, `check-claim`, `explain-claim`, `suggest-fix`, `audit-space`, `check-receipt`) at `https://mcp.atlassian.com/forge/49ffa6f4-93eb-41fb-8f2a-6a087aac4ac0`, paired with [`skills/runbook-checker/SKILL.md`](https://github.com/himanshu748/the-page-is-lying/blob/main/skills/runbook-checker/SKILL.md) so external coding agents (Claude Code, Cursor, MCP Inspector) report identical counts, evidence IDs, and coverage limits.
- **Rovo agent (`Runbook checker`) & reusable `rovo:skill`:** Answers "is this page still true?" and "can I still call `POST /v1/charge`?" using only the same read-only actions, citing evidence IDs and never treating "No evidence found" as a pass.
- **Automatic reindexing & optional Jira draft:** Hourly scheduled reindex (rebuilds only when the branch head moves) plus an optional signed push webhook. Optional Jira issue drafts show the exact text first; nothing is written without a click.

### Public repository checks judges can reproduce

Beyond the bundled payments fixture, the checker was replayed against three public open-source repositories at pinned commits ([details and command](https://github.com/himanshu748/the-page-is-lying/blob/main/docs/real-world/README.md)):

- **`http-party/http-server`** (`0d3b7bb`): flags `-dir-overrides-404` in `README.md` as contradicted while verifying the remaining documented flags.
- **`typicode/json-server`** (`89a34a4`): verifies the documented route examples and `json-server db.json -s` against tinyhttp routes and `parseArgs`.
- **`pallets/flask`** (`49943b5`): verifies "Python 3.11 and newer" in `docs/installation.rst` against `requires-python`.

### How it differs

Unlike prose linters (Vale) or doc test frameworks that require authors to write and run tests (Doc Detective), The Page Is Lying extracts claims directly from existing Confluence runbooks and checks them against a static repository index without running the service. Coverage is part of every verdict: when the index cannot see a category completely, the result is **No evidence found**, never a false contradiction ([comparison note](https://github.com/himanshu748/the-page-is-lying/blob/main/docs/COMPETITIVE_NOTE.md)).

### Atlassian MCP: five read-only tools verified on production

Connect from Claude Code with one command:

```sh
claude mcp add --transport http runbook-checker https://mcp.atlassian.com/forge/49ffa6f4-93eb-41fb-8f2a-6a087aac4ac0
```

On 23 Nov 2026, an MCP client authenticated via Atlassian OAuth and called five tools against production (`44c8112`):
- `check-page { page: 8617986 }` → 6 claims (2 verified, 3 contradicted, 1 no evidence), permalinks, and coverage limits.
- `check-claim { claim: "POST /v1/charge", page: 8617986 }` → Contradicted, citing `src/routes.ts:88` (`ev_c81e6689`).
- `explain-claim { claim: "POST /v1/charge" }` → Rule `route_absent_nearest` with complete route coverage.
- `suggest-fix { page: 8617986 }` → Returns suggested replacement (`POST /v2/payments`) with `applied: false` (read-only).
- `audit-space` → 7 pages read, 2 checked, 5 excluded for lacking the macro, ranked by drift.

### Architecture & how we built it

One deterministic check service sits behind every surface:
- **Ask:** Confluence macro, byline, Doc drift page, Rovo agent (`rovo:agent` + `rovo:skill` + 6 actions), and MCP clients (`rovo:mcp`) all call the same service.
- **Check:** Pure TypeScript claim extractor → verdict table matcher → stable evidence ID, file, line, snippet, and pinned commit permalink.
- **Index:** Forge queue consumer downloads the GitHub or Bitbucket Cloud tarball, runs framework scanners, and stores a sharded index in Forge KVS.

Built on Atlassian Forge (free tier only) with Custom UI (React + Vite), Forge KVS, queue consumer, scheduled trigger, web trigger, and declared GitHub/Bitbucket egress in `manifest.yml`. Bonus eligibility is mapped line-by-line to `manifest.yml` in [`docs/BONUS_ELIGIBILITY.md`](https://github.com/himanshu748/the-page-is-lying/blob/main/docs/BONUS_ELIGIBILITY.md).

## Built With

`atlassian-forge`, `atlassian-mcp`, `atlassian-rovo`, `confluence`, `custom-ui`, `forge-kvs`, `playwright`, `react`, `typescript`, `vite`, `vitest`
