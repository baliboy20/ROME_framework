# Roma Procedure: Amendment Handling

Amendments = changes to prior phase outputs during later phases (active cycle only).
For post-delivery changes use the change queue and a change-scoped run (re-entry mode in `modes/orchestrator.md`; PROP-054).

---

## Amendment Request Pattern

An amendment request reached Roma this way before PROP-059: the requesting
robot appended an AMENDMENT event to the activity log, which Roma then
triaged. PROP-059 removed producer-side activity-log writes and did not
replace this with a `state.json` field — there is no `amendments[]` array.
Until a proposal adds one, a robot raises an amendment in its structured
return's `blockers` array. `subagent.js`'s `processReturn` keeps only
`{id, phase, description, owner, status}` from a blocker entry — any other
field (a `severity` value, an `isAmendment` flag) is silently dropped. So the
marker has to live in `description` itself, as plain text: start it with
`AMENDMENT:` so Roma (and anyone reading `state.json` later) can tell it
apart from an ordinary defect blocker.

```javascript
When robot requests amendment (blocker entry, description starting "AMENDMENT: "):

1. Roma triages severity:
   - Minor (typo, clarification): route to original robot, no gate required
   - Medium (small scope change): coordinate with original robot, document decision
   - Major (architecture change): requires Sarah gate review

2. Coordinate approval:
   If architectural: PMA must approve
   If requirements:  Talib must approve
   If major:         Sarah must review

3. Track implementation:
   Robot makes the change and reports it in its next structured return.
   Roma verifies the change against that return.
```

---

## Triage Rules

| Severity | Criteria | Roma Action |
|----------|----------|-------------|
| Minor | Typo, label clarification, formatting | Route to robot — no gate |
| Medium | Scope clarification, small field addition | Coordinate original robot — document |
| Major | Architecture change, new requirement, API contract change | Escalate to Sarah gate |
