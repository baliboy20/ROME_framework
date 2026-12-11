# MIG-3.6.3→4.0.0 — harness-written records, Role Agent Files, measured spend (PROP-066 §3.3, PROP-067)

Document UID: ROME-MIG-3.6.3-4.0.0
Status: Active
Source: ROME-PROP-066 §3.3 and ROME-PROP-067 (v4.0.0)

## applies
conventionLevel `3.6.3` → `4.0.0`

## transforms
Applied by `state.js#load` on first load, idempotent:
- `state.harness = { mode: "shadow" }` when absent. Shadow mode accepts records
  from the orchestrator with a `SOURCE_UNVERIFIED` flag, so nothing an upgraded
  project already holds is refused.
- Existing dispatch, return and verdict records are not rewritten. A record with
  no `source` is a pre-4.0.0 record; it stays valid as recorded (AX-19). Only a
  harness verdict must cite a harness-recorded dispatch, and only new verdicts
  are harness verdicts.
- Existing budgets are unchanged; `measured` stays absent (false) until the
  first hook measurement.

## gaps
- G1 `running-dispatches` closes: **orchestrator**
  A dispatch still RUNNING at upgrade was recorded by the orchestrator, and its
  return will not be recorded: the hooks record only dispatches they saw start.
  Re-dispatch that role by agent name (`rome-<role>-<phase>`, first prompt line
  `ROME-PROJECT: <dir>`). The old record stays RUNNING as history.
- G2 `hooks` closes: **operator**
  The hooks and agent files live in the framework root (`.claude/settings.json`,
  `.claude/agents/`). Run the orchestrator session from the framework root, as
  CLAUDE.md already requires; a session opened elsewhere records nothing.

## semantics
- The orchestrator no longer writes dispatch, return, verdict or spend records;
  the SubagentStart and SubagentStop hooks do (`source: hook`).
- A gate verdict comes from the gate role's return (`verdict` field). An
  orchestrator `guard-cli verdict` is flagged in shadow mode and refused in
  enforce mode; an unbound verdict likewise.
- Spend is measured from each sub-agent's transcript; a declared spend figure is
  refused in every mode (AX-44). Roma's own session is not measured.
- A project stays in shadow mode until the sponsor runs
  `guard-cli harness <state> --mode enforce --ts <iso>`.

## postconditions
- State loads; `harness.mode` is `shadow`; `conventionLevel = 4.0.0`.
- G1 done before the next gate of the active increment.

## Revision History
| Rev | Date (ISO 8601) | Summary |
|-----|-----------------|---------|
| v1.0 | 2026-12-11 | Shipped with v4.0.0 per ROME-AX-35 (same-release migration step). |
