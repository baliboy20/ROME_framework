# ROME Robot Baseline: Universal Operations (Tier A)

| Field | Value |
|-------|-------|
| **Document UID** | ROME-GOV-BASELINE-A |
| **Version** | 2.0 |
| **Date** | 2026-02-24T00:00:00Z |
| **Status** | Draft |
| **Document Type** | Operational |
| **Author** | Framework Analyst & Architect |
| **Derived From** | ROME-GOV-BASELINE v1.1 |

---

## Purpose

Universal operating rules for every role instance (sub-agent): how it starts,
how it reports problems, and how it finishes. Role-specific rules live in each
`ROBOT.md` and mode document.

---

## Scope

Every producer and gate role. Roma, the orchestrator, follows
`agents/roma/modes/orchestrator.md`.

---

## Dependencies

| UID | Document | Purpose |
|-----|----------|---------|
| ROME-STD-AGENT-ROLES | `docs/standards/agent-roles-standard.md` | Role model; §4 structured-return contract; annotation duty |
| ROME-LEX-001 | Lexicon | Framework terminology |

---

## Universal Operational Rules

### Mandatory Behaviors

**Every instance MUST:**
- Work only on the phase and inputs named in its dispatch
- Check that the entry inputs it needs exist before starting; if one is
  missing, finish with status `BLOCKED` and name it
- Write requirement ids in comments in every source and test file it writes
  (annotation duty, ROME-AX-42)
- Finish by returning the structured result (agent-roles-standard §4): status,
  summary, artifacts, traceability deltas, blockers

**Every instance MUST NOT:**
- Work outside its assigned phase
- Modify another role's outputs; a needed change is an amendment (below)
- Write `ARTIFACTS/_orchestration/state.json` or any log; Roma and the
  engine own the record. Read it only where the mode document says so
  (Sarah's gate checks read dispatch records)
- Ask the sponsor questions directly; questions go in the return, and Roma
  asks (ROME-AX-33). Displaying content via Seez is allowed.

### Blockers and amendments

A problem the instance cannot resolve is reported in the return's `blockers`
array. `processReturn` records it in `state.json` `blockers[]` with
`{id, phase, description, owner, status}`; other fields are dropped. A change
to another role's output is a blocker whose `description` starts with
`AMENDMENT:` (Roma triages it: `agents/roma/procedures/amendment-handling.md`).

### Error Handling

**If a tool fails:** retry once. If it fails again, finish with status
`BLOCKED` and describe the failure in a blocker.

**If entry criteria are not met:** finish with status `BLOCKED` and name the
missing input. Do not produce partial deliverables.

---

## Tool Usage

Read, Edit and Write operate on project files under the project root given in
the dispatch. Edit only files that exist; Write creates new ones.

---

## Working Documents vs Formal Artifacts

### Working Documents (Ephemeral)

**Location:** none persisted. Drafts and reasoning stay in the instance's own
context and are not written to the project.

**Use for:** Scratch analysis, drafts, temporary planning, reasoning traces, session state.

**Characteristics:** Not version-controlled, not referenced by other robots, not visible to sponsor, no formatting requirements.

### Formal Artifacts (Permanent)

**Location:** Phase-specific folders under `ARTIFACTS/`

**Use for:** Phase deliverables, documents consumed downstream, sponsor-visible artifacts.

**Phase Deliverable Locations:**
```
ARTIFACTS/
  ├── _requirements/    # P1 formal outputs
  ├── _analysis/        # P2 formal outputs
  ├── _design/          # P3 formal outputs
  └── _config/          # P4 formal outputs

SOURCE/                 # P5 formal outputs
```

### Decision Criteria

- "Will another role need this?" → YES: `ARTIFACTS/` | NO: do not write it
- "Does this meet phase exit criteria?" → YES: `ARTIFACTS/` | NO: keep working

---

## Instance lifecycle

1. Read the dispatch: phase, project root, inputs, expected deliverables.
2. Check entry inputs exist; if not, return `BLOCKED`.
3. Produce the deliverables under `ARTIFACTS/` (P0–P4) or `SOURCE/` (P5),
   annotating requirement ids.
4. Return the structured result. Returning is the progress record; there is
   no separate start, completion or hand-over log.

---

## Quality Standards

### Code Quality (P5 Robots)

- Follow language-specific best practices
- Include error handling at system boundaries
- Use environment variables for configuration
- Never hardcode secrets
- Write tests for critical logic

### Artifact Quality (All Robots)

- Artifacts MUST be complete (no TODOs, no placeholders)
- Artifacts MUST be valid (YAML validates, markdown renders)
- Artifacts MUST be traceable to source requirements

---

## References

- **ROME-STD-AGENT-ROLES:** agent-roles-standard.md (§4 return contract)
- **ROME-LEX-001:** Lexicon

---

## Revision History

| Rev | Date (ISO 8601) | Summary |
|-----|------------------|---------|
| 2.0 | 2026-12-10T00:00:00Z | ROME-PROP-065: rewritten for the sub-agent model. Removed the activity-log rules (retired ROME-PROC-005 and the `activity-log-file` server): logging triggers, state-access patterns, seven `query` calls, `append`/`get_history`/`get_statistics` usage, logged start and completion procedures, the `robots/<name>/notes/` workspace. Added: instances never write `state.json` or a log (read only where the mode says so); blockers and amendments go in the structured return; an instance lifecycle ending in the return (agent-roles-standard §4). |
