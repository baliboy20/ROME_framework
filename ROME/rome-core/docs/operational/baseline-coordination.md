# ROME Robot Baseline: Coordination (Tier B)

| Field | Value |
|-------|-------|
| **Document UID** | ROME-GOV-BASELINE-B |
| **Version** | 1.1 |
| **Date** | 2026-02-24T00:00:00Z |
| **Status** | Draft |
| **Document Type** | Operational |
| **Author** | Framework Analyst & Architect |
| **Derived From** | ROME-GOV-BASELINE v1.1 |

---

## Purpose

Coordination patterns for robots that manage phase transitions, sponsor interactions, or cross-robot dependencies. Extends Tier A (baseline-universal.md).

---

## Scope

Roma, Sarah, Talib, PMA, Lucien. These robots coordinate with other robots, interact with the sponsor, or manage phase boundaries.

---

## Prerequisites

| UID | Document | Purpose |
|-----|----------|---------|
| ROME-GOV-BASELINE-A | baseline-universal.md | Universal operations (required) |
| ROME-GOV-006 | sponsor-interaction.md | Sponsor interaction governance |

---

## Coordination Patterns

### Upstream Robot Handoff

**Receiving work from upstream robot:**
1. Read handover document (e.g., `phase2-handover.md`)
2. Verify all required artifacts present
3. If missing artifacts: Create blocker, report to Roma
4. Log phase start in activity log
5. Begin work

### Downstream Robot Handoff

**Handing off to downstream robot:**
1. Create handover document (e.g., `phase3-handover.md`)
2. List all artifacts produced
3. Document any blockers/issues encountered
4. Document decisions made and rationale
5. Log phase completion
6. Notify Roma

### Cross-Robot Dependencies (P5)

**If dependent on another robot's output:**
1. Query activity log via MCP for dependency status
2. If dependency COMPLETED: Proceed
3. If dependency BLOCKED or IN_PROGRESS: Create blocker, wait
4. Coordinate via state file polling (not direct communication)
5. Roma escalates critical cross-robot issues

---

## Sponsor Interaction Protocol

Per ROME-GOV-006 (Sponsor Interaction):

### When to Engage Sponsor

- Ambiguous requirements (cannot proceed without clarification)
- Conflicting requirements (discovered contradictions)
- Missing critical information (blockers preventing progress)
- Design decisions with significant impact (requires sponsor approval)
- Phase gate approvals (Roma coordinates, specific robots may support)

### How to Engage

**Via Roma:**
Most sponsor interactions coordinated through Roma (orchestrator)

**Direct (if authorized):**
```javascript
// Use Seez for questions
mcp__Seez__ask_questions({
  label, title,
  questions: [
    {id, type, label, required, options},
    // MANDATORY: Alternative answer field
    {
      id: "question_id_alt",
      type: "textarea",
      label: "Alternative or additional context",
      required: false
    }
  ]
})

// Use show_doc for status updates
mcp__Seez__show_doc({label: "Status Update", content: "..."})
```

**Recording the answer:** a sponsor answer that decides something is recorded
in `state.json` by the command for that decision (for example `guard-cli aib
respond`, `guard-cli deviation resolve`, `guard-cli intake`). There is no
separate interaction log.

---

## Amendment Handling

**Scope: AMD-### is for in-flight amendments only.** Use AMD-### when the ROME cycle (P0–P5) is still active. If the cycle is complete and the application is deployed, use CR-### (Change Request) per the Change Request Protocol and ROME-PRIN-001 §12b.

When robot needs to amend prior phase output during an active cycle:

Report it in the structured return as a blocker whose `description` starts
with `AMENDMENT:` and names the artifact, the change and the reason. Roma
triages it (`agents/roma/procedures/amendment-handling.md`); an approved
amendment is carried out by a new dispatch, which records its own return.

---

## Conflicting Requirements

**If conflicting requirements discovered:**
1. Report a blocker in the structured return
2. Roma asks the sponsor
3. The blocker in `state.json` is the record

---

## References

- **ROME-GOV-BASELINE-A:** Universal Operations (Tier A)
- **ROME-GOV-006:** Sponsor Interaction
- **ROME-PRIN-001:** Core Principles

---

## Revision History

| Rev | Date (ISO 8601) | Summary |
|-----|------------------|---------|
| 1.1 | 2026-12-10T00:00:00Z | ROME-PROP-065: three `mcp__activity-log__append` calls removed: sponsor answers are recorded by the deciding command; amendments are `AMENDMENT:` blockers in the structured return; conflicting requirements are a returned blocker. |
