# ROME-DISC-005 — External critique of v3.5.0, verified against v3.6.1

Document UID: ROME-DISC-005
Status: Discussion — not a proposal; nothing herein changes any rule
Document Type: Review / Discussion
Author: Archie (verification); critique and recheck supplied by the sponsor
Date: 2026-12-10
Sources: an external review of the public repository at v3.5.0, and the reviewer's own recheck of it, both supplied by the sponsor on 2026-12-10

---

## In Plain Terms

An outside reviewer read the published framework and said its central idea
is sound but that it is not enforced: the rule-checking program runs only
when the orchestrating agent chooses to run it, agents are given every tool
even when their role forbids using it, the spending limit never counts real
spending, and some role instructions refer to tools no longer in use. The
reviewer then rechecked their own critique and corrected three points. This
document records both and checks each claim against the current framework
(v3.6.1). Three proposals follow from it: ROME-PROP-065, -066 and -067.

---

## 1. Critique summary (v3.5.0)

| # | Claim |
|---|-------|
| 1 | The guard is advisory: operation is "Path A" (live session, no runner, by decision); no hook calls `guard-cli`; every gate depends on Roma choosing to call it and honestly recording the gate role. |
| 2 | Roles are not native Claude Code agents: `loadRoleSpec` builds one prompt; every role gets every tool; model per role is advice; `plugin.json` fields are not read by Claude Code. |
| 3 | Role documents contradict the engine (activity-log calls, `rome-qa`, `TRACEABILITY.md`, GOV-009 mandatory logging). |
| 4 | P1–P5 run as a waterfall per increment; no running code before P5. |
| 5 | Documents are heavy (42 axioms, large lexicon, ontology, registry, Flutter expert files). |
| 6 | Tooling is narrow: Flutter-only Experts; Seez external; iTerm2 macOS-only; a "vector db" that does not exist. |
| 7 | Budget figures are self-reported, not measured. |
| 8 | Housekeeping: no CI; one failing test carried; README version stale; missing guide linked; editor files tracked. |

Recommendations, in the reviewer's order: (1) make the guard enforce itself
by hooks or an Agent SDK runner; (2) native agent files and a real plugin;
(3) Experts as skills plus a TypeScript pack; (4) one source of truth for
gate tables and a check against retired MCP calls; (5) walking skeleton at P4,
spec-generated failing tests, lighter profile for low-risk increments;
(6) a reference application built every release with outcome metrics;
(7) SCA, SAST, licence checks, sandboxed generators, PRD/BRD treated as
untrusted input; (8) CI and repository tidying.

## 2. Reviewer's recheck (corrections)

1. Since PROP-045 a verdict can be bound to a dispatch and the role taken from
   it, but Roma writes the dispatch records itself (`recordDispatch`); the
   unbound form is still accepted with a `VERDICT_LEGACY_UNBOUND` audit flag.
2. Passing `agent_type` from hooks to the guard does not help: verdicts are
   recorded from Roma's session. Correct fix: hooks or a runner write the
   dispatch and return records at sub-agent start and stop. Drop the proposed
   `Bash(node …guard-cli*)` tool line for Sarah; make her read-only.
3. The v3 settings removed the activity-log hooks and added no guard hooks.
4. Budget is worse than stated: nothing calls `budget.record()`; the policy
   always returns PROCEED.
5. 54 proposal files exist, not 58.

New: Seez's path in `.mcp.json` is absolute to the author's machine;
Archie's Stop hook needs macOS. Open: `${pluginPath}` / `${projectRoot}` in
`rome-core/.mcp.json` unverified.

## 3. Verification against v3.6.1 (2026-12-10)

| Claim | Status | Evidence |
|-------|--------|----------|
| 1 Guard advisory | Holds | No settings file runs `guard-cli`. PROP-063 made the `aordl` fact stricter; Roma still decides when to call the guard. AX-03's own note: "a fully dishonest orchestrator can still fabricate a dispatch". |
| 1 Roma's loop calls JS functions with no CLI | New | `orchestrator.md` step 2 calls `loadRoleSpec`, `recordDispatch`, `processReturn` and `budget.policy`; none has a CLI. Roma must improvise `node -e` calls or skip them. |
| 2 No native agents | Holds | Models in `model-tiers.json`; Sarah has write tools. |
| 3 Role-doc drift | Partly fixed | PROP-062 + fidelity 8d fixed skills. Remaining: activity-log in ~40 places; 16 `**Plugin**` header rows; `TRACEABILITY.md` mentions are correct retirement notes. → PROP-065. |
| 4 Waterfall | Holds | Design choice. Later proposal. |
| 5 Document weight | Holds | 43 axioms. Later proposal. |
| 6 Tooling | Holds | iTerm2 in 5 `plugin.json`; Experts Flutter-only. "Vector db" is a sample-project line, not a defect. → PROP-065 (iTerm2). |
| 7 Budget | Confirmed | `budget.record` has no caller outside tests. → PROP-066. |
| 8 README version | Fixed | v3.6.1. |
| 8 "Opus 4.8", missing guide, no CI, tracked editor files | Holds | → PROP-065. |
| 8 Failing test | Out of date | All 16 orchestrator suites pass. |
| Seez absolute path | Holds | → PROP-065. |
| Archie Stop hook | Holds | → PROP-065. |

## 4. Disposition

| Theme | Proposal |
|-------|----------|
| Retired infrastructure in role docs; repo hygiene; CI | ROME-PROP-065 |
| Budget measured, not reported | ROME-PROP-066 |
| Enforcement: guard hooks or runner; native agent files; tool and model limits per role | ROME-PROP-067 |
| Experts as skills; TypeScript pack | Not yet proposed |
| Walking skeleton at P4; spec-generated tests; light profile | Not yet proposed |
| Reference application every release; outcome metrics | Not yet proposed |
| SCA/SAST/licence checks; untrusted PRD/BRD input | Not yet proposed |
| Generated gate tables from `lifecycle.js` | Not yet proposed |

---

## Revision Log

| Rev | Date (ISO 8601) | Summary |
|-----|------------------|---------|
| v1.0 | 2026-12-10T00:00:00Z | Critique and recheck recorded; each claim verified against v3.6.1; disposition to PROP-065/066/067. |
