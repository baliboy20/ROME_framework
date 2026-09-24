# ROME-PROP-060: Role-doc cutover fix — close ROME-DEFECT-003

| Field | Value |
|-------|-------|
| **UID** | ROME-PROP-060 |
| **Title** | Role-doc cutover fix — Sarah and Talib rewritten off pre-PROP-058/059 mechanisms; scope of remaining work fixed |
| **Status** | Implemented (v3.5.2, 2026-09-24) |
| **Author** | Archie |
| **Created** | 2026-09-24T00:00:00Z |
| **Origin** | ROME-DEFECT-003 (role documents carry pre-cutover instructions after PROP-058/059), raised by a cross-session report, re-verified by Archie |
| **Targets** | `agents/sarah/modes/QA-validator.md`, `agents/sarah/ROBOT.md`, `agents/sarah/skills/verify-change-implementation/SKILL.md`, `agents/sarah/skills/verify-traceability/SKILL.md`, `agents/talib/modes/P1-aordl.md`, `agents/talib/modes/P2-analysis.md`, `agents/talib/ROBOT.md`, `agents/bootstrap/modes/P0-bootup.md`, `agents/bootstrap/ROBOT.md`, `agents/clara/modes/P3-design.md`, `agents/clara/ROBOT.md`, `agents/pma/modes/P3-design.md`, `agents/pma/ROBOT.md`, `agents/lucien/modes/P4-config.md`, `agents/lucien/skills/scaffold-workspace/SKILL.md`, `agents/lucien/ROBOT.md`, `agents/ashok/modes/P5-generation.md`, `agents/ashok/ROBOT.md`, `agents/charlie/modes/P5-generation.md`, `agents/charlie/ROBOT.md`, `agents/reena/modes/P5-generation.md`, `agents/reena/ROBOT.md`, `agents/roma/procedures/*.md` (five files), `rome-core/VERSION`, `rome-core/migrations/3.5.1-3.5.2/step.md`, `CHANGELOG.md` |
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

### 3.5 The rest of the D1 sweep — fixed in a second pass, same session

The table below was originally written as deferred scope. The user asked
for commit-then-sweep in the same session, so it was completed rather than
left; this section records what was actually done, not what was planned.

| File | Fix |
|---|---|
| `bootstrap/modes/P0-bootup.md` (→ 1.2.0), `bootstrap/ROBOT.md` | Activity-log file initialization, PHASE-0 append/query calls removed. Bootstrap now confirms `state.json` exists (created by `rome-start.cjs` before bootstrap runs) instead of creating a parallel log. |
| `clara/modes/P3-design.md` (→ 1.2.0), `clara/ROBOT.md` | "Log Assignment Start", "Log Completion", "Activity Logging (P3)" section, and the ROBOT.md MCP-tools append/query block removed. Steps renumbered 1-7. |
| `pma/modes/P3-design.md` (→ 1.3.0, two passes — see below), `pma/ROBOT.md` (→ 1.2.0) | "Log Phase Start", "Create Feature Entries" (rewritten — no `features[]` array exists, points to `phase3-handover.md` instead), "Log Phase Completion", "Activity Logging (P3)" section all removed; `pma/ROBOT.md`'s 20-item flat procedure list and direct blocker-append instruction fixed the same way. Steps renumbered 1-20 in the mode file (including the `4a-0/4a/4b/4c` sub-labels and Stage overview ranges) and 1-19 in ROBOT.md. |
| `lucien/modes/P4-config.md` (→ 1.1.0), `lucien/skills/scaffold-workspace/SKILL.md` | "Log Phase Start", "Log Workspace Creation" (substep 5.5), "Log Phase Completion", "Activity Logging (P4)" section removed. Steps renumbered 1-12, substeps 4.1-4.4 and 5.1-5.3. |
| `roma/procedures/logging-compliance.md` | Retired to a stub: its entire premise (monitoring producer log entries) no longer applies and nothing referenced the file. Left in place, emptied, rather than deleted. |
| `roma/procedures/blocker-resolution.md` | Detection and tracking rewritten to `state.json` `blockers[]` (`{id, phase, description, owner, status}`) instead of activity-log query/append. |
| `roma/procedures/amendment-handling.md` | No `state.json` field replaces the removed activity-log AMENDMENT event — flagged as an open gap, not fabricated; amendments now route through a `blockers` entry pending a proposal. |
| `roma/procedures/p5-capability-coordination.md` | Same gap, larger: the whole file tracked per-capability/per-feature/per-story progress via the activity log, and there is no `features[]`/`capabilities[]`/`stories[]` array in `state.json`. Flagged at the top of the file rather than rewritten with an invented mechanism; the non-functional `mcp__activity-log__*` calls are called out as such. |
| `roma/procedures/phase-transitions.md` | The P0→P1 "verify activity log initialized" bullet dropped; the P5 Composite Completion Protocol — the same "PHASE-5 composite entry" pattern already fixed in Sarah's GATE-P5 — rewritten to the dispatch-record form. |
| `roma/procedures/startup.md` | Rewritten from querying the activity-log MCP for phase/connection status to reading `state.json` `dispatch[]` directly; the stale-entry check (Step 4) marked as having no dispatch-record equivalent, same gap as above. |
| `talib/ROBOT.md` | "Log activity status via activity-log-file MCP" and "Activity logging... for all phase events" removed from the permitted-actions and responsibilities lists. |
| `sarah/skills/verify-change-implementation/SKILL.md` | Checklist item 6 and procedure steps 6-7 (querying the activity log for other robots' CR-domain completion) rewritten to `state.json` `dispatch[]`. |

Not touched, judged legitimate on inspection: every `ROBOT.md` line reading
"inherits the consolidated MCP set: `activity-log-file` (audit)"; Roma's own
audit-writing (`roma/modes/orchestrator.md:115,180`, `roma/ROBOT.md:26,73`)
and its three Change Request Protocol skills
(`analyze-change-impact`, `create-change-request`, `rollback-change`) — Roma
is the orchestrator and PROP-059 keeps it as the one writer of the audit
copy; only producer-side coordination reads/writes were removed.

Not touched, unresolved, lower confidence: `sarah/skills/quality-gate-p2/SKILL.md`
and `quality-gate-p3/SKILL.md`'s "Activity Log Summary" handover-doc section
name, and `approve-change-request/SKILL.md`'s "Activity log entry" as a
listed output — plausibly Sarah's own audit note (legitimate) rather than a
coordination read, but not verified against a return-contract equivalent the
way the fixed items above were. Left alone rather than guessed at.

`sarah/ROBOT.md`'s skill list (`quality-gate-p1`, `trace-requirements`,
`validate-requirements-completeness`, none of which exist under
`sarah/skills/`) remains unfixed — general drift, not PROP-058/059 cutover
residue, out of this proposal's cause.

### 3.6 D6 — fidelity check 8a still not widened

§3.5's files are now fixed, but 8a is a pattern check, not a semantic one,
and this release did not attempt to make it catch the broader forms (section
headings, the `activity-log.txt` path, `mcp__activity-log-file__`). Widening
it is worth doing in a follow-up so a future regression is caught
mechanically; not done here because it was not required to close what §3.5
found, and the sweep already relied on manual grep + read verification.

### 3.7 Residual known gaps this release does not close

Two gaps surfaced during the sweep that PROP-059 left open and this PATCH
does not invent a mechanism for:

1. **No `features[]`/`capabilities[]`/`stories[]` tracking in `state.json`.**
   `roma/procedures/p5-capability-coordination.md` and PMA's "Create Feature
   Entries" step depended on the activity log for this; there is currently no
   replacement, only the handover document as a static list.
2. **No stale-dispatch detection.** A `dispatch[]` entry has a single
   `timestamp`, not an update history, so nothing can mechanically detect an
   agent that was dispatched and never returned (`roma/procedures/startup.md`,
   the retired `logging-compliance.md`).
3. **No `amendments[]` tracking in `state.json`.** `amendment-handling.md`
   now routes amendment requests through a `blockers` entry as a stopgap.

These are candidates for a future proposal, not defects in this one's scope.

## 4. Convention level

PATCH. No state schema or artifact format change. `dispatch[]` and
`blockers[]` shapes are unchanged; the fix only corrects role-document
prose to match what PROP-058/059 already made the runtime do.

## 5. Verification

- `check-framework-fidelity.sh --quick`: all checks pass, after both the
  first pass (§3.1-3.4) and the sweep (§3.5).
- Full residue grep across `ROME/agents/**/*.md`, filtered against known-
  legitimate forms (MCP-set descriptions, Roma's audit-writing, this
  proposal's own prose): empty except the three items named in §3.5 as
  "not touched, unresolved, lower confidence" and `sarah/ROBOT.md`'s
  separate skill-list drift.
- No `TRACEABILITY.md`, `mcp__activity_log__append`, `P5-ASHOK`, or
  `traceabilityEdges`-as-remedy reference remains anywhere under
  `ROME/agents/`.

## 6. Acceptance Criteria

1. `sarah/modes/QA-validator.md` GATE-P5 entry criteria read `state.json`
   dispatch records, not a composite/per-robot phase record. ✓
2. `sarah/modes/QA-validator.md` P5 matrix remedy names the scanned
   source-comment mechanism, not a `traceabilityEdges` return. ✓
3. No `TRACEABILITY.md` reference remains anywhere under `ROME/agents/`. ✓
   (**Was falsely claimed ✓ in v1.0/v1.1 — see §7.**)
4. No producer-log-write instruction remains anywhere under `ROME/agents/`,
   except the three unresolved items named in §3.5. ✓ (with that exception)
5. Every `/skill` invoked in the four DEFECT-003 target files' "When to Use
   Skills" and skills-list sections resolves to a directory under the role's
   `skills/`, or is explicitly marked as not existing with a fallback. ✓
6. Every file the D1 sweep found is either fixed (§3.5) or its remaining gap
   is named, not silently dropped (§3.7). ✓

## 7. Code-review pass — eight defects in this proposal's own fix

`/code-review medium`, run against both commits, found eight real defects in
this proposal's own work, not in the framework it was fixing. Corroborated
against `subagent.js` and `state.json`'s schema, not speculative. All eight
fixed in a third commit; verified by fresh grep after the fix, not by the
review's word alone.

1. **AC3 was false.** "No `TRACEABILITY.md` reference remains" was verified
   only against the four DEFECT-003 target files — nine more files
   (`ashok/`, `charlie/`, `reena`'s ROBOT.md and P5-generation.md, `sarah`'s
   ROBOT.md and `verify-traceability/SKILL.md`) still required it, still
   blocked GATE-P5 in their own telling, while Sarah's actual gate no longer
   checked for it. Fixed: `TRACEABILITY.md` removed from all nine.
2. **The checker was fixed, the producers were not.** `ashok/`, `charlie/`,
   `reena/modes/P5-generation.md` still instructed producers to return
   `traceabilityEdges` with `implements`/`enforces`/`validates` — the exact
   shape `subagent.js:126-127` rejects under PROP-058. Every P5 run
   following those docs produced a return the guard threw out. Fixed: all
   three rewritten to the scanned source-comment mechanism, matching what
   Sarah's file already said to expect.
3. **One gate fixed, four left broken in the same file.** Sarah's
   GATE-P1–P4 entry criteria still read `PHASE-N status = COMPLETED` — the
   exact field GATE-P5's entry criteria (three sections below) had already
   been rewritten off. Fixed: all four moved to the dispatch-record form.
4. **Summary trimmed, procedure not.** Sarah's top-level skills summary was
   correctly cut to what exists; the detailed per-gate "Skills:" bash blocks
   two sections below still invoked the removed skill names. Fixed: each
   block now calls what exists, or states directly that nothing does.
5. **A second untouched field in the same bullet list.** GATE-P5's own
   "All P5 features status = COMPLETED" line — one bullet below the one
   already fixed — named a field that was never in `state.json`'s schema.
   Fixed: reworded to a read-based check with the `features[]` gap named.
6. **My own fix instructed something that does nothing.**
   `amendment-handling.md` told a robot to set a `severity` field on a
   blocker entry; `subagent.js:322-327`'s `processReturn` keeps only
   `{id, phase, description, owner, status}` — `severity` is silently
   dropped. Fixed: the marker now goes in `description` itself
   (`AMENDMENT: `prefix), the one field that survives.
7. **A file I edited, two lines past where I stopped.**
   `verify-change-implementation/SKILL.md` step 8b still logged the old
   pipe-delimited activity-log format, immediately after steps 6–7 in the
   same procedure were correctly rewritten. Fixed.
8. **My own renumbering broke two cross-references.** `pma/ROBOT.md` cited
   `modes/P3-design.md` "Step 21: Return"; that file's own renumbering
   (this proposal, §3.5) had already moved Return to Step 20. A second
   citation inside `P3-design.md` itself pointed at the wrong step for the
   same reason. Both fixed.

Also found and fixed during verification, not in the original eight: seven
more instances of the same class as #3 — every P3/P4/P5 producer's own
Step-1 entry criteria (`pma`, `charlie`, `reena`, `lucien` ×2, `ashok`) still
had `PHASE-N status = COMPLETED`. Each already had `GATE-P(N-1) = APPROVED`
as a stronger, sufficient condition immediately below it, so the redundant
unfollowable line was removed rather than replaced.

---

## Revision Log

| Rev | Date (ISO 8601) | Summary |
|-----|------------------|---------|
| v1.0 | 2026-09-24T00:00:00Z | Initial: implements ROME-DEFECT-003 D1–D5 for `sarah/modes/QA-validator.md`, `sarah/ROBOT.md`, `talib/modes/P1-aordl.md`, `talib/modes/P2-analysis.md`. D6 (fidelity check) and the remaining twelve files from the D1 sweep scoped and deferred, not fixed. |
| v1.1 | 2026-09-24T00:00:00Z | Sweep completed in the same session (§3.5): bootstrap, clara, pma, lucien, five roma procedures, talib/ROBOT.md and one sarah skill file fixed. Two residual gaps in `state.json` (no feature/capability tracking, no stale-dispatch detection, no amendment tracking) named in §3.7 rather than invented around. D6 (fidelity check 8a) still not widened — noted in §3.6. |
| v1.2 | 2026-09-24T00:00:00Z | Code-review pass (§7): eight defects found in this proposal's own v1.0/v1.1 fix, including a false acceptance-criteria claim (AC3) and producer docs (ashok/charlie/reena) never updated to match the checker Sarah's file was fixed to expect. All eight fixed, plus seven more instances of the same "unfollowable PHASE-N field" pattern found across every P3/P4/P5 producer's own entry criteria during verification. |
| v1.1 | 2026-09-24T00:00:00Z | Sweep completed in the same session (§3.5): bootstrap, clara, pma, lucien, five roma procedures, talib/ROBOT.md and one sarah skill file fixed. Two residual gaps in `state.json` (no feature/capability tracking, no stale-dispatch detection, no amendment tracking) named in §3.7 rather than invented around. D6 (fidelity check 8a) still not widened — noted in §3.6. |
