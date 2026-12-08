# Bonus prize eligibility, mapped to the manifest

Rules quoted from the [Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules). Line numbers refer to `manifest.yml` on this branch.
One submission can win at most one Grand Prize and one Bonus Prize.

| Bonus | Rule (official wording) | Where this app meets it |
| --- | --- | --- |
| Best app with Atlassian MCP | "a Forge app that exposes tools via the Atlassian MCP server using the rovo:mcp module. These can also be combined with open-source skill.md files which users can add to their third party agents." | `rovo:mcp` at line 200 (key `runbook-checker-mcp`, line 201) exposes six read-only tools. The open skill is [`skills/runbook-checker/SKILL.md`](../skills/runbook-checker/SKILL.md). Five tools were called on production on 23 Nov 2026; `check-receipt` has local tests only ([agent-eval.md](agent-eval.md#check-receipt-local-verification)). |
| Best Agents (Rovo/Assignable) | "a Forge app that uses the rovo:agent module, the rovo:agentConnector module, or apps with reusable rovo:skill rovo:action that other agents can invoke as tools." | `rovo:agent` at line 74 (key `runbook-checker`, line 75), `action` modules from line 95 (six GET actions), and `rovo:skill` at line 211 (key `runbook-checker-skill`, line 212). A native Rovo chat answer is recorded in [docs/evidence/native-rovo-2026-12-02.md](evidence/native-rovo-2026-12-02.md). |
| Best apps with Teamwork Graph integration | "connects data into the graph and/or consumes data from the Teamwork Graph API." | **Not met.** The app does not call the Teamwork Graph API. Do not claim. |
| Best Marketplace published app | "published to the Marketplace or submitted for listing." | **Not met.** No Marketplace listing or review ticket exists in this repository. Do not claim. |
