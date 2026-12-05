# ROME-PROP-062: Skill catalogue reconciliation — every role's documented skills match its skills folder; Parse Server retired; change-request skills retired

| Field | Value |
|-------|-------|
| **UID** | ROME-PROP-062 |
| **Title** | Skill catalogue reconciliation across all producer and gate roles; Parse Server stack retired; CR-protocol skills retired; fidelity check 8d guards recurrence |
| **Status** | Implemented (v3.5.4) |
| **Author** | Archie |
| **Created** | 2026-10-28T00:00:00Z |
| **Origin** | Archie skill audit 2026-10-28 (all eleven role folders); sponsor decisions same day |
| **Targets** | `agents/*/ROBOT.md`, `agents/*/modes/*.md`, `agents/reena/skills/parse-server-*/` (delete ×7), `agents/roma/skills/{analyze-change-impact,create-change-request,rollback-change}/` (delete), `agents/sarah/skills/{approve-change-request,verify-change-implementation,validate-aordl-structure}/` (delete), `agents/sarah/skills/quality-gate-p{1,4,5}/` (new), `agents/talib/skills/validate-aordl/` (delete), `agents/lucien/skills/generate-technical-specs/` (delete), `agents/lucien/skills/create-scaffolding-manifest/` (widen), `agents/reena/.claude-plugin/plugin.json`, `agents/charlie/.claude-plugin/plugin.json`, `Experts/expert_parse_server/` (delete, empty), `Experts/expert_flutter/03_INTEGRATIONS/parse_flutter_integration_patterns.md` (delete) + `00_MASTER_INDEX.md`, `rome-core/orchestrator/experts.js` (comment), `rome-core/orchestrator/tests/impact-experts.test.cjs`, `rome-core/scripts/check-framework-fidelity.sh` (check 8d), `rome-core/docs/standards/agent-roles-standard.md`, `rome-core/VERSION`, `rome-core/migrations/3.5.3-3.5.4/step.md`, `CHANGELOG.md` |
| **Builds On** | ROME-PROP-060 §2.2 (modes are rewritten to the skills that exist), ROME-PROP-054 (change queue replaces CR files), ROME-STD-AGENT-ROLES §3b (knowledge in expert packs, never duplicated as skills), ROME-PROP-061 (must land first: both touch `pma/modes/P3-design.md`, `clara/modes/P3-design.md`, `roma/modes/orchestrator.md`) |
| **Supersedes** | Nothing |

---

## In Plain Terms

Each agent has a folder of skills it can actually use, and a set of
documents that tell it which skills to use. The two do not match. Across
nine agents the documents name about a hundred skills that do not exist,
and twenty-three skills that do exist are never mentioned by their owner.
Some skills are the wrong kind of thing: seven are reference material about
a server product we no longer use, five operate a change-tracking method
the framework replaced in July, and two duplicate an automatic check. This
proposal deletes what is wrong, writes the three gate checklists that are
missing, rewrites every agent's documents to name only the skills in its
folder, and adds an automatic check so the two can never drift apart again.

---

## 1. Problem

Audit of `agents/<role>/skills/` against skill names cited in
`agents/<role>/ROBOT.md` and `modes/*.md`, v3.5.2, 2026-10-28. Artefact
folder names that match the skill pattern (`design-assets`,
`design-decisions`, `design-system`, `list-skills`) excluded.

| Role | On disk | Cited and present | On disk, never cited | Cited, missing |
|------|---------|-------------------|----------------------|----------------|
| Talib | 6 | 6 | 0 | 6 (P2 mode) |
| PMA | 12 | 1 | 11 | 12 |
| Clara | 0 | 0 | 0 | 14 |
| Lucien | 8 | 3 | 5 | 10 |
| Ashok | 4 | 4 | 0 | 12 |
| Reena | 9 | 2 | 7 | 18 |
| Charlie | 2 | 2 | 0 | 24 |
| Sarah | 8 | 8 | 0 | 9 (ROBOT.md; mode clean per PROP-060) |
| Roma | 3 | 3 | 0 | 0 |
| Surveyor | 0 | 0 | 0 | 1 (`characterize-input`) |
| Bootstrap | 0 | 0 | 0 | 0 |

Root cause: mode documents were authored against planned plugin catalogues
(`rome-p3-design@1.0.0`, `rome-p5-generation`, `rome-p4-config@1.0.0`) that
were never built. PROP-060 §2.2 fixed Sarah's mode and Talib's P1 mode;
the rest carry the same defect. `subagent.js#loadRoleSpec` passes the
directory listing as the instance's skill set, so every cited-but-missing
name is an instruction the instance cannot follow.

Fit defects, independent of the counts:

| Id | Defect | Standard breached |
|----|--------|-------------------|
| F1 | `reena/skills/parse-server-*` ×7 are stack knowledge, and the stack is retired by sponsor decision. `Experts/expert_parse_server/` is an empty directory; `impact-experts.test.cjs` has carried a known failure on it since v3.3.x (CHANGELOG). | STD-AGENT-ROLES §3b |
| F2 | `roma/skills/{create-change-request, rollback-change, analyze-change-impact}` and `sarah/skills/{approve-change-request, verify-change-implementation}` operate `CR-###.yaml` + activity-log. No core module references CR files. PROP-054 replaced the mechanism (change queue, `rome-change.cjs`, AX-31/32). `lucien/ROBOT.md` cites `analyze-change-impact`. | PROP-054 A.1 |
| F3 | AORDL validation exists three times: `lib/aordl-parser/validate-aordl.js` (the `aordl` fact, AX-08), `talib/skills/validate-aordl`, `sarah/skills/validate-aordl-structure`. | PROP-058 principle: one source per fact |
| F4 | Sarah has `quality-gate-p2`, `quality-gate-p3`; GATE-P1 and GATE-P5 (the gates with the most required facts) have none; GATE-P4 is "direct read". | consistency |
| F5 | PMA's 12 skills and PMA's mode use disjoint vocabularies (overlap: `design-data-dictionary` only). Mode also cites four `validate-*` self-checks, which is producer-validates-own-work (EP-5). | EP-5 |
| F6 | `lucien/skills/generate-technical-specs` documents stack and "implementation guidelines for P5", overlapping ROME-STD-TECHSPEC / TDRs (P3). | phase boundary |
| F7 | `clara/modes/P3-design.md` cites 14 skills; `agents/clara/skills/` does not exist. `charlie/modes/P3.5-prototype.md` cites none (correct). | PROP-060 §2.2 |

## 2. Sponsor decisions applied (2026-10-28)

1. **F1:** Parse Server is no longer a technology ROME targets. Remove entirely.
2. **F3:** the two skill copies are deleted. The validator itself becomes a dual-implementation tandem check under **ROME-PROP-063** (separate proposal; this one only removes the skills).
3. **F4:** Archie's recommendation adopted (§3.4).
4. **F5, F6, F7:** Archie's recommendation adopted (§3.5–3.7).

## 3. Fix

### 3.1 Parse Server retirement (F1)

- Delete `agents/reena/skills/parse-server-{architecture,cloud-functions,deployment,integrations,queries,schemas,security}/`.
- Delete `Experts/expert_parse_server/` (empty).
- Delete `Experts/expert_flutter/03_INTEGRATIONS/parse_flutter_integration_patterns.md`; remove its four index lines from `00_MASTER_INDEX.md`.
- `agents/reena/.claude-plugin/plugin.json`: remove the Parse capability lines and the seven skill names. `agents/charlie/.claude-plugin/plugin.json`: remove "Parse Server integration".
- `agents/talib/modes/P1-aordl.md` line 107: example `parse-server, express` → `express, fastify`.
- `rome-core/orchestrator/experts.js` header comment: drop "Parse Server".
- `rome-core/orchestrator/tests/impact-experts.test.cjs` lines 139–142: replace the two Parse assertions with a stack-mismatch assertion against `expert_flutter` (pack not selected for `stack: 'express'`). This closes the carried failure.
- Historical mentions in `CHANGELOG.md`, implemented proposals and `ROME_framework_maintenance/archive/` are left as history.

### 3.2 Change-request skills retired (F2)

- Delete the five skills. Roma's re-entry procedure (`orchestrator.md` §Re-entry) and `rome-change.cjs` are the mechanism; Sarah's role in a change-scoped run is the ordinary gate (AX-32), no special skill.
- `lucien/ROBOT.md`: remove the `analyze-change-impact` citation.
- `roma/skills/` is then empty; the directory is removed. `loadRoleSpec` tolerates a missing `skills/`.

### 3.3 Duplicate validator skills removed (F3)

- Delete `talib/skills/validate-aordl/` and `sarah/skills/validate-aordl-structure/`.
- `talib/modes/P1-aordl.md`: the self-check step says "run `rome-core/lib/aordl-parser/validate-aordl.js --mode STRICT` on every REQ file before returning; fix every finding" (PROP-063 later substitutes the tandem runner).
- `sarah/modes/QA-validator.md` and `sarah/ROBOT.md`: GATE-P1 reads the recorded `aordl` fact; Sarah does not re-validate structure.

### 3.4 Gate skills completed (F4) — recommendation adopted

One thin skill per mandatory gated phase, same shape as the existing
`quality-gate-p2`/`p3`:

- **A. Required facts** — list the phase's `requires` keys (from
  `lifecycle.js`); confirm each is recorded AND passing in
  `state.verification[phase]`; never re-run them; any missing or failing
  fact → BLOCK with the guard's wording.
- **B. Judgement checklist** — the non-mechanical exit criteria for the phase
  (P1: requirement clarity and sponsor-confirmed flows; P4: environment
  parity declaration, secrets externalised by design not just by scan;
  P5: generated structure matches the P3 topology, test adequacy is
  meaningful not nominal).
- **C. Verdict** — APPROVE/BLOCK recorded through the guard, bound to the
  dispatch id.

New: `quality-gate-p1`, `quality-gate-p4`, `quality-gate-p5`. GATE-P0.5
and GATE-P3.5 (optional phases) stay as mode prose: P3.5's UX checklist
already lives in `charlie/modes/P3.5-prototype.md`. Sarah's final set:
`validate-data-dictionary`, `validate-requirements-coverage`,
`verify-traceability`, `quality-gate-p1`…`p5` (8). `sarah/ROBOT.md` skill
list rewritten to exactly these; the "direct read" paragraph for P4 removed
from the mode.

### 3.5 PMA mode rewritten to its skills (F5) — recommendation adopted

The twelve existing skills are the anchor (they are real and already
describe P3's layered design). `pma/modes/P3-design.md` steps 5–11 are
rewritten so each invokes one or more of them. Mapping of the phantom names:

| Phantom | Becomes |
|---------|---------|
| `create-entity-model`, `generate-er-diagram` | `design-data-dictionary` + `generate-architecture-diagram` |
| `design-api-contracts` | `design-api-controllers` + `design-dto-models` |
| `design-system-architecture` | `design-component-structure` + `generate-architecture-diagram` |
| `design-test-architecture` | `design-testing-structure` |
| `design-use-cases`, `generate-work-breakdown` | prose steps (no skill; the deliverable templates in the mode suffice) |
| `validate-data-dictionary`, `validate-nfr-coverage`, `validate-technology-stack`, `verify-requirements-coverage`, `check-design-consistency` | removed. Validation is GATE-P3 (Sarah); PMA does a stated self-review step without a skill name (EP-5) |

### 3.6 Lucien (F6) — recommendation adopted

- Delete `generate-technical-specs`. Its workspace-level content (stack,
  directory structure, build commands, environment variables) is folded into
  `create-scaffolding-manifest`, which already documents every created
  artefact for GATE-P4. "Implementation guidelines for P5" are dropped:
  P5 reads P3 design, TDRs and expert packs, not a P4 guideline document.
- `lucien/modes/P4-config.md` rewritten to the seven remaining skills.
  Mapping: `configure-environments`, `create-env-templates`,
  `create-config-files`, `create-db-connection-template` →
  `configure-environment`; `configure-build-stages` →
  `configure-build-system`; `validate-env-config`, `validate-pipeline-syntax`,
  `validate-db-structure` → `validate-workspace-structure`;
  `document-environment-setup`, `document-pipeline` →
  `create-scaffolding-manifest`.

### 3.7 Remaining roles (F7 and the counts) — recommendation adopted

- **Clara:** "Phase-Specific Skills" section replaced by a "Deliverables and
  procedure" section listing the four assets and the AORDL-to-UI translation
  table already in `ROBOT.md`. No skills folder is created; Clara runs as a
  prose procedure until a skills proposal exists (PROP-061 §3.7).
- **Charlie P5 mode:** 24 phantom names → the two real skills
  (`generate-ui-screens`, `generate-ui-components`) plus prose for
  navigation, state, forms, API integration and tests. Stack knowledge comes
  from `Experts/expert_flutter` via `experts.js`. `charlie/ROBOT.md` list
  trimmed to two.
- **Ashok P5 mode:** 12 phantom → four real skills plus prose for tests,
  connection setup, migration ordering. `ashok/ROBOT.md` list trimmed to four.
- **Reena P5 mode:** 18 phantom → `generate-api-endpoints`,
  `generate-authentication-middleware` plus prose. `reena/ROBOT.md` list
  trimmed to two; "from the rome-p5-generation plugin" wording removed
  everywhere it appears (ashok, reena).
- **Talib P2 mode:** 6 phantom → `analyze-requirement`,
  `batch-analyze-requirements`, `generate-user-stories`,
  `transform-aordl-to-bdd` plus prose for the requirements matrix and
  ambiguity check (the matrix is produced by `guard-cli verify`, PROP-058).
- **Surveyor ROBOT.md:** `characterize-input` is described as the mode's
  procedure, not cited as a skill.
- Every "Discovery Skills / `/list-skills`" block removed (no such skill;
  `loadRoleSpec` supplies the list).

### 3.8 Fidelity check 8d (recurrence guard)

`check-framework-fidelity.sh` gains **8d**: for every `agents/<role>/`, every
token matching `` `/[a-z][a-z0-9-]+` `` or a `- <verb>-<noun>` list item under a
heading containing "Skill" in `ROBOT.md` or `modes/*.md` must name a
directory under `agents/<role>/skills/`. Allowlist: artefact folder names
(`design-assets`, `design-decisions`, `design-system`). Fails on first miss,
naming file, line and token.

### 3.9 Standard touch

`agent-roles-standard.md` §3b gains one line: "A mode document cites only
skills present under the role's `skills/`; fidelity 8d enforces." Revision row.

## 4. Convention level

PATCH 3.5.3 → 3.5.4 (after PROP-061). No artifact or state semantics
change. `migrations/3.5.3-3.5.4/step.md`: no-op boundary (AX-35).

## 5. Ontology, lexicon, axiom alignment

No entity, relation or axiom changes. ENT-03 Role and the Skill/Expert-pack
distinction (STD-AGENT-ROLES §3b) are applied, not altered. Lexicon: no new
term.

## 6. Verification

1. `find agents -path '*/skills/*' -name SKILL.md | wc -l` = 52 − 7 − 5 − 2 − 1 + 3 = **40**.
2. `grep -rli "parse.server\|parse-server" agents Experts rome-core` returns nothing outside `CHANGELOG.md`.
3. `node rome-core/orchestrator/tests/impact-experts.test.cjs` passes with zero carried failures.
4. Fidelity check all-pass including new 8d.
5. For each role, the audit script in §1 reports "cited, missing" = 0 and "on disk, never cited" = 0.

## 7. Acceptance criteria

- AC1: §6.1 count holds; the deleted directories are absent.
- AC2: No live framework file names Parse Server.
- AC3: Sarah has exactly eight skills, `quality-gate-p1`…`p5` among them, each with sections A/B/C.
- AC4: PMA's mode invokes each of its twelve skills at least once and no `validate-*` skill.
- AC5: `create-scaffolding-manifest` SKILL.md carries the stack/build/env content; `generate-technical-specs` is gone.
- AC6: Fidelity 8d exists, is wired into the full run, and passes.
- AC7: Framework 3.5.4; migration step registered; UID registry rows and revision log entry.

---

## Revision Log

| Rev | Date (ISO 8601) | Summary |
|-----|------------------|---------|
| v1.0 | 2026-10-28T00:00:00Z | Draft. Full skill audit (table §1), seven fit defects, sponsor decisions F1–F7, per-role rewrite plan, fidelity 8d. AORDL tandem validator split out to PROP-063. |
| v1.1 | 2026-12-05T00:00:00Z | Implemented (v3.5.4). Role-document rewrites split across parallel workers (PMA, Lucien, Clara, Charlie, Ashok+Reena, Flutter pack); audits clean (no phantom citations, no uncited skills; 40 SKILL.md). Deviations: lexicon "Technical Specs Artifact" marked retired (§5 said none); 8d logic in `scripts/check-skill-citations.cjs`; Flutter pack cleaned beyond §3.1 to meet AC2 (Firebase rule now conditional on P3 design/TDRs); PROP-061 residue in Clara/PMA ROBOT.md fixed; PMA ER diagram drawn from `design-data-dictionary` output because `generate-architecture-diagram` has no ER type. Left open: "notify"/"log activity via MCP" lines in ashok, reena, lucien, bootstrap, talib, pma ROBOT/mode docs (pre-cutover, agent-roles-standard §5); mode headers still name never-built plugins. |
