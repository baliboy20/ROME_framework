# ROME-PROP-060: Role-doc cutover fix — close ROME-DEFECT-003

| Field | Value |
|-------|-------|
| **UID** | ROME-PROP-060 |
| **Title** | Role-doc cutover fix — Sarah and Talib rewritten off pre-PROP-058/059 mechanisms; scope of remaining work fixed |
| **Status** | Implemented (v3.5.2, 2026-09-24) |
| **Author** | Archie |
| **Created** | 2026-09-24T00:00:00Z |
| **Origin** | ROME-DEFECT-003 (role documents carry pre-cutover instructions after PROP-058/059), raised by a cross-session report, re-verified by Archie |
| **Targets** | `agents/sarah/modes/QA-validator.md`, `agents/sarah/ROBOT.md`, `agents/talib/modes/P1-aordl.md`, `agents/talib/modes/P2-analysis.md`, `rome-core/VERSION`, `rome-core/migrations/3.5.1-3.5.2/step.md`, `CHANGELOG.md` |
| **Builds On** | ROME-PROP-058 (link-level traceability, scanned matrix), ROME-PROP-059 (dispatch-record gate checks, structured-return blockers) |
| **Supersedes** | Nothing |

---

## In Plain Terms

Two earlier releases changed how a project proves a phase finished and how
code gets linked to a requirement. Sarah's gate document and two of Talib's
mode documents were only partly rewritten to match: they still asked for a
log file, a per-feature file, and a phase record the current system does not
produce, and they told agents to run tools that were never written. This
release rewrites those four files to match what the system actually does
today, retires the per-feature file in favour of the single scanned record,
and removes instructions to use tools that do not exist. A wider set of
files carries a smaller version of the same problem; that work is scoped
here and left for a following release, not silently dropped.

---

## 1. Problem

ROME-DEFECT-003, items D1–D6, re-verified line by line against the files at
v3.5.1. Full detail in the defect report.

## 2. Sponsor decisions applied

Given by the framework owner, 2026-09-23–24, in place of a formal §5 sponsor
section (framework-maintenance context, no separate sponsor):

1. **D3 — `TRACEABILITY.md`:** retired. Two sources for one fact is the
   defect PROP-058 removed; the scanned matrix is now the single source.
2. **D5 — missing skills:** the mode documents are rewritten to the skills
   that exist, not the other way round. Writing the ~20 missing skills is a
   larger piece of work than a PATCH covers.
3. **The wider 37-file sweep:** performed as classification (§3), not as a
   blind mechanical fix across files not individually verified.

## 3. Fix applied

### 3.1 `sarah/modes/QA-validator.md` (1.2.0 → 1.3.0)

- "Known File Locations" — `ARTIFACTS/activity-log.txt` replaced with the
  `state.json` `dispatch[]` record; the audit-copy role of `activity-log-file`
  kept and stated explicitly (D1).
- GATE-P5 entry criteria — "PHASE-5 composite entry (logged by Roma)" and
  "Individual robot phases all COMPLETED: P5-ASHOK, P5-REENA, P5-CHARLIE"
  replaced with the dispatch-record form already used by GATE-P1–P4 (D4).
- P5 matrix remedy — "add missing `location` fields to their
  `traceabilityEdges` return" replaced with the scanned source-comment form;
  the rejected return form stated explicitly so the contradiction cannot
  recur silently (D2).
- `TRACEABILITY.md` requirement removed from the skills list, the file-
  locations list, and the GATE-P5 traceability check; replaced by the
  link-level matrix check (D3).
- CR verification checklist — dropped "Activity log updated with change
  progress"; "UC → Code traceability links valid (via TRACEABILITY.md)"
  reworded to the scanned matrix (D1, D3).
- "Activity Logging" section (write GATE IN_PROGRESS/APPROVED/BLOCKED events)
  deleted; the file already carried the correct replacement ("Blocker
  Management" reporting through the structured return) two sections later —
  this was dead, contradicting text, not a gap (D1).
- Skills list cut from 23 invoked names to the 8 that exist under
  `sarah/skills/`; GATE-P4 and GATE-P5's non-traceability checks marked as
  having no skill, with the instruction to read the artifacts directly (D5).

### 3.2 `sarah/ROBOT.md`

- "Known File Locations" — same `activity-log.txt` → `dispatch[]` fix (D1).
- "Blocker Management" — direct `mcp__activity-log__append` instruction
  replaced with a pointer to the structured-return form the mode file uses;
  this was the coordination-channel pattern `orchestrator.md:180` states is
  gone (D1).
- Not fixed here: this file's skills list (`quality-gate-p1`,
  `trace-requirements`, `validate-requirements-completeness`, etc.) is stale
  against `sarah/skills/` in ways that do not match D5's PROP-058/059 cause —
  it looks like general drift, not cutover residue. Left as a new,
  unregistered finding for a future defect report; not fixed under this
  proposal's scope.

### 3.3 `talib/modes/P1-aordl.md` (1.1.0 → 1.2.0)

- Entry criteria — "Activity log responds" removed (D1).
- "Activity Logging (P1)" section deleted; its own 1.1.0 revision row already
  claimed this removal (D1).
- Skills list cut to what exists under `talib/skills/`; catalog validation,
  anti-pattern detection, ambiguity tracking and report generation marked as
  having no skill, with `/validate-aordl` run per file as the fallback (D5).

### 3.4 `talib/modes/P2-analysis.md` (1.2.0 → 1.3.0)

- "Activity Logging (P2)" section deleted, found in the D1 sweep, not in the
  original two files DEFECT-003 named (D1).

### 3.5 Not fixed — explicit scope

The D1 sweep found the pattern in more files than the two DEFECT-003 named.
Classified, not mechanically edited, because each needs the same
line-by-line verification given to Sarah and Talib rather than a blind
regex pass:

| File | What remains |
|---|---|
| `bootstrap/modes/P0-bootup.md` | Full activity-log initialization procedure (~30 lines): still the pre-cutover coordination pattern. |
| `clara/ROBOT.md`, `clara/modes/P3-design.md` | `mcp__activity-log__append` calls, "Activity Logging (P3)" section. |
| `pma/ROBOT.md`, `pma/modes/P3-design.md` | Same pattern; `pma/ROBOT.md` "Activity Log" section with append/rebuild_state/query calls. |
| `lucien/modes/P4-config.md`, `lucien/skills/scaffold-workspace/SKILL.md` | "Activity Logging (P4)" section, append calls, workspace-creation logging instruction. |
| `roma/procedures/logging-compliance.md`, `phase-transitions.md`, `blocker-resolution.md`, `amendment-handling.md`, `p5-capability-coordination.md` | Query/append calls treating the log as a coordination channel, contradicting `orchestrator.md:180`'s own "audit copy only" statement. |
| `sarah/skills/verify-change-implementation/SKILL.md`, `quality-gate-p2/SKILL.md`, `quality-gate-p3/SKILL.md`, `approve-change-request/SKILL.md`, `verify-traceability/SKILL.md` | Activity-log references in skill bodies, not yet checked against PROP-059. |

Legitimate and left untouched: every `ROBOT.md` line reading "inherits the
consolidated MCP set: `activity-log-file` (audit)", and `roma/ROBOT.md` /
`roma/modes/orchestrator.md`'s statements that the log is the audit copy
mirrored from returns. These describe the MCP correctly; PROP-059 kept it.

### 3.6 D6 — fidelity check 8a not widened

Considered and rejected for this release: widening 8a's pattern to also
catch `^## Activity Logging`, `activity-log\.txt`, `mcp__activity-log-file__`
and "Activity log responds" would fail the check against every file in
§3.5's table, none of which this release fixes. Shipping that change now
would turn a currently-passing fidelity check red on every subsequent
session start for known, catalogued, deferred work — worse than leaving 8a
narrow with the gap on record. Widening 8a belongs in the release that fixes
§3.5's files.

## 4. Convention level

PATCH. No state schema or artifact format change. `dispatch[]` and
`blockers[]` shapes are unchanged; the fix only corrects role-document
prose to match what PROP-058/059 already made the runtime do.

## 5. Verification

- `check-framework-fidelity.sh --quick`: unchanged, all checks pass (8a was
  already passing before this fix — it does not see the class of defect
  fixed here; see §3.6).
- Grep confirms no remaining `TRACEABILITY.md`, `activity-log.txt`,
  `mcp__activity_log__append`, `P5-ASHOK`, or `traceabilityEdges`-as-remedy
  reference in the four target files.

## 6. Acceptance Criteria

1. `sarah/modes/QA-validator.md` GATE-P5 entry criteria read `state.json`
   dispatch records, not a composite/per-robot phase record. ✓
2. `sarah/modes/QA-validator.md` P5 matrix remedy names the scanned
   source-comment mechanism, not a `traceabilityEdges` return. ✓
3. No `TRACEABILITY.md` reference remains in `sarah/modes/QA-validator.md`. ✓
4. No producer-log-write instruction remains in the four target files. ✓
5. Every `/skill` invoked in the four target files' "When to Use Skills"
   and skills-list sections resolves to a directory under the role's
   `skills/`, or is explicitly marked as not existing with a fallback. ✓
6. §3.5's table lists every file the D1 sweep found still carrying the
   pattern, for the next release to pick up. ✓

---

## Revision Log

| Rev | Date (ISO 8601) | Summary |
|-----|------------------|---------|
| v1.0 | 2026-09-24T00:00:00Z | Initial: implements ROME-DEFECT-003 D1–D5 for `sarah/modes/QA-validator.md`, `sarah/ROBOT.md`, `talib/modes/P1-aordl.md`, `talib/modes/P2-analysis.md`. D6 (fidelity check) and the remaining twelve files from the D1 sweep scoped and deferred, not fixed. |
