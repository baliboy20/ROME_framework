# ROME-PROP-066: The budget counts measured spend, or stops claiming to control it

| Field | Value |
|-------|-------|
| **UID** | ROME-PROP-066 |
| **Title** | Spend is recorded only from a harness measurement (hook or runner), never reported by the orchestrator; `guard-cli budget` exposes the policy; until measurement exists the budget is declared inactive |
| **Status** | Implemented (v3.6.3, v4.0.0) |
| **Author** | Archie |
| **Created** | 2026-12-10T00:00:00Z |
| **Origin** | ROME-DISC-005 finding 7 and recheck correction 4 |
| **Targets** | `ROME/rome-core/orchestrator/budget.js`, `guard-cli.cjs` (new `budget` and `spend` commands), `state.js` (budget record shape, atomic save), `ROME/agents/roma/modes/orchestrator.md` (step 2a), `.claude/settings.json` (hook, option A), tests `routing-budget.test.cjs`, `ontology.md` (new axiom), `lexicon.md`, `GETTING-STARTED.md` (`--budget`), `VERSION`, `CHANGELOG.md`, migration step |
| **Builds On** | ROME-PROP-040 Part D (budget, degrade-before-abort), ROME-PROP-048 (per-increment budget) |
| **Depends on** | ROME-PROP-067 §2.1 decision. Option A here uses the hook infrastructure of PROP-067 option A; option B uses its runner. Lands with or after PROP-067. |
| **Supersedes** | Nothing |

---

## In Plain Terms

A project can be given a spending limit. The framework is meant to slow down
as spending nears the limit and to stop and ask the sponsor when it is
reached. In practice nothing ever adds anything to the running total, so the
total is always zero and the framework always carries on. A sponsor who sets
a limit is protected by nothing.

This proposal makes the total come from a measurement taken by the software
that runs the agents, not from a number the orchestrating agent chooses to
report. Until such a measurement is available, the framework will say
plainly that limits are not enforced, instead of appearing to enforce them.

---

## 1. Problem

Verified at v3.6.1, 2026-12-10.

1. `budget.record(state, tokens)` has no caller outside tests. `grep` over
   `ROME/rome-core/orchestrator/*.js *.cjs` finds the budget only in
   `rome-start.cjs` and `rome-increment.cjs`, which set `ceiling` from
   `--budget N`.
2. `orchestrator.md` step 2a tells Roma to call `budget.policy(state)`. No CLI
   exposes it; Roma would have to improvise a `node -e` call. With `tokens`
   always 0, `policy` returns PROCEED for every ceiling.
3. Even if Roma called `record`, the number would be self-reported. The live
   session has no documented whole-run token total for a sub-agent: the
   PostToolUse payload for the Agent tool reports `totalTokens` for the
   sub-agent's final API request only (Claude Code hooks reference). The
   parent session in this maintainer's environment does receive a
   `subagent_tokens` figure with each sub-agent result, but it is not
   documented and so cannot be relied on.
4. The Agent SDK does measure: `ResultMessage` carries `total_cost_usd` and
   `modelUsage` (whole tree, sub-agents included), and accepts
   `maxBudgetUsd` as a hard cap (Agent SDK docs, "Handle the result"; "Cap
   subagent depth, concurrency, and spend").
5. `state.js#save` writes `state.json` in place with no lock. A hook writing
   spend while Roma writes state could lose one of the writes.

Result: `budget.js` claims EP-4 ("no silent overrun"; the ontology states EP-4 as
"no silent recovery", AX-16) and does not meet it: an exhausted budget is never
seen.

---

## 2. Decisions required (sponsor)

### 2.1 Where the measurement comes from

| Option | Mechanism | Limits |
|--------|-----------|--------|
| **A: hook (live session, Path A)** | A `SubagentStop` hook sums the `usage` entries in the finished sub-agent's transcript and calls `guard-cli spend --from-hook`. Requires a spike first (§3.1): the transcript location and `usage` fields are not documented. | Counts sub-agents only, not Roma's own session. Depends on undocumented transcript format; a Claude Code change can break it silently — mitigated by a check that fails loudly when a finished sub-agent yields zero usage. |
| **B: runner (PROP-067 option B)** | The runner records `modelUsage` / `total_cost_usd` after each query, and passes the remaining budget as `maxBudgetUsd`. | Exists only if PROP-067 adopts the runner. Measures everything, Roma included. |
| C: declare inactive | Keep the code; `guard-cli budget` returns `INACTIVE — spend is not measured`; `--budget` prints a warning; Roma's step 2a removed. | Honest, no protection. |

**Recommended:** follow PROP-067. If PROP-067 chooses hooks, take A, with C
as the fallback if the spike fails. If PROP-067 chooses the runner, take B.
Ship C immediately in either case, so the false claim ends now.

### 2.2 Unit

| Option | Effect |
|--------|--------|
| **Tokens (recommended for A)** | Matches the hook's measurement; ceiling stays `--budget <tokens>`. Input, output and cache tokens are recorded separately; the ceiling applies to input + output. |
| US dollars (natural for B) | Matches `total_cost_usd` and `maxBudgetUsd`; sponsor-readable. `--budget-usd <n>`. |

---

## 3. Fix

### 3.1 Spike (option A only; before any code)

A throwaway sub-agent run with a `SubagentStop` hook that logs its input JSON.
Establish: (1) whether the payload carries `agent_id`, `agent_type` and a
transcript path for the sub-agent; (2) whether that transcript's assistant
entries carry `usage`; (3) whether the sum agrees with the
`subagent_tokens` figure the parent receives. Record the result in this
proposal's revision log. If (1) or (2) fails, option A is abandoned and C
stands until PROP-067's runner exists.

### 3.2 Immediately (option C, ships first)

- `budget.js`: `policy` returns `{action: 'INACTIVE', reason: 'spend is not measured'}`
  when `budget.measured !== true`.
- `guard-cli budget <state.json>` prints the policy and exits 0 (PROCEED,
  INACTIVE), 1 (ESCALATE) or 3 (DEGRADE).
- `rome-start` / `rome-increment --budget`: print "Spend limits are recorded
  but not enforced in this release."
- `orchestrator.md` step 2a: call `guard-cli budget`; INACTIVE means carry on
  and tell the sponsor once, at project start, that the limit is not enforced.

### 3.3 Measured (A or B)

- `budget.record(state, {input, output, cacheRead, cacheWrite, usd?, source, agent?}, ts)`:
  `source` must be `hook` or `runner`; any other value throws. Sets
  `budget.measured = true`. Appends a `SPEND` audit event.
- `guard-cli spend <state.json> --from-hook` (A) reads the hook payload on
  stdin, sums the transcript, records it. Fails loudly (exit 1, stderr) when
  the transcript has no `usage` entries.
- Runner (B) calls `budget.record` directly with `source: 'runner'`.
- `state.js#save`: write to a temporary file and rename; take an exclusive
  lock file (`state.json.lock`) around load-modify-save in every CLI. Needed by
  PROP-067 as well.

### 3.4 Axiom (ontology 1.13 → 1.14)

**AX-44** — Spend is recorded only from a harness measurement (`source:
hook|runner`); the orchestrator cannot add spend. A budget with no measured
spend reports INACTIVE, never PROCEED. ENFORCED (`budget.js#record`,
`budget.js#policy`), tagged tests.

### 3.5 Lexicon

New row **Measured Spend**: token or dollar usage recorded by a hook or the
runner from the harness's own accounting; the only input to the budget
policy.

### 3.6 Version and migration

MINOR. `budget` gains `measured` and a spend breakdown. Migration step:
existing budgets get `measured: false`; no gaps.

---

## 4. Ontology, lexicon and axiom alignment

| Item | Effect |
|------|--------|
| EP-4 (no silent recovery; `budget.js` reads it as no silent overrun) | Met for measured budgets; openly not met (INACTIVE) otherwise. |
| AX-44 | New (§3.4). |
| AX-40, AX-42 | Same principle: a recorded fact comes from a measurement or a recomputation, never from an agent's declaration. |
| Lexicon | Measured Spend added. |

## 5. Verification

1. `guard-cli budget` on a project with `--budget` and no measurement prints INACTIVE.
2. `budget.record` with `source: 'roma'` throws (tagged AX-44 test).
3. Option A: one real sub-agent run moves `budget.tokens` by the transcript sum; a ceiling below that sum yields ESCALATE.
4. Option B: one runner query moves the budget by `modelUsage`; `maxBudgetUsd` stops a run over the cap.
5. Two concurrent `guard-cli` writes to one `state.json` lose neither write (lock test).

## 6. Acceptance criteria

- AC1: Option C behaviour shipped; no PROCEED from an unmeasured budget.
- AC2: AX-44 with tagged tests; fidelity 6b passes.
- AC3: Measured path (A or B per §2.1) recording real spend.
- AC4: Atomic, locked `state.json` writes.
- AC5: Migration step, CHANGELOG, registry rows.

---

## Revision Log

| Rev | Date (ISO 8601) | Summary |
|-----|------------------|---------|
| v1.0 | 2026-12-10T00:00:00Z | Draft from ROME-DISC-005 finding 7. Budget never records spend; three options (hook, runner, declare inactive); inactive status ships first; AX-44 proposed; spike required before the hook option. |
| v1.1 | 2026-12-10T00:00:00Z | Recheck: EP-4 is "no silent recovery" in the ontology; `budget.js` reads it as "no silent overrun" — both stated. Alignment row cites AX-40 and AX-42. |
| v1.2 | 2026-12-10T00:00:00Z | §3.2 implemented (v3.6.3). `budget.policy` returns INACTIVE for a ceiling without measured spend (no ceiling still returns PROCEED); `guard-cli budget` (exit 0/1/3); `--budget` notes; Roma step 2a. Deviation: no-ceiling case kept as PROCEED (nothing to enforce). §3.1 spike and §3.3 measured path wait for the PROP-067 decision; AX-44 not yet added. |
| v1.3 | 2026-12-11T00:00:00Z | Implemented (v4.0.0) with PROP-067 option A: §2.1 A (hook), §2.2 tokens. §3.1 spike done under PROP-067 §3.1.1 (payload carries `agent_transcript_path`; `usage` per message, counted once per id). §3.3: `budget.record` takes `{input, output, cacheRead, cacheWrite, source}`, source hook\|runner only (AX-44, ENFORCED, tagged tests); SubagentStop hook records the transcript sum, audits `SPEND_UNMEASURED` and warns when there is none; atomic save and `state.json.lock`. Deviation: the ceiling counts all four token kinds, not input + output (spike: input + output was under a tenth of tokens processed). Not measured: the orchestrator's own session. Verified live: a real sub-agent run moved `budget.tokens` by its transcript sum. |
