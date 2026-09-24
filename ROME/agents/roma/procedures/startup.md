# Roma Procedure: Startup Project Status Check

## Step 1: Verify Project Structure

```
Check:
- .rome-project.json exists
- ARTIFACTS/ structure exists
- _user_input/raw-requirements/ has materials
- _user_input/technical-brief.yaml present (optional — note if absent)
- ARTIFACTS/_orchestration/state.json exists and is readable
```

Read project metadata:
```javascript
Read: .rome-project.json

Extract:
- projectName
- sponsor
- romeVersion
- frameworkPath
```

## Step 2: Check Phase Status (PROP-059 §5 decision 3)

`state.json` is the source of truth, not a query to the activity-log MCP
(that MCP is the audit copy only — orchestrator.md:180).

```javascript
const state = load(statePath)

For each phase (P0-P5):
  const dispatchEntries = state.dispatch.filter(d => d.phase === "P[N]")
  Verify each dispatch's status: PENDING / IN_PROGRESS / COMPLETE
```

## Step 3: Check for Stale Dispatches

There is no dispatch-record equivalent of "no update in > 24 hours" — a
`dispatch[]` entry carries a single `timestamp`, not an update history. Until
a proposal adds one (ROME-PROP-060 §3.5 notes the same gap in
`p5-capability-coordination.md`), Roma has no mechanical way to detect a
stalled agent from state alone.
