# ROME-PROP-064: Maintainer material leaves the shipped tree — governance documents, fidelity tooling and past migration steps move to `ROME_framework_maintenance/`

| Field | Value |
|-------|-------|
| **UID** | ROME-PROP-064 |
| **Title** | Governance documents, the fidelity script and all but the current migration step move out of `ROME/`; the upgrade ladder reads past steps from release tags; AX-35 restated |
| **Status** | Implemented (v3.6.1) |
| **Author** | Archie |
| **Created** | 2026-12-05T00:00:00Z |
| **Origin** | Owner principle 2026-09-23 ("migration steps belong in maintenance; a release carries only its own boundary"), deferred then; sponsor question 2026-12-05 ("is `ROME/rome-core/docs/framework-maintenance/` in the correct place?") |
| **Targets** | `ROME/rome-core/docs/framework-maintenance/` (all 10 files; folder removed), `ROME/rome-core/docs/foundation/core-principles.md` (new location), `ROME_framework_maintenance/governance/` (new), `ROME/rome-core/scripts/check-framework-fidelity.sh` → `ROME_framework_maintenance/scripts/`, `ROME/rome-core/scripts/compare-proof-runs.cjs` → `ROME_framework_maintenance/scripts/`, `ROME/rome-core/migrations/` (keeps one step), `ROME_framework_maintenance/migration/steps/` (new archive), `ROME/rome-core/orchestrator/rome-upgrade.cjs` (`allSteps`, `composeLadder`), `ROME/rome-core/orchestrator/tests/changes-upgrade.test.cjs`, `ROME/agents/pma/modes/P3-design.md` (Step 19), `ROME/rome-core/docs/foundation/ontology.md` (AX-35), `ROME/rome-core/docs/foundation/lexicon.md` (Migration Step), `ROME_architect/.claude/settings.json` (SessionStart hook path), `../rome-migrator/commands/rome-upgrade.md`, `README.md`, `testapps/taskflow/_test-framework/TEST-PLAN.md`, `ROME/rome-core/VERSION`, `CHANGELOG.md` |
| **Builds On** | ROME-PROP-055 (Convention Level, migration ladder, AX-34/35), ROME-PROP-026 (fidelity script), ROME-PROP-027 (versioning), ROME-GOV-005 (document architecture: `framework-maintenance/` is "Tier 1 — Archie only") |
| **Lands after** | ROME-PROP-061, -062, -063. PROP-062 adds fidelity check 8d and PROP-063 adds check 9 to the script this proposal moves; landing after them avoids rewriting their Targets. |
| **Supersedes** | Nothing |

---

## In Plain Terms

The framework has two halves. One half is what people use to build an app.
The other half is what the framework's maintainer uses to write and check the
framework itself. Today some of the maintainer's half sits inside the half
that users get. Every new project copies all of it: ten rule books about how
to write framework documents, a checking script only the maintainer runs, and
every upgrade recipe since version 3.0.0. None of it is used to build an app.

This proposal moves that material to the maintainer's area. Two things need
care. First, one of the ten documents holds principles that the building
agents are told to follow, so it moves next to the framework's other
foundation documents instead. Second, a project that is several versions
behind still needs every old upgrade recipe to catch up. Those recipes will
be read from the framework's saved release history instead of from copies in
every download. Nothing changes for a project that is up to date.

---

## 1. Problem

Verified at v3.5.2, 2026-12-05.

### 1.1 The shipped tree carries maintainer material into every project

`ROME/` is the shipped tree. `rome-start.cjs#vendorFramework` copies all of
`ROME/` (minus `node_modules`, `.git`) into every project's `.rome/`.
`bootstrap.sh` already treats `ROME_framework_maintenance/` as dev-only and
prunes it on a fresh clone. The following sit in `ROME/` but are maintainer
material.

| Item | Size | Runtime consumer | Maintainer consumer |
|------|------|------------------|---------------------|
| `docs/framework-maintenance/` (10 files) | 2,767 lines | See §1.2 | Archie; ROME-GOV-005 labels the folder "Tier 1 — Archie only" |
| `scripts/check-framework-fidelity.sh` | — | None. No orchestrator module, test runner (`tests/run.cjs`) or role doc calls it. | Archie's SessionStart hook; `testapps/taskflow/_test-framework/TEST-PLAN.md` |
| `scripts/compare-proof-runs.cjs` | — | None | PROP-059 AC8 proof runs |
| `migrations/` (10 steps, 3.0.0→3.5.2) | — | None. Only `rome-upgrade.cjs` reads it. | Fidelity check 7b |

### 1.2 Who depends on each governance document

| File | UID | Referenced from outside the folder | Disposition |
|------|-----|------------------------------------|-------------|
| `core-principles.md` | ROME-PRIN-001 | By UID: `roma/skills/create-change-request/SKILL.md` (§12), `operational/baseline-coordination.md`, `operational/git-conventions.md`, `operational/activity-log-format.md` | Runtime material. Moves to `docs/foundation/`. |
| `document-standards.md` | ROME-GOV-001 | By UID: `pma/modes/P3-design.md` Step 19 ("plain language (ROME-GOV-001 accessibility convention)") | Maintainer material. PMA's citation is to a rule about proposals, not sponsor briefs; the correct source is ROME-AX-33 / ROME-GOV-006. Citation repointed (§3.4). |
| `uid-registry.md` | ROME-GOV-002 | By path: `check-framework-fidelity.sh` line 26; `README.md` line 81. By UID: `operational/mcp-server-dependencies.md` | Maintainer material. |
| `amendment-procedures.md` | ROME-GOV-003 | None | Maintainer material. |
| `terminology-management.md` | ROME-GOV-004 | None | Maintainer material. |
| `document-architecture.md` | ROME-GOV-005 | None | Maintainer material. |
| `framework-fidelity.md` | ROME-GOV-007 | None | Maintainer material. |
| `document-taxonomy.md` | ROME-GOV-010 | None | Maintainer material. |
| `baseline-governance.md` | ROME-GOV-BASELINE-C | None. Its own Scope: "Archie (ROME-DEF-001) only. Project robots do not need this tier." | Maintainer material. |
| `core-principles-policy.md` | ROME-IMPL-001 | None. Its Purpose cites `./life-cycle/operations-guidelines.md` files that no longer exist. | Maintainer material (stale; not corrected here, §3.8). |

### 1.3 The folder name overlaps the maintainer area's name

`ROME/rome-core/docs/framework-maintenance/` and `ROME_framework_maintenance/`
name two different locations with near-identical words. ROME-PRIN-001 §8
(Terminological Integrity) requires distinct, non-overlapping names.

### 1.4 Release tags are inconsistent

`git tag`: `rome-v2.6.0` … `rome-v3.4.0`, then `v3.5.0`. No tag for 3.5.1 or
3.5.2. §2.2 makes tags load-bearing, so this is a precondition.

## 2. Decisions required (sponsor)

### 2.1 Destination of governance documents

**Recommended:** `ROME_framework_maintenance/governance/` for the nine
maintainer files; `ROME/rome-core/docs/foundation/core-principles.md` for
ROME-PRIN-001. UIDs unchanged (AX-09: UIDs are stable across relocation).

### 2.2 How a project several releases behind finds past migration steps

After this proposal, `ROME/rome-core/migrations/` holds only the step that
ends at the current version. A project at 3.3.0 upgrading to the current
version needs every step from 3.3.0. `bootstrap.sh` prunes
`ROME_framework_maintenance/` on a fresh clone, so the archive copy is not
available to a user.

| Option | Mechanism | Cost |
|--------|-----------|------|
| **A (recommended)** | `rome-upgrade.cjs` reads each past step from the release tag of its target version: `git show rome-v<to>:ROME/rome-core/migrations/<from>-<to>/step.md`. One command still upgrades across any number of releases. | Needs a git clone with tags; a zip download can upgrade only one boundary and is refused beyond that with a stated reason. Every release must be tagged in one form. |
| B | The user checks out each release tag in turn and runs `rome-upgrade` once per boundary. The `rome-upgrade` command in `rome-migrator` drives the loop. | No code change to the ladder. Many steps for the user; the vendored `.rome/` is replaced once per boundary. |
| C | Move only the governance documents and scripts; keep all steps shipped. | Leaves the 2026-09-23 principle unimplemented. |

### 2.3 Tag repair

Under option A, create `rome-v3.5.0` (same commit as `v3.5.0`, 93050d01),
`rome-v3.5.1` (ae1447d6), and `rome-v3.5.2`. The 3.5.2 commit needs the
sponsor's choice: 04f75258 (release commit) or 873a7e65 (last 3.5.2 fix,
current HEAD of `main` lineage). `v3.5.0` is kept; tags are never moved or
deleted. Pushing tags to the remote is a separate sponsor approval.

## 3. Fix (assumes §2.1 recommended, §2.2 option A)

### 3.1 Governance documents

- `git mv` the nine maintainer files to `ROME_framework_maintenance/governance/`.
- `git mv core-principles.md` to `ROME/rome-core/docs/foundation/`.
- Remove `ROME/rome-core/docs/framework-maintenance/`.
- `uid-registry.md`: update the path column for all ten rows and for its own
  row; revision row.
- `document-architecture.md` (ROME-GOV-005): folder tree (line 74), tier table
  (line 55), naming example (line 171) and the reference table (lines 241–243)
  rewritten to the new locations; revision row.
- `framework-fidelity.md` (ROME-GOV-007): script location and run command
  updated; revision row.
- `README.md` line 81: registry path updated.

### 3.2 Scripts

- `git mv` `check-framework-fidelity.sh` and `compare-proof-runs.cjs` to
  `ROME_framework_maintenance/scripts/`.
- Fidelity script: `ROME_ROOT` resolves two levels up, not three;
  `UID_REGISTRY` points to the governance folder; checks 1 and 2 scan both
  `ROME/rome-core/docs/` and `ROME_framework_maintenance/governance/`.
- `ROME_architect/.claude/settings.json` SessionStart hook path updated.
- `testapps/taskflow/_test-framework/TEST-PLAN.md` line 205 updated.
- `ROME/rome-core/scripts/` keeps `validate-mcp-dependencies.cjs` (not
  examined; §3.8).

### 3.3 Migration steps and the upgrade ladder

- Copy all ten steps to `ROME_framework_maintenance/migration/steps/<from>-<to>/step.md`
  (maintainer reading copy). Remove all but the current boundary's step from
  `ROME/rome-core/migrations/`.
- `rome-upgrade.cjs#allSteps`: steps from `MIGRATIONS_DIR`, plus, for each
  boundary not found there, `git show rome-v<to>:ROME/rome-core/migrations/<from>-<to>/step.md`
  run from `FRAMEWORK_ROOT/..`. Boundary discovery walks release tags
  (`git tag -l 'rome-v*'`, semver-sorted).
- `composeLadder` behaviour unchanged: any boundary not found in either
  source is refused with the existing message plus the reason (no git, no
  tag, or tag lacks the step).
- `tests/changes-upgrade.test.cjs`: add tagged AX-35 violation tests for
  "tag missing → refuse" and "no git and gap > 1 boundary → refuse"; existing
  tests keep passing on a fixture with a local steps directory.
- Fidelity check 7b rewritten: (a) `ROME/rome-core/migrations/` holds exactly
  one step and it ends at `ROME_FRAMEWORK_VERSION`; (b) every earlier
  boundary resolves from a `rome-v*` tag.
- `../rome-migrator/commands/rome-upgrade.md` line 9: step source described
  as "the current tree and release tags".

### 3.4 PMA citation

`pma/modes/P3-design.md` Step 19: "plain language (ROME-GOV-001
accessibility convention)" → "plain language (ROME-AX-33; ROME-GOV-006)".
Version bump and revision row.

### 3.5 AX-35 restated (ontology 1.11 → 1.12)

> AX-35 No unreachable version: a release that changes artifact conventions
> or state semantics ships its migration step in the same release, and a
> convention-neutral release declares a no-op boundary. Every release is
> tagged `rome-vX.Y.Z`. The shipped tree carries only the step ending at its
> own version; earlier steps are read from release tags. The upgrade ladder
> refuses any boundary it cannot find in either source — never guesses.
> Provenance: ENFORCED (`rome-upgrade.cjs#composeLadder` refuses holes;
> fidelity 7b; PROP-055, PROP-064).

### 3.6 Lexicon (1.11 → 1.12)

Migration Step row: location becomes "the shipped tree holds the step ending
at the current version (`rome-core/migrations/<from>-<to>/step.md`); earlier
steps are read from release tags `rome-v<to>`".

### 3.7 Version and changelog

PATCH on the release before it (3.6.0 → 3.6.1 if PROP-061–063 land as
drafted). No artifact convention or state semantics change; the shipped
step declares a no-op boundary. `CHANGELOG.md` entry; registry row for the
step.

### 3.8 Not in scope (found while drafting)

- `talib/modes/P2-analysis.md` line 261 cites `ROME-PRIN-002`, which is not
  in the UID registry. Fidelity check 2 does not scan `agents/`, so it passes.
- Eight migration steps (3.0.0-3.1.0 … 3.4.0-3.5.0) carry UIDs absent from the
  registry; only MIG-3.5.0-3.5.1 and MIG-3.5.1-3.5.2 are registered. Check 1
  does not scan `migrations/`. §3.3's archive copy is the moment to register
  them; recorded here so it is not dropped.
- `core-principles-policy.md` (ROME-IMPL-001) cites `./life-cycle/` files that
  do not exist. Moved as is.
- `validate-mcp-dependencies.cjs`: runtime use not examined.
- `ROME_framework_maintenance/defect-reports/ROME-DEFECT-002` and other
  historical records cite the old paths. Historical records are not rewritten.

## 4. Ontology, lexicon and axiom alignment

| Item | Effect |
|------|--------|
| AX-09 (one stable UID, resolvable in the registry) | Preserved: UIDs unchanged, registry paths updated, checks 1–2 scan both locations. |
| AX-34 (Convention Level) | Unaffected. |
| AX-35 | Restated (§3.5). Guarantee kept: no unreachable version. Source of past steps changes from the shipped tree to release tags. |
| AX-11 (provenance exists, tagged tests) | Check 6 must still resolve `rome-upgrade.cjs#composeLadder`; new tagged tests added (§3.3). |
| Lexicon | Migration Step row updated. No new term. |
| ROME-GOV-005 | Tier 1 "framework-maintenance" now lives outside the shipped tree. |

## 5. Verification

1. `ls ROME/rome-core/docs/` lists `foundation operational standards` only.
2. `grep -rn "framework-maintenance/" ROME/ README.md` returns nothing.
3. `ls ROME/rome-core/migrations/` lists one directory, ending at the framework version.
4. `node ROME/rome-core/orchestrator/tests/run.cjs` passes, including the new AX-35 tests.
5. `bash ROME_framework_maintenance/scripts/check-framework-fidelity.sh` passes all checks, including the rewritten 7b.
6. Upgrade proof: a project at `conventionLevel` 3.3.0 upgrades to the current version in one `rome-upgrade --apply` run from a clone with tags.
7. A fresh-clone `bootstrap.sh` run, followed by `rome-start`, produces a `.rome/` with no `framework-maintenance/` folder, no fidelity script and one migration step.

## 6. Acceptance criteria

- AC1: Nine maintainer documents under `ROME_framework_maintenance/governance/`; `core-principles.md` under `docs/foundation/`; old folder gone.
- AC2: Registry paths correct for every moved document; fidelity checks 1–2 pass over both locations.
- AC3: Fidelity script and proof-run tool under `ROME_framework_maintenance/scripts/`; Archie's hook runs it from there.
- AC4: Shipped tree holds one migration step; archive holds all ten.
- AC5: `rome-upgrade` composes a multi-boundary ladder from tags; refuses with a reason when a tag or git is missing; tagged AX-35 tests pass.
- AC6: Tags `rome-v3.5.0`, `rome-v3.5.1`, `rome-v3.5.2` exist locally.
- AC7: PMA Step 19 cites ROME-AX-33 / ROME-GOV-006.
- AC8: AX-35 and the Migration Step row restated; ontology and lexicon revision rows.
- AC9: Version bumped with a no-op step, CHANGELOG entry, registry rows for PROP-064 (Implemented) and the step.

---

## Revision Log

| Rev | Date (ISO 8601) | Summary |
|-----|------------------|---------|
| v1.0 | 2026-12-05T00:00:00Z | Draft. Maintainer material in the shipped tree verified per file; three sponsor decisions (destination, past-step source, tag repair); recommended option A reads past migration steps from release tags; AX-35 restated. |
| v1.1 | 2026-12-05T00:00:00Z | Implemented (v3.6.1). Sponsor decisions: §2.1 recommended; §2.2 option A; §2.3 `rome-v3.5.2` on 873a7e65; tags local only. Deviations: steps read from the newest tag containing them (four early steps are absent from their own tags — written at v3.3.0); `check-skill-citations.cjs` moved too; GOV-007 had no script path to update; README version line corrected (v3.2.1 → v3.6.1). §3.8 eight early MIG UIDs registered. Verification 1–7 run (see CHANGELOG v3.6.1 and the release report). |
