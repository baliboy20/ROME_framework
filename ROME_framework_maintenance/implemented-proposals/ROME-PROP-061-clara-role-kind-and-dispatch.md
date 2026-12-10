# ROME-PROP-061: Clara is a P3 producer dispatched by Roma — role kind and dispatch path corrected

| Field | Value |
|-------|-------|
| **UID** | ROME-PROP-061 |
| **Title** | Clara's role kind (validator → producer) and dispatch path (PMA-spawned → Roma-dispatched) made consistent across standards, role docs and tests |
| **Status** | Implemented (v3.5.3) |
| **Author** | Archie |
| **Created** | 2026-10-28T00:00:00Z |
| **Origin** | Archie read-through 2026-10-28 while answering "which role produces UX designs and prototypes"; six inconsistencies verified line by line at v3.5.2 |
| **Targets** | `rome-core/docs/standards/agent-roles-standard.md`, `rome-core/docs/standards/gate-decision-standard.md`, `agents/clara/modes/P3-design.md`, `agents/pma/modes/P3-design.md`, `agents/roma/modes/orchestrator.md`, `rome-core/orchestrator/tests/integration.test.cjs`, `rome-core/VERSION`, `rome-core/migrations/3.5.2-3.5.3/step.md`, `CHANGELOG.md` |
| **Builds On** | ROME-PROP-035 (single-session model, EP-5), ROME-PROP-044 (AX-13/AX-14 checked), ROME-AX-26 (design assets required at P3) |
| **Supersedes** | Nothing |

---

## In Plain Terms

The framework's rule book says Clara is a reviewer who advises on designs and
has no authority. But the P3 gate refuses to open on a project with screens
unless Clara has produced the design system and user flows, and Roma's own
operating table already lists her as a producer. One document tells PMA to
start Clara itself, which breaks the rule that only Roma starts agents.
Three documents say she is a reviewer, two say she is a producer, and one
says both. This proposal settles it: Clara is a producer of UX design assets
at P3, started by Roma like every other producer. No code changes; the
lifecycle data and the gate check are already correct. Six documents and one
test are brought into line with them.

---

## 1. Problem

Verified at v3.5.2, 2026-10-28. `lifecycle.js` (`P3.owner = 'pma|clara'`),
`verification.js#checkDesignAssets` ("Clara must produce design-system +
user-flows (ROME-AX-26)"), `agents/clara/ROBOT.md` v1.1.0 ("Roma dispatches
Clara at P3 alongside PMA; her outputs feed the required `designAssets` P3
fact") and `agents/roma/modes/orchestrator.md` §127 table ("Clara (produce:
design system, user flows …)") all treat Clara as a **P3 producer dispatched
by Roma**. The following contradict them.

| Id | File | Text at v3.5.2 | Conflict |
|----|------|----------------|----------|
| D1 | `agent-roles-standard.md` §3 | `Clara \| validator \| P3 \| design-domain validation (advises; no gate authority)` | Role kind wrong. The standard is the single source of truth for the role layer (its own preamble) and it omits the production duty the P3 gate depends on. |
| D2 | `gate-decision-standard.md` §1 line 25 | `GATE-P3 \| Sarah (Clara validates first; advises, no authority)` | Same as D1; also implies a sequencing (Clara validates, then Sarah) that no procedure implements. |
| D3 | `agents/clara/modes/P3-design.md` header | `Phase: P3 (Design) - Support Role`, `Reports To: PMA`, `Activation: Optional - on PMA request via Roma` | Contradicts `clara/ROBOT.md` v1.1.0 ("Standard for any project with a ui capability — Roma dispatches Clara at P3") in the same role folder. The D5 banner below the header states the correct rule; the header was never updated. |
| D4 | `agents/pma/modes/P3-design.md` §"Clara Coordination (Optional)" lines 463–490 | `spawn Clara as a subagent` with a `Task({...})` call built from Clara's ROBOT.md and mode | Violates AX-14 (every Instance is spawned by the Orchestrator). A dispatch made this way bypasses `recordDispatch`, so Clara's return has no dispatch record (`RETURN_UNMATCHED` audit) and AX-14's checker cannot see it. Also pre-cutover: builds a prompt by hand instead of `loadRoleSpec`. |
| D5 | `agents/pma/modes/P3-design.md` line 90 | `[Clara UX loop if assigned]` | "If assigned" is false for ui-app projects (AX-26). |
| D6 | `agents/roma/modes/orchestrator.md` line 161 | `Clara and Sarah are the verification` | Names Clara as a verifier in the delegation rule, contradicting the §127 table in the same file. |
| D7 | `tests/integration.test.cjs` lines 71–72 | Clara's return: `summary: 'validated PASS'`, `artifacts: [{ path: 'validation-report.md', kind: 'validation' }]` | Models Clara as a validator. Not a failing test, but the integration fixture is the executable example of P3 and should show the design-asset return. |

Root cause: PROP-037/D5 (v3.1.0) made Clara's design assets a required P3
fact and rewrote `clara/ROBOT.md`, `lifecycle.js` and Roma's table, but did
not update the two standards or the PMA/Clara mode headers written when Clara
was an optional advisor PMA could call on.

## 2. Decision

**Clara's kind is `producer`.** Her P3 deliverables are the UX design assets
(`design-system.md`, `user-flows.md`, `wireframes/`, `accessibility.md` under
`ARTIFACTS/_design/design-assets/`). Roma dispatches her at P3 for any
increment with a ui capability, in the same dispatch step as PMA. She has no
validation or gate duty.

Alternatives considered and rejected:

1. **Keep Clara as validator; move design assets to PMA.** Rejected: PMA's
   skill set is architecture (data dictionary, API, service layers); UX design
   is a distinct capability, and `clara/ROBOT.md` and Roma's table already
   assign it to her. Moving it would change three correct documents to match
   two wrong ones.
2. **Dual kind `producer + validator` in P3.** Rejected: EP-5 separates
   producer from validator. A role that produces design assets and also
   validates PMA's design in the same phase is the blend AX-12 ("roles do not
   blend") exists to prevent, even though AX-13 (producer ≠ gate authority)
   would not trigger. Design validation at P3 is Sarah's gate, informed by the
   mechanical facts; a second LLM reviewer with no authority adds cost without
   a guarantee (orchestrator.md: "Do not start agents … to double-check a
   producer").

Consequence for the role catalog: the `validator` kind has no remaining
member. It stays in the lexicon and ENT-03 as a permitted kind (nothing
forbids an empty kind); the standard notes it is currently unfilled.

## 3. Fix

No code change. `lifecycle.js`, `verification.js`, `model-tiers.json`,
`axioms.js` are already consistent with the decision.

### 3.1 `agent-roles-standard.md` (1.3 → 1.4) — D1

- §3 row: `Clara | producer | P3 | UX design assets: design system, user
  flows, wireframes, accessibility spec (required `designAssets` P3 fact for
  ui-app increments, ROME-AX-26; omitted when no ui capability) | sonnet`.
- §3 after the table: one line — "The `validator` kind is defined (§1, ENT-03)
  but currently unfilled; P3 design validation is GATE-P3."
- Revision history row.

### 3.2 `gate-decision-standard.md` (1.3 → 1.4) — D2

- §1 row: `P3 → next | GATE-P3 | Sarah`. The parenthetical is removed.
- §3 rule 8 narrative at line 90 unchanged (already states Clara produces the
  assets).
- Revision history row.

### 3.3 `agents/clara/modes/P3-design.md` (1.2.0 → 1.3.0) — D3

- Header: `Phase: P3 (Design) — Producer (UX design assets)`; `Reports To`
  row removed (sub-agents return to Roma; nothing "reports to" PMA);
  `Activation: Roma dispatches at P3 for any increment with a ui capability
  (ROME-AX-26); not dispatched otherwise`.
- The D5 banner is folded into the header text and removed as a banner.
- Inputs section states the PMA artifacts Clara reads (`use-cases.md`,
  `data-dictionary.yaml`, `user-stories.md`) as **inputs available at
  dispatch**, with the ordering rule: Roma dispatches Clara after PMA's
  use-case return is recorded, in the same P3 dispatch step (orchestrator.md
  §127 already lists both under P3).

### 3.4 `agents/pma/modes/P3-design.md` (version bump) — D4, D5

- §"Clara Coordination (Optional)" (lines 463–490) replaced by §"Design
  assets (ui-app increments)": PMA does not dispatch Clara. Roma dispatches
  her after PMA's use cases are returned. PMA's remaining duty is the existing
  three-step integration ("Review Clara's design assets; integrate wireframe
  references into SPEC-###; update use cases with UI-specific flows"), which
  stays, reworded as "when Clara's return is present in `state.json`".
- Line 90: `[Clara UX loop if assigned]` → `[Clara design assets — ui-app
  increments; Roma-dispatched]`.
- Any remaining `Task({...})` block in this file removed (fidelity 8a scope,
  PROP-060 §3.6 residual).

### 3.5 `agents/roma/modes/orchestrator.md` (version bump) — D6

- Line 161: "Clara and Sarah are the verification" → "Sarah's gate and the
  guard's mechanical checks are the verification".
- §127 table P3 row: add the ordering clause "Clara dispatched after PMA's
  use-case return".

### 3.6 `tests/integration.test.cjs` — D7

- Clara's fixture return becomes `summary: 'design assets produced'`,
  `artifacts: [{ path: 'ARTIFACTS/_design/design-assets/design-system.md',
  kind: 'design' }, { path: 'ARTIFACTS/_design/design-assets/user-flows.md',
  kind: 'design' }]`, with a `documents` edge to one requirement. Assertion
  count unchanged.

### 3.7 Not in scope

- The ~17 `/slash-command` skills listed in `clara/modes/P3-design.md`
  ("Phase-Specific Skills") do not exist under `agents/clara/skills/`. This is
  the DEFECT-003 D5 pattern (PROP-060 §2.2 decision: rewrite modes to the
  skills that exist). `agents/clara/skills/` is empty, so the rewrite would
  leave Clara with a prose procedure and no skills. Deferred to its own
  proposal; recorded here so it is not silently dropped.
- Whether P3.5 prototypes (Charlie/Reena) should consume Clara's assets as a
  required input. Today Charlie's P3.5 mode says "anchor to the project's
  design system"; making it a precondition is a separate change.

## 4. Convention level

PATCH: 3.5.2 → 3.5.3. No artifact convention or state semantics change.
`rome-core/migrations/3.5.2-3.5.3/step.md` declares a no-op boundary
(AX-35). `conventionLevel` of existing projects is unaffected.

## 5. Ontology, lexicon and axiom alignment

| Item | Effect |
|------|--------|
| ENT-03 Role kinds | Unchanged. `validator` remains a defined kind, now unfilled. |
| REL-03 Orchestrator spawns Instance | D4 fix removes the one documented violation. |
| AX-12 (one role per instance, no blending) | Satisfied by choosing a single kind for Clara (§2 alternative 2 rejected). |
| AX-13 (producer ≠ gate authority) | Unaffected; Clara never held gate authority. |
| AX-14 (only Roma spawns) | D4 fix. No checker change: `checkOrchestratorSpawns` already flags a non-Roma `spawnedBy`; the defect was a document instructing an out-of-band spawn that never calls `recordDispatch`, which the ontology's §3 scope note already names as outside AX-14's reach. |
| AX-26 (design assets at P3) | Unchanged; now consistently attributed. |
| Lexicon | No new term. "Validator" definition unchanged. |

## 6. Verification

1. `grep -rn "validat" agents/clara/ rome-core/docs/standards/agent-roles-standard.md rome-core/docs/standards/gate-decision-standard.md` returns no line describing Clara's kind as validator.
2. `grep -rn "spawn Clara\|Task({" agents/pma/` returns nothing.
3. `grep -n "Clara and Sarah" agents/roma/modes/orchestrator.md` returns nothing.
4. `node rome-core/orchestrator/tests/integration.test.cjs` passes.
5. `./fidelity-check.sh` passes; check 8a (no pre-cutover instructions in role docs) passes.
6. Fidelity 8c: `model-tiers.json` still resolves `clara` (unchanged).

## 7. Acceptance criteria

- AC1: `agent-roles-standard.md` §3 lists Clara with kind `producer` and names the four design-asset deliverables.
- AC2: `gate-decision-standard.md` §1 GATE-P3 row names Sarah only.
- AC3: `clara/modes/P3-design.md` header agrees with `clara/ROBOT.md` on activation and dispatcher.
- AC4: `pma/modes/P3-design.md` contains no instruction for PMA to start any sub-agent.
- AC5: `roma/modes/orchestrator.md` does not describe Clara as verification.
- AC6: Integration test fixture shows Clara returning design artifacts with a `documents` edge.
- AC7: Framework version 3.5.3 with a registered no-op migration step; fidelity check all-pass.
- AC8: UID registry rows for PROP-061 (Implemented) and MIG-3.5.2-3.5.3; revision log entry.

---

## Revision Log

| Rev | Date (ISO 8601) | Summary |
|-----|------------------|---------|
| v1.0 | 2026-10-28T00:00:00Z | Draft. Seven verified inconsistencies (D1–D7) in Clara's role kind and dispatch path; decision: producer, Roma-dispatched; doc-and-test-only PATCH. |
| v1.1 | 2026-12-05T00:00:00Z | Implemented (v3.5.3). Deviation: AC6's `documents` edge omitted from the fixture — `subagent.js#validateReturn` (PROP-058 §2.6) rejects a design link citing the producer's own artifact. Also corrected in the Clara mode beyond §3.3: Activation Protocol → Dispatch; exit criteria no longer log or notify PMA. §6 step 5's `./fidelity-check.sh` is `ROME/rome-core/scripts/check-framework-fidelity.sh`. |
