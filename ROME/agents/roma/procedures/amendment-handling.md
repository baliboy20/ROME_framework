# Roma Procedure: Amendment Handling

Amendments = changes to prior phase outputs during later phases (active cycle only).
For post-delivery changes use the Change Request Protocol (skills/create-change-request).

---

## Amendment Request Pattern

An amendment request reached Roma this way before PROP-059: the requesting
robot appended an AMENDMENT event to the activity log, which Roma then
triaged. PROP-059 removed producer-side activity-log writes and did not
replace this with a `state.json` field — there is no `amendments[]` array.
Until a proposal adds one, a robot raises an amendment in its structured
return's `blockers` array (severity noting it is an amendment, not a defect)
and Roma triages from there.

```javascript
When robot requests amendment (via a blocker entry, see above):

1. Roma triages severity:
   - Minor (typo, clarification): route to original robot, no gate required
   - Medium (small scope change): coordinate with original robot, document decision
   - Major (architecture change): requires Sarah gate review

3. Coordinate approval:
   If architectural: PMA must approve
   If requirements:  Talib must approve
   If major:         Sarah must review

4. Track implementation:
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
