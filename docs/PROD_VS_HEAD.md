# Production install versus current source

This note compares the build judges get from the install link with the current source on `main`.
It uses only git history and the documents in this repository. It does not read the Forge console.

## What is known

- The Devpost entry and [agent-eval.md](agent-eval.md) record **production version 3.0.0** on 23 November 2026,
  when five MCP tools were called on the production install.
- On 27 November 2026 the admin panel of a separate test site also showed production 3.0.0 ([agent-eval.md](agent-eval.md)).
- The latest commit on `main` at the time of the 23 November production recording is `df5c425`
  (2026-11-23, "Devpost draft: link the published production cut").

## What is UNKNOWN

- The exact commit that production 3.0.0 was deployed from. It is at or before `df5c425`.
- Whether any later production deploy happened. No production deploy after 23 November is recorded in this repository.
- Which version the signed install link serves today. Only the owner can read this in the Developer Console
  (see "Owner check" below).

## Runtime changes since `df5c425`

Scope: `src/`, `manifest.yml`, `static/ui/src/`, `prompts/`, `skills/`. Diff size:  53 files changed, 1830 insertions(+), 315 deletions(-).

The changes most visible to a judge:

1. **New sixth action and MCP tool `check-receipt`** (`#80`, manifest adds `check-receipt` to the Rovo agent, the
   `rovo:mcp` tool list and the skill). If production is still 3.0.0, a judge will see five tools, not six.
   The Devpost text already says the sixth tool is not part of the November receipt.
2. **Copyable page-wide check receipt in the byline** (`#79`).
3. **Macro fix for empty drafts, with Insert/Save config** (`#77`). This affects the first-run experience of inserting the macro.
4. **Space audit drift receipt and review packet exports** (`#84`, `#85`).
5. **Many matcher precision fixes** (Express, Fastify, Hono, Koa, Flask, FastAPI, Spring, JAX-RS, Click, curl, minimist):
   these change verdicts on real repositories toward "No evidence found" where coverage is incomplete. The
   bundled demo runbook keeps the same 2 verified / 3 contradicted / 1 no evidence result
   (`test/service/golden.real.test.ts`, `test/service/receipt.real.test.ts`).

Full list of runtime-affecting commits after `df5c425`:

| Commit | Date | Subject |
| --- | --- | --- |
| `d3962d7` | 2026-12-02 | Space audit exports a drift receipt (#85) |
| `12ed36b` | 2026-12-02 | Drift replay exports a review packet (#84) |
| `f0bee20` | 2026-12-01 | Show a before-and-after runbook correction receipt (#83) |
| `bb3d310` | 2026-12-01 | Multi-runbook drift replay from a real upstream commit (#82) |
| `46fbf65` | 2026-12-01 | Rovo action: check-receipt for a page (#80) |
| `6fb7768` | 2026-12-01 | Copy a page-wide check receipt (#79) |
| `215a50b` | 2026-12-01 | Keep custom claim evidence tied to the checked fixture (#78) |
| `3606e00` | 2026-12-01 | Fix Runbook check macro on empty drafts; add Insert/Save config (#77) |
| `41f7505` | 2026-11-29 | Clear the previous verdict when the input claim changes (#76) |
| `adacece` | 2026-11-28 | Link the Forge judge walkthrough and pin fixture citations (#74) |
| `48db236` | 2026-11-28 | Check the actual destination in proxied curl commands (#72) |
| `49f12f2` | 2026-11-28 | Keep curl endpoint evidence and judge demo lint accurate (#71) |
| `2b71aa2` | 2026-11-28 | Let judges check their own claims in the browser demo (#70) |
| `da7981c` | 2026-11-28 | Check attached curl body arguments as POST requests (#69) |
| `caebc24` | 2026-11-28 | Keep slow Confluence reads inside the space-audit deadline (#68) |
| `490fc27` | 2026-11-28 | Use saved service hosts when checking runbooks (#67) |
| `7aed691` | 2026-11-28 | Recognize curl file uploads in runbook checks (#66) |
| `41c4801` | 2026-11-28 | Verify HEAD against confirmed Express GET routes (#65) |
| `f473642` | 2026-11-28 | Recognize HEAD and query-data curl runbook examples (#64) |
| `902d958` | 2026-11-27 | Flag unsupported minimum runtime versions (#62) |
| `cc8f326` | 2026-11-27 | Preserve CLI intent when a documented flag is missing a dash (#59) |
| `83dd195` | 2026-11-27 | Scope JAX-RS paths to their resource classes (#56) |
| `ce7b988` | 2026-11-27 | Honor Spring request method restrictions (#55) |
| `10d72f4` | 2026-11-27 | Scope Spring route prefixes to the mapped controller (#54) |
| `50d66c2` | 2026-11-27 | Avoid verifying unresolved Python route methods (#53) |
| `a444e36` | 2026-11-27 | Resolve effective Flask blueprint URL prefixes (#52) |
| `9b7fb6e` | 2026-11-27 | Do not verify routes with unresolved FastAPI router prefixes (#51) |
| `8684716` | 2026-11-27 | Treat Koa prefix setters as unresolved route evidence (#50) |
| `293e5e2` | 2026-11-27 | Read effective Fastify route declaration options (#49) |
| `3e29ef8` | 2026-11-27 | Keep runtime Koa prefixes out of verified route claims (#48) |
| `ae08204` | 2026-11-27 | Do not infer Fastify routes from runtime mount options (#47) |
| `edc00a0` | 2026-11-27 | Keep dynamic Hono mounts from proving unprefixed endpoints (#46) |
| `9621fde` | 2026-11-27 | Classify named Express wildcards as fallback evidence (#45) |
| `5d88aff` | 2026-11-27 | Keep catch-all routes from verifying removed endpoints (#44) |
| `6983c5f` | 2026-11-27 | Add a local browser demo for runbook checking (#43) |
| `2cc338a` | 2026-11-27 | Allow index retries when the queue rejects a request (#42) |
| `e180971` | 2026-11-27 | Avoid citing Hono routes with an unresolved base path (#41) |
| `81af8d3` | 2026-11-27 | Cite the exact path first in route mismatches (#40) |
| `da0b213` | 2026-11-26 | Show when a check skips claims (#38) |
| `28f4ffa` | 2026-11-26 | Check direct minimist option fallbacks (#37) |
| `be3f0c7` | 2026-11-26 | Check literal defaults in Markdown CLI option tables (#36) |
| `0490853` | 2026-11-26 | Keep incomplete Click root flags out of absence verdicts (#35) |
| `c925425` | 2026-11-26 | Keep Click flag checks conservative for dynamic aliases (#34) |
| `be54f7f` | 2026-11-26 | Keep static Click flag checks under partial coverage (#33) |
| `dbff745` | 2026-11-25 | Stop treating generated files as repository claims (#32) |
| `00117e2` | 2026-11-25 | Recognize Node options forwarded by CLI wrappers (#31) |
| `49339d7` | 2026-11-25 | Keep later claims when checking a pasted README (#30) |
| `d39848a` | 2026-11-25 | Check public repos, not only the demo fixture (#29) |
| `97bdd7a` | 2026-11-25 | Consolidate setup and remove planning notes |

## Owner check (not done by the agent)

1. In the Developer Console, open The Page Is Lying → Deployments and read the production version and its deploy date.
2. If production is older than the source above, decide whether to deploy before **23 Dec 2026, 01:30 IST** (22 Dec 12:00 PST).
   Before any production deploy: `npm ci && npm run typecheck && npm run lint && npm test && npm run build:ui && npm run test:e2e`,
   `forge lint`, a development deploy, then a fresh-site install through the signed link and the [judge setup](setup.md#judge-setup).
3. After the deadline, avoid production deploys during judging (5 Jan – 3 Feb 2027 PST) unless a fresh-site install has been rechecked.
