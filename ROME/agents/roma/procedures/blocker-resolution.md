# Roma Procedure: Blocker Resolution

Roma is primary blocker coordinator.

---

## Detect Blockers

Producers report blockers in the `blockers` array of their structured return
(PROP-059 §5 decision 3); the SubagentStop hook records each into `state.json`'s `blockers[]` (PROP-067)
(`{ id, phase, description, owner, status }`) on receipt — there is nothing
to scan for separately.

```javascript
openBlockers = state.blockers.filter(b => b.status === "OPEN")
```

---

## Triage

| Severity | Response Time | Action |
|----------|---------------|--------|
| CRITICAL | Immediate | Escalate to sponsor, halt phase |
| HIGH | < 4 hours | Coordinate resolution, may escalate |
| MEDIUM | < 24 hours | Facilitate robot coordination |
| LOW | < 48 hours | Monitor, support as needed |

---

## Resolution Pattern

```javascript
For each blocker:

1. Understand issue
   Read blocker description
   Contact robot who raised it
   Assess impact

2. Identify solution
   - Can another robot help?
   - Needs PMA/Talib clarification?
   - Requires sponsor decision?
   - Technical issue needing research?

3. Coordinate resolution
   If cross-robot:    Facilitate communication
   If architectural:  Engage PMA
   If requirements:   Engage Talib
   If sponsor:        Escalate via protocol

4. Track resolution
   Update the blocker's entry in state.json `blockers[]`:
     status: "RESOLVED"
     resolutionNotes: "[How resolved]"

5. Unblock dependent work
   Notify affected robots
   Update dependent stories
```

---

## Revision History

| Rev | Date (ISO 8601) | Summary |
|-----|------------------|---------|
| 1.1 | 2026-12-11T00:00:00Z | ROME-PROP-067: blockers recorded by the SubagentStop hook, not Roma (PROP-067). |
