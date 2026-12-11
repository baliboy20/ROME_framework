# ROME-PROP-067: The harness, not the orchestrator, records dispatches, returns and verdicts; roles become native agent files with tool and model limits

| Field | Value |
|-------|-------|
| **UID** | ROME-PROP-067 |
| **Title** | Each role/mode becomes a generated Claude Code agent file with `tools`, `disallowedTools` and `model`; dispatch and return records are written by `SubagentStart`/`SubagentStop` hooks (option A) or by an Agent SDK runner (option B); a gate verdict is taken from the gate role's own structured return; the orchestrator can no longer write a verdict, dispatch or return; AX-03 restated, AX-14 promoted, AX-45 and AX-46 added |
| **Status** | Implemented (v4.0.0) |
| **Author** | Archie |
| **Created** | 2026-12-10T00:00:00Z |
| **Origin** | ROME-DISC-005 findings 1 and 2, recheck corrections 1–3 |
| **Targets** | New: `ROME/rome-core/orchestrator/agents-build.cjs`, `.claude/agents/rome-*.md` (generated), `ROME/rome-core/orchestrator/hooks/` (A) or `ROME/rome-core/runner/` (B). Changed: `.claude/settings.json` (root), `subagent.js` (`recordDispatch`, `processReturn`, `validateReturn` — verdict field, `source`), `guard.js#recordGateVerdict`, `guard-cli.cjs` (`verdict` removed for orchestrator use; `dispatch`/`return` `--from-hook`), `state.js` (atomic, locked save — shared with PROP-066 §3.3), `agent-roles-standard.md` §2–§5, `gate-decision-standard.md` §3, `roma/modes/orchestrator.md` step 2, every gate-role mode (`sarah/modes/QA-validator.md`), `ontology.md` (AX-03, AX-14, AX-45, AX-46), `lexicon.md`, orchestrator `README.md` (Path A statement), fidelity script (check 10), tests, `VERSION`, `CHANGELOG.md`, migration step |
| **Builds On** | ROME-PROP-035 (single-session lifecycle, guard), ROME-PROP-045 (dispatch-bound verdicts, AX-03), ROME-PROP-044 (AX-12..16 CHECKED), ROME-PROP-059 (model tiers, shared operating rules) |
| **Lands after** | ROME-PROP-065 (removes stale MCP declarations the generated agent files would otherwise copy). PROP-066 depends on §2.1 here. |
| **Supersedes** | The Path A statement "no programmatic SDK runner — by decision" (orchestrator `README.md`), if §2.1 B is chosen |

---

## In Plain Terms

The framework's rule-checker decides whether a phase may move on. It does
this by reading a record: who was asked to do the work, what they handed
back, and whether the quality reviewer approved it. Today the orchestrating
agent writes that record itself. If it skips a step or writes something
untrue, the rule-checker has no way to know. Each agent's role document also
tells it what it may not do, such as "the reviewer must not fix the work",
but nothing stops it, because every agent is given every tool.

This proposal moves the record-keeping out of the orchestrating agent's hands.
The software that runs the agents writes down each start and finish itself,
and the reviewer's approval is read from the reviewer's own answer. Each role
also becomes a proper agent definition that lists the tools it may use and
the model it runs on, so the reviewer physically cannot edit files. Two ways
to do this are offered: add checks to the existing live session, or replace
the live session's loop with a small program that runs it.

---

## 1. Problem

Verified at v3.6.1, 2026-12-10.

### 1.1 The orchestrator writes every record the guard trusts

| Record | Written by | Guard's reliance |
|--------|------------|------------------|
| Dispatch (`state.dispatch[]`) | `subagent.js#recordDispatch`, called by Roma | AX-03 binds a verdict to a dispatch of the gate role; AX-14 reads `spawnedBy` |
| Return | `subagent.js#processReturn`, called by Roma with the text Roma received | Closes the dispatch; applies traceability deltas and blockers |
| Verdict | `guard-cli verdict --dispatch <id>` or `--role <r>`, run by Roma | AX-02, AX-03, AX-04 |

AX-03's own provenance note: "a fully dishonest orchestrator can still
fabricate a dispatch — transcript-level proof is out of scope". The unbound
form (`--role sarah`) is still accepted with a `VERDICT_LEGACY_UNBOUND` audit
flag. AX-14's honest limit: an out-of-band spawn that never calls
`recordDispatch` is invisible.

`recordDispatch`, `processReturn`, `loadRoleSpec` and `budget.policy` have no
CLI (`guard-cli` commands: check, verdict, advance, intake, aib, deviation,
trace, scan, scope, verify, axioms). Roma's loop (`orchestrator.md` step 2)
calls them as JavaScript functions, which a live session can only do by
improvising `node -e` scripts. So the records the guard trusts are written by
ad hoc code, or not at all.

### 1.2 The guard runs only when called

No settings file runs `guard-cli` on any event. Root `.claude/settings.json`
has three `permissions.allow` entries and no hooks. The guard enforces
whatever it is asked; nothing makes Roma ask.

### 1.3 Roles have every tool

`loadRoleSpec` returns `{role, model, systemPrompt, skills, modeFile, sourceDir}`. Roma passes the
prompt to a general-purpose sub-agent. No tool list is applied. Sarah's
`ROBOT.md` "Prohibited: fix issues" is an instruction only; she has Write,
Edit and Bash. The model tier is passed by Roma when it remembers to.

### 1.4 What Claude Code now provides (docs, 2026-12-10; not yet tested live)

- Agent files in `.claude/agents/<name>.md` with frontmatter `tools`
  (restricts to the list), `disallowedTools`, `model` (alias), `skills`
  (preloaded), `isolation: worktree`, `maxTurns`, `permissionMode`, `hooks`.
  Unknown fields are ignored. Project agents load from `.claude/agents/`
  between the working directory and the repository root.
- Agents shipped inside a plugin ignore `hooks`, `mcpServers`,
  `permissionMode`; so ROME's agents and hooks must be project files, not a
  plugin.
- `tools` cannot filter Bash commands; specific commands are blocked with
  `permissions.deny` rules, which also apply to sub-agents.
- Hook events `SubagentStart`, `SubagentStop`, `PreToolUse`, `PostToolUse`.
  Inside a sub-agent, hook input carries `agent_id` and `agent_type`.
  PreToolUse exit 2 blocks the call; SubagentStop `decision: "block"` stops
  the sub-agent from finishing. Full SubagentStart/Stop payload schemas are not
  documented.
- Agent SDK (TypeScript): programmatic `agents` with the same limits,
  in-process hooks, `modelUsage` / `total_cost_usd`, `maxBudgetUsd`.

---

## 2. Decisions required (sponsor)

### 2.1 Enforcement mechanism

| Option | Mechanism | Keeps | Limits |
|--------|-----------|-------|--------|
| **A (recommended now): hooks in the live session** | `SubagentStart` hook writes the dispatch; `SubagentStop` hook validates the return, records it and, for a gate role, records the verdict from it. `PreToolUse` hooks deny direct writes to `state.json` and deny `guard-cli` record commands from the orchestrator. | Path A; the sponsor's live session; Seez. | Roma's own session can still run arbitrary shell code. Hooks raise forging from "write a string" to "deliberately bypass a hook"; the audit records every hook write, so a record without a hook write is visible. Depends on undocumented payload fields: spike first (§3.1). |
| B: Agent SDK runner | A Node runner (`rome-run`) owns the loop: `driver.nextAction()`, dispatch via the SDK with per-role `agents` definitions, records written in-process, Sarah in a separate query. Roma becomes a judgement agent the runner consults (routing ambiguity, sponsor questions, change triage). | The guard, state, contracts unchanged. | Reverses the Path A decision. Sponsor interaction moves to the runner's terminal or Seez. Authentication and billing for SDK runs to be confirmed (likely an API key, billed per use). Largest change. Enables CI runs and PROP-066 option B. |
| C: native agent files only | §3.2 without hooks. | Everything. | Tool limits become real; record-keeping stays with Roma. Partial. |

**Recommended:** A now, as v4.0.0. B as a later proposal once the reference
application (ROME-DISC-005 §4) shows where the live session fails. A's agent
files and record shapes are reused unchanged by B.

### 2.2 Verdict source

| Option | Effect |
|--------|--------|
| **Recommended: from the return** | A gate role's structured return gains a required `verdict` object (`gate`, `decision: APPROVE\|BLOCK`, `reasons[]`). The `SubagentStop` hook records it. `guard-cli verdict` is removed from the orchestrator's use (kept only for tests behind `--test`). |
| Roma relays it, bound to a hook-written dispatch | Smaller change; Roma still types the decision. |

### 2.3 Legacy unbound verdicts

**Recommended:** refused from v4.0.0 (AX-03 transitional clause removed).
Verdicts already in a project's ledger stay valid (AX-19).

---

## 3. Fix (assumes §2.1 A, §2.2 from the return, §2.3 refused)

### 3.1 Spike (before any code)

Throwaway project agent `rome-spike` with `tools: Read`, and hooks on
`SubagentStart`, `SubagentStop`, `PreToolUse` that log their input JSON.
Establish and record in this proposal's revision log:

1. The main session's Agent tool selects `rome-spike` by name.
2. `SubagentStart` and `SubagentStop` payloads carry `agent_id` and
   `agent_type`; whether `SubagentStop` carries the sub-agent's final text.
3. `PreToolUse` inside the sub-agent carries `agent_type`; outside it, none.
   A `SubagentStart`/`SubagentStop` matcher such as `rome-*` selects by agent
   name (not documented).
4. A `Write` call from `rome-spike` fails (tool not in `tools`).
5. `SubagentStop` `decision: "block"` keeps the sub-agent working and shows it
   the reason.

If 2 fails (no final text), the return is captured by a `PostToolUse` hook
on the Agent tool in the parent instead (its `tool_response`). If 1 or 2 both
fail, fall back to option C and re-plan.

#### 3.1.1 Spike result (2026-12-10, Claude Code 2.1.341, headless `claude -p`, model `haiku`)

| # | Question | Result |
|---|----------|--------|
| 1 | Agent tool selects `rome-spike` by name | Yes: `subagent_type: "rome-spike"`. |
| 2 | Start/Stop payloads carry `agent_id`, `agent_type`; Stop carries final text | Yes. `SubagentStop` carries `last_assistant_message` (the return) and `agent_transcript_path`. |
| 3 | `PreToolUse` inside carries `agent_type`, outside none; `rome-*` matcher | Yes and yes. `rome-*` matched, but one agent cannot show whether the matcher is a glob or a regex (as a regex it matches any name containing `rome`). Use exact names or `^rome-`. |
| 4 | `Write` from `rome-spike` fails | Stronger: the sub-agent was not offered a Write tool at all. |
| 5 | `SubagentStop` `decision: "block"` keeps it working and shows the reason | Yes. The agent corrected its return; the second stop had `stop_hook_active: true`. |

Further findings:
- The Agent tool ran the sub-agent asynchronously. Its `PostToolUse`
  `tool_response` is `{status: "async_launched", agentId, …}`, not the return
  and not tokens. The fallback in step 2 above would not work; `SubagentStop`
  is the capture point.
- Per-agent spend for PROP-066 §3.3: the agent transcript (`agent_transcript_path`)
  holds per-message `usage`. Summing it gave 2,570 output tokens against 1,681
  in the session's `modelUsage`; entries repeat during streaming, so a reader
  must count each message id once. The session total is in `claude -p
  --output-format json` (`modelUsage`, `total_cost_usd`: $0.0067 here).
- The sub-agent saw the user's own account instructions (a claude.ai docs
  connector told it to create a doc). It ignored them, but sub-agents are not
  isolated from user-level settings and connectors.

Outcome: option A is feasible. §3.3 captures the return at `SubagentStop`.

### 3.2 Native agent files (generated)

- `agents-build.cjs` generates one file per role/mode: 13 files
  (`rome-bootstrap-p0`, `rome-surveyor-p0.5`, `rome-talib-p1`, `rome-talib-p2`,
  `rome-pma-p3`, `rome-clara-p3`, `rome-charlie-p3.5`, `rome-reena-p3.5`,
  `rome-lucien-p4`, `rome-ashok-p5`, `rome-charlie-p5`, `rome-reena-p5`,
  `rome-sarah-gate`) into the repo root `.claude/agents/`.
- Body = today's `loadRoleSpec` system prompt (ROBOT.md + mode + shared
  operating rules). Frontmatter: `name`, `description`, `model` (from
  `model-tiers.json`), `tools` (from a new `tools` map in `model-tiers.json`,
  renamed `role-profiles.json`), `skills` (the role's `skills/` folders).
- Tool profiles:

| Profile | Roles | `tools` |
|---------|-------|---------|
| gate | Sarah | Read, Grep, Glob, Bash. A `PreToolUse` hook in her agent file's own `hooks` frontmatter allows only an allow-list of Bash commands (validators, test runners, `guard-cli` read commands such as `check`, `trace`, `axioms`) and denies the rest. A settings-level `permissions.deny` would apply to every role, so it is not used. |
| producer-docs | Bootstrap, Surveyor, Talib, PMA, Clara, Lucien | Read, Grep, Glob, Write, Edit, Bash |
| producer-code | Ashok, Charlie, Reena | Read, Grep, Glob, Write, Edit, Bash |

- `ROME/agents/` stays the source. The generated files are committed;
  fidelity check 10 fails when they differ from a fresh build.
- `isolation: worktree` is not used. It creates a worktree of the session's
  repository (`ROME_framework/`), and project folders are separate repositories
  excluded by `.gitignore`, so a worktree would not contain the project.
  Parallel P5 isolation stays as today (component ownership, PROP-038).
- Expert packs (`experts.selectPacks`) stay dynamic: Roma adds them to the
  dispatch prompt, as now.

### 3.3 Hooks (root `.claude/settings.json`)

| Event | Matcher | Action |
|-------|---------|--------|
| SubagentStart | `rome-*` | `guard-cli dispatch --from-hook`: records the dispatch with `source: hook`, `agent` = `agent_id`, role/phase from `agent_type`. |
| SubagentStop | `rome-*` | `guard-cli return --from-hook`: validates the structured return (`subagent.js#validateReturn`); invalid → `decision: block` with the schema errors; valid → `processReturn` with `source: hook`; for `rome-sarah-gate`, records the verdict from the return. |
| PreToolUse | `Write\|Edit` | Deny any path ending `_orchestration/state.json`. Deny writes under a project's `SOURCE/` unless the active phase is P5 or P3.5 (prototype). |
| PreToolUse | `Bash` | Deny `guard-cli verdict`, and `node -e`/`node -p` scripts that `require` `state.js`, `subagent.js` or `guard.js`, when no `agent_type` is present (the orchestrator). |

The hook scripts live in `ROME/rome-core/orchestrator/hooks/` and resolve the
project from the dispatch prompt's first line (`ROME-PROJECT: <dir>`), which
Roma must include; a missing line blocks the dispatch at SubagentStart.

### 3.4 Engine changes

- `recordDispatch`, `processReturn`: require `source: 'hook'|'runner'`; any
  other source throws.
- `recordGateVerdict`: accepts a verdict only from a return with
  `source: hook|runner` on a dispatch of the gate role; the `role`-string path
  and the legacy-unbound path are removed.
- Return schema (`subagent.js#validateReturn`): gate-role returns require `verdict`.
- `state.js#save`: atomic rename plus `state.json.lock` (shared with PROP-066
  §3.3; whichever lands first implements it).

### 3.5 Role documents and standards

- `orchestrator.md` step 2: dispatch by agent name (`rome-<role>-<phase>`),
  first prompt line `ROME-PROJECT: <dir>`; no `recordDispatch`/`processReturn`
  calls; read the outcome from `state.json`.
- `sarah/modes/QA-validator.md`: the return carries the `verdict` object; no
  other channel.
- `agent-roles-standard.md` §2–§5: role → agent file; tool profiles; records
  are hook-written. `gate-decision-standard.md` §3: rules r2–r3 restated.
- Orchestrator `README.md`: Path A retained, now with harness-written records.

### 3.6 Axioms (ontology)

- **AX-03 restated:** a verdict is accepted only from the structured return of
  a harness-recorded dispatch of the gate's designated role for that phase.
  ENFORCED; transitional clause removed.
- **AX-14 promoted** CHECKED → ENFORCED: every dispatch is written by the
  harness at spawn; a spawn of a `rome-*` agent cannot go unrecorded.
- **AX-45 (new):** dispatch, return and verdict records are written only by
  the harness (hook or runner), never by the orchestrator. ENFORCED
  (`subagent.js`, `guard.js`, source checks), tagged tests.
- **AX-46 (new):** a role's tools are fixed by its agent file; the gate role
  has no file-writing tool. CHECKED (fidelity 10 over generated files).
- Honest limit, stated with AX-45: the orchestrator's own shell remains
  unrestricted under option A; a deliberate bypass of a hook is possible and
  leaves a state change with no matching hook audit event. Option B removes
  this.

Axiom numbers are provisional; PROP-066 proposes AX-44. Numbers are fixed at
implementation in landing order.

### 3.7 Lexicon

New rows: **Role Agent File** (generated Claude Code agent definition for one
role/mode; source is `ROME/agents/`), **Harness Record** (a dispatch, return or
verdict record written by a hook or the runner, `source: hook|runner`).

### 3.8 Version and migration

MAJOR, v4.0.0: state records gain `source`; gate returns require `verdict`;
orchestrator no longer writes records. Migration step: existing dispatch and
verdict records get `source: legacy` and stay valid for sealed and completed
phases; a phase in progress at upgrade has its open (`RUNNING`) dispatches
closed with a new status `ABANDONED` and is re-dispatched (gap G1,
orchestrator).

### 3.9 Not in scope

Runner (option B) — later proposal. Seez optional / built-in question tool.
Experts as skills. Security scanning and sandboxing. Worktree isolation for
parallel P5 (needs worktrees of the project repository, not the framework's).
Untrusted-input handling of staged PRD/BRD files.

---

## 4. Ontology, lexicon and axiom alignment

| Item | Effect |
|------|--------|
| AX-03 | Restated; transitional clause removed. |
| AX-13 (separation of duties) | Strengthened: gate role cannot produce (no write tools). |
| AX-14 | CHECKED → ENFORCED. |
| AX-45, AX-46 | New. |
| AX-19 | Existing ledgers preserved (`source: legacy`). |
| EP-5 (no self-approval) | Self-approval now requires bypassing a hook, not writing a string; fully closed only under option B. |
| Lexicon | Role Agent File, Harness Record. |

## 5. Verification

1. Spike results recorded (§3.1).
2. `agents-build.cjs` output matches committed `.claude/agents/`; fidelity 10 passes; an edited ROBOT.md without rebuild fails it.
3. A `rome-sarah-gate` instance that attempts `Write` is refused.
4. End-to-end on a test project: P1 dispatch → hook-written dispatch and return in `state.json` with `source: hook`; Sarah's return verdict recorded; `guard-cli advance` passes.
5. Roma running `guard-cli verdict` or editing `state.json` directly is denied by the PreToolUse hook.
6. A malformed return is blocked at SubagentStop and the sub-agent corrects it.
7. Tagged tests for AX-03, AX-14, AX-45; all suites and fidelity pass.
8. A v3.6.x project mid-P2 upgrades with the migration step; its sealed P1 verdict stays valid.

## 6. Acceptance criteria

- AC1: Spike documented; mechanism confirmed or fallback taken.
- AC2: 13 generated agent files with model and tools; check 10.
- AC3: Hooks write every dispatch, return and gate verdict; orchestrator writes none.
- AC4: Engine refuses non-harness records; unbound verdicts refused.
- AC5: Role docs and standards restated; AX-03/14/45/46 in the ontology with tests.
- AC6: v4.0.0, migration step with G1, CHANGELOG, registry rows.

---

## Revision Log

| Rev | Date (ISO 8601) | Summary |
|-----|------------------|---------|
| v1.0 | 2026-12-10T00:00:00Z | Draft from ROME-DISC-005 findings 1–2. Records the guard trusts are written by the orchestrator; three options (hooks, SDK runner, agent files only); hooks recommended now, runner later; verdict taken from the gate role's return; AX-03 restated, AX-14 promoted, AX-45/46 proposed; spike required first. |
| v1.1 | 2026-12-10T00:00:00Z | Recheck: return schema is `subagent.js#validateReturn`, not `contracts.js`; `isolation: worktree` dropped (worktree of the framework repo excludes the gitignored project); `ABANDONED` marked as a new status; spike item 3 adds matcher-by-name; runner billing marked unconfirmed. |
| v1.2 | 2026-12-10T00:00:00Z | §3.1 spike run; results in §3.1.1. All five points hold. The `PostToolUse` fallback does not work (the sub-agent runs asynchronously); `SubagentStop` is the capture point. Per-agent spend is readable from the agent transcript (count each message once). Matcher syntax unresolved: use exact names. |
| v1.3 | 2026-12-11T00:00:00Z | Implemented (v4.0.0). Sponsor decisions 2026-12-10: §2.1 A, §2.2 from the return, §2.3 refused; shadow mode before enforcement. Deviations: AX-45 and the §2.3 refusal apply in enforce mode only (shadow default); project queued at PreToolUse(Agent) because SubagentStart carries no prompt; Sarah's Bash allow-list in the shared PreToolUse hook keyed on agent name, not her agent-file hooks; producers keep all tools but Agent (a list would drop Seez); agent names hyphenate dots; skills listed as paths; SOURCE/ writes allowed in P3.5–P5 (Lucien scaffolds in P4); no `guard-cli dispatch\|return` commands; existing records not rewritten to `source: legacy`; tool profiles in new `agent-files.json` (model-tiers.json kept); the stop hook also records the model that actually ran. Verification §5: 1 done; 2 fidelity 10; 3, 5, 6 live and in tests; 4 live with a bootstrap dispatch and a gate verdict (haiku), `advance` after a verdict covered by tests only; 7 tagged tests; 8 covered by the migration step and load defaults, not run on a real v3.6 project. |
