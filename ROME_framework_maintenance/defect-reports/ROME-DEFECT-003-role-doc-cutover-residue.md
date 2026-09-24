# ROME-DEFECT-003 — Role documents carry pre-cutover instructions after PROP-058/059

| Field | Value |
|-------|-------|
| **Document UID** | ROME-DEFECT-003 |
| **Version** | 1.0 |
| **Date** | 2026-09-24T00:00:00Z |
| **Status** | Draft — D1–D5 closed by ROME-PROP-060 (v3.5.1, then a same-session sweep of every file D1's secondary sweep named); D6 (fidelity check 8a not widened) still open. |
| **Document Type** | Defect Report |
| **Author** | Archie |
| **Changes Approved** | false |
| **Raised from** | Cross-session report from a runtime session (jevarch), 2026-09-24; every item re-verified against the files by Archie |
| **Against** | `ROME/agents/sarah/modes/QA-validator.md` v1.2.0, `ROME/agents/talib/modes/P1-aordl.md` v1.1.0, `check-framework-fidelity.sh` check 8a; secondary sweep of `ROME/agents/**` |
| **Severity** | HIGH — D4 makes GATE-P5 unpassable under the v3.5.1 state model; D2 tells producers to emit a return the guard rejects |

---

## In Plain Terms

Two framework releases (v3.5.0, PROP-058; v3.5.1, PROP-059) changed how a
gate proves that a phase ran and how code is linked back to requirements.
The two role documents that most depend on those rules were only partly
rewritten. Sarah's gate document still asks for a log file, a per-feature
traceability file and a phase-completion record that the runtime no longer
produces, so a correct v3.5.1 project can be blocked at GATE-P5. Both
documents also tell their agent to run skills that do not exist. The
consistency script passed because it looks for the exact phrases the last
proposal deleted, not for the sections and file paths that carry the same
instruction in other words.

---

## 1. Open defects

| # | Defect | File | Severity | Category (ROME-GOV-003) |
|---|--------|------|----------|-------------------------|
| D1 | Producer-log instructions survive PROP-059 | sarah, talib | MEDIUM | 4 — Modification |
| D2 | P5 matrix remedy asks for `traceabilityEdges` locations that PROP-058 rejects | sarah | HIGH | 4 — Modification |
| D3 | GATE-P5 blocks on `TRACEABILITY.md` files; relation to scanned traceability undefined | sarah (+ charlie, reena) | MEDIUM | 2 — Clarification |
| D4 | GATE-P5 entry criteria name records that do not exist in `state.json` | sarah | HIGH | 4 — Modification |
| D5 | Mode docs invoke skills absent from the role's `skills/` directory | sarah, talib | MEDIUM | 4 — Modification |
| D6 | Fidelity check 8a does not detect D1 | `check-framework-fidelity.sh` | MEDIUM | code change |

---

## 2. Detail

Line numbers are as at 2026-09-24 on branch `fix/framework-doc-corrections`.

### D1 — Producer-log instructions survive PROP-059 (MEDIUM)

PROP-059 §2.4 removed producer-side activity logging: the orchestrator writes
the audit trail, and Sarah's gate check reads `state.json` dispatch records
(§5 decision 3). The dispatch-record check was written (sarah lines 142, 190,
246), but the old instructions were not removed beside it.

- `sarah/modes/QA-validator.md`
  - line 91: `ARTIFACTS/activity-log.txt` listed as a gate input, queried via
    `mcp__activity-log-file__query`.
  - line 500: CR checklist item "Activity log updated with change progress".
  - line 509: section "## Activity Logging" instructs Sarah to write
    GATE IN_PROGRESS / APPROVED / BLOCKED and BLOCKER events in the v1 line
    format.
- `talib/modes/P1-aordl.md`
  - line 63: Step 1 entry check "Activity log responds".
  - line 344: section "## Activity Logging (P1)" instructs Talib to write
    PHASE-1 and BLOCKER events. The file's own v1.1.0 revision row says these
    criteria were removed.

Secondary sweep (grep, not read): 37 files under `ROME/agents/` mention
"activity log" or `activity-log`, including every ROBOT.md and every P3–P5
mode file. Some of those mentions are legitimate (the `activity-log-file`
MCP stays in the consolidated set). Each needs a read to separate a
description of the MCP from an instruction to the producer. Not done here.

### D2 — P5 matrix remedy contradicts PROP-058 (HIGH)

`sarah/modes/QA-validator.md` line 55: on a `partial` or `unlinked`
requirement, assign the P5 producer "to add missing `location` fields to
their `traceabilityEdges` return".

PROP-058 §"Producers no longer emit": a return carrying `traceabilityEdges`
with `satisfiesHow` of `implements`, `enforces` or `validates` is rejected by
`validateReturn`. Code and test links are scanned from requirement IDs in
source comments by `guard-cli scan` (gate-decision-standard §3). The remedy
Sarah is told to assign is one the guard refuses.

### D3 — GATE-P5 depends on `TRACEABILITY.md` files (MEDIUM)

`sarah/modes/QA-validator.md` lines 81, 121, 372–379 (BLOCK if any feature
lacks `TRACEABILITY.md`) and CR checklist lines 495, 498.
`charlie/modes/P5-generation.md` lines 225, 443–452, 508, 552 and
`reena/modes/P5-generation.md` lines 191, 374 still produce the file and
state that GATE-P5 blocks without it.

PROP-058 is silent on `TRACEABILITY.md`. So this is not a stated
contradiction; it is two traceability mechanisms with no document saying how
they relate. Either the file is retired (matrix from scanned comments is the
single source, AX-42) or its continuing purpose is defined. Category 2
pending that decision; becomes Category 4 if the file is retired.

### D4 — GATE-P5 entry criteria name records that do not exist (HIGH)

`sarah/modes/QA-validator.md` lines 348–349:

- "PHASE-5 composite entry (logged by Roma) status = COMPLETED — BLOCK if
  missing"
- "Individual robot phases all COMPLETED: P5-ASHOK, P5-REENA, P5-CHARLIE"

Under v3.5.1, phase completion is a `dispatch[]` entry with status COMPLETE
in `state.json` (PROP-059 §5 decision 3). There is no "composite entry" and
no `P5-ASHOK` phase identifier. Sarah following this text blocks every P5.
GATE-P1 to GATE-P4 in the same file were rewritten to the dispatch-record
form; GATE-P5 was not.

### D5 — Mode docs invoke skills the role does not have (MEDIUM)

`sarah/modes/QA-validator.md` invokes 23 `/skill` names. `sarah/skills/`
holds 8: `approve-change-request`, `quality-gate-p2`, `quality-gate-p3`,
`validate-aordl-structure`, `validate-data-dictionary`,
`validate-requirements-coverage`, `verify-change-implementation`,
`verify-traceability`. Fifteen invoked skills have no directory:
`/check-ambiguity`, `/check-anti-patterns`, `/validate-8-dimension-coverage`,
`/validate-acceptance-criteria`, `/validate-api-design`,
`/validate-architecture`, `/validate-atomic-intents`,
`/validate-change-history`, `/validate-dependencies`,
`/validate-documentation`, `/validate-environment-config`,
`/validate-implementation-completeness`, `/validate-security-config`,
`/validate-tech-stack`, `/validate-test-coverage`, `/validate-user-stories`,
`/validate-workspace-structure`.

`talib/modes/P1-aordl.md` invokes `/check-anti-patterns`,
`/generate-aordl-report`, `/generate-skills-documentation`,
`/resolve-ambiguities`, `/validate-aordl-catalog`; none exists in
`talib/skills/` (which holds `analyze-requirement`,
`batch-analyze-requirements`, `create-aordl-requirement`,
`generate-user-stories`, `transform-aordl-to-bdd`, `validate-aordl`).

Decision needed: write the missing skills, or rewrite the mode docs to the
skills that exist. No fidelity check compares invoked skill names to
`skills/` directories.

### D6 — Fidelity check 8a does not detect D1 (MEDIUM)

`check-framework-fidelity.sh` line 367 greps for
`MANDATORY FIRST ACTION|/log-phase-|mcp__activity_log__append`. D1's forms
are a section heading (`## Activity Logging`), an MCP name spelt with
hyphens (`mcp__activity-log-file__query`), a file path
(`ARTIFACTS/activity-log.txt`) and a prose check ("Activity log responds").
None matches. Same class as ROME-DEFECT-002 D4: a check that passes because
it has nothing to look at.

Proposed widening: match `^## Activity Logging`, `activity-log\.txt`,
`mcp__activity-log-file__` and `Activity log responds` in `modes/*.md`,
with an allowlist for the standard's MCP-set description.

---

## 3. Resolution

Done, via ROME-PROP-060 §3.1–3.5 (v3.5.1, PATCH, completed same-session):

1. Sarah and Talib's mode/robot docs rewritten to the dispatch-record and
   scanned-matrix forms; `TRACEABILITY.md` retired (D3 sponsor decision:
   retire, not clarify).
2. D5: skill invocations rewritten to what exists under each role's
   `skills/`, rather than authoring the ~20 missing skills.
3. The D1 secondary sweep's every file fixed or its residual gap named
   (PROP-060 §3.5, §3.7) — bootstrap, clara, pma, lucien, five roma
   procedures, talib/ROBOT.md, one sarah skill file.

Still open:

4. D6 — check 8a not widened (PROP-060 §3.6); no check 8d added comparing
   invoked skills to `<role>/skills/<name>/`.
5. Three items in `sarah/skills/{quality-gate-p2,quality-gate-p3,
   approve-change-request}` left unresolved at lower confidence (PROP-060
   §3.5, "not touched, unresolved, lower confidence").
6. `sarah/ROBOT.md`'s separate skill-list drift (`quality-gate-p1`,
   `trace-requirements`, etc.), judged not cutover residue — a new, not yet
   registered finding.

---

## Revision History

| Rev | Date (ISO 8601) | Summary |
|-----|------------------|---------|
| v1.0 | 2026-09-24T00:00:00Z | Initial: six open defects from the jevarch cross-session report, re-verified; secondary sweep scoped, not performed. |
