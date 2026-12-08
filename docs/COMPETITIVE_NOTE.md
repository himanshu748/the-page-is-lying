# How this differs from existing documentation tools

Sources were opened on 8 Dec 2026. Only what the public pages say is used here.

| Tool | What its public page says | Difference |
| --- | --- | --- |
| [Doc Detective](https://doc-detective.com/) ([repo](https://github.com/doc-detective/doc-detective)) | "a documentation testing framework that ensures your docs are always right." | Doc Detective runs tests that the author writes for the docs. The Page Is Lying extracts claims (routes, env vars, CLI flags, config keys, paths, versions) from an existing Confluence page without the author writing tests, and checks them against a static index of the repository, without running the service. |
| [Vale](https://vale.sh/) | "a command-line tool that brings code-like linting to prose." | Vale checks wording and style. It does not compare a document with the code it describes. |

What this app adds, as implemented in this repository:

- Every verdict cites a file, line, stable evidence ID and permalink at a pinned commit.
- Coverage is part of the output. When the index cannot see everything, a claim becomes "No evidence found", never a false "Contradicted by code".
- One check service sits behind the Confluence macro, the byline, the Doc drift page, the Rovo agent and the MCP tools, so they give the same answer (see `test/service/receipt.real.test.ts`).
- No LLM is used in the check.

UNKNOWN: whether other Confluence Marketplace apps do the same. This note does not claim to be the only such tool.
