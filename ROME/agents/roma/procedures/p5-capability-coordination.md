# Roma Procedure: P5 Capability Coordination

Triggered after GATE-P4 APPROVE. Roma reads capability declarations and dependencies
from `tech-stack.yaml` and coordinates parallel execution.

**Gap, not fixed here (ROME-PROP-060 §3.5):** the steps below once tracked
per-capability, per-feature and per-story progress in the activity log. That
log is retired (PROP-059 removed it as a coordination channel; PROP-065
removed the server). `state.json` has no `features[]`, `capabilities[]` or
`stories[]` array; `dispatch[]` tracks completion per dispatched instance only.
The procedural intent below describes what Roma still needs to do until a
proposal gives finer-grained tracking a record.

---

## Step 1: Build Dependency Graph

```javascript
const techStack = Read("ARTIFACTS/_design/design-decisions/tech-stack.yaml")
const capabilities = techStack.capabilities  // [{id, technology, robot, workspace}, ...]
const dependencies = techStack.dependencies  // {api: [database], ui-app: [api], ...}

FOR EACH capability in capabilities:
  deps = dependencies[capability.id] or []
  IF every dependency's P5 dispatch is COMPLETE in state.json (dispatch[]):
    capability is READY — assign robot to start
  ELSE:
    capability is BLOCKED — wait for dependencies
```

Capabilities with no dependencies start immediately. Multiple capabilities assigned to
the same robot execute sequentially by that robot.

---

## Step 2: Assign Layer Work

```javascript
Parse actionlist.md for feature assignments:

For each feature (FEAT-###):
  Create capability stories:
    FOR EACH capability in tech-stack.yaml.capabilities:
      Create stories: STORY-[EPIC]-[FEAT]-[SEQ]-[capability.id]
      Assign to: capability.robot

Notify robots:
  FOR EACH capability in capabilities:
    deps = dependencies[capability.id] or []
    IF deps.length == 0:
      "[capability.robot]: Begin [capability.id] for [N] features (no dependencies)"
    ELSE:
      "[capability.robot]: [capability.id] depends on [deps] — wait for completion"
```

---

## Step 3: Monitor Capability Progress

```javascript
MONITOR_P5_PROGRESS:
  FOR EACH capability in capabilities:
    robot = capability.robot
    stories = query_activity_log({robot: robot, capability: capability.id})

    completed  = stories.filter(s => s.status == COMPLETED)
    in_progress = stories.filter(s => s.status == IN_PROGRESS)
    blocked    = stories.filter(s => s.status == BLOCKED)
    pending    = stories.filter(s => s.status == PENDING)

    // Unblock capabilities whose dependencies are now satisfied
    IF capability.status == BLOCKED:
      deps = dependencies[capability.id] or []
      all_deps_done = deps.every(dep =>
        query_activity_log({capability: dep, status: COMPLETED}).length > 0
      )
      IF all_deps_done:
        UNBLOCK capability — notify robot to start

    // Mark capability complete
    IF pending.length == 0 AND in_progress.length == 0 AND blocked.length == 0:
      LOG capability COMPLETED
```

---

## Step 4: Feature-Level Completion Tracking

```javascript
For each feature (FEAT-###):
  Track capability completion:
    FOR EACH capability in tech-stack.yaml.capabilities:
      capability_done = FEAT-###-[capability.id] status == COMPLETED

  If all capabilities complete:
    Mark FEAT-### as COMPLETED
    Log completion date

  If any capability blocked:
    Identify blocker
    Check dependency graph for upstream capability status
    Coordinate resolution
    Update dependent robots
```

---

## Step 5: Integration Issue Coordination

```javascript
When integration issues arise:

1. Identify affected capabilities
   Example: "Charlie's UI requires API field not in Reena's endpoint"

2. The instance that found the mismatch reports it as a blocker in its
   structured return; `subagent.js#processReturn` records it in
   `state.json` `blockers[]` (owner, phase, description). Roma writes no
   separate entry.

3. Coordinate fix:
   - Notify affected robot
   - Track resolution
   - Notify dependent robot when resolved
```

---

## Revision History

| Rev | Date (ISO 8601) | Summary |
|-----|------------------|---------|
| 1.1 | 2026-12-10T00:00:00Z | ROME-PROP-065: gap note rewritten: the activity log and its server are retired (PROP-059, PROP-065); two `mcp__activity-log__append` calls removed (feature entry: no state record exists; blocker: recorded from the structured return); dependency readiness read from `state.json` dispatch records. |
