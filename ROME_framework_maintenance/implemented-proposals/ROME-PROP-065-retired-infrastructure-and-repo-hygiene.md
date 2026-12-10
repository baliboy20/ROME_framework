# ROME-PROP-065: Retired infrastructure leaves the role documents; repository hygiene and CI

| Field | Value |
|-------|-------|
| **UID** | ROME-PROP-065 |
| **Title** | The activity-log MCP server, the iTerm2 MCP and the never-built phase plugins are removed from role documents, standards and manifests; the Seez path becomes portable; a missing guide is unlinked; editor files are untracked; a CI workflow runs the tests, the AORDL corpus and the fidelity script |
| **Status** | Implemented (v3.6.2) |
| **Author** | Archie |
| **Created** | 2026-12-10T00:00:00Z |
| **Origin** | ROME-DISC-005 (external critique of v3.5.0 and its recheck, verified against v3.6.1 on 2026-12-10): findings 3, 6 and 8 |
| **Targets** | Role docs: `ROME/agents/{bootstrap,surveyor,roma,charlie,reena,lucien,ashok,sarah}/ROBOT.md`, `bootstrap/modes/P0-bootup.md`, `roma/modes/orchestrator.md`, `roma/procedures/p5-capability-coordination.md`, `sarah/modes/QA-validator.md`, every mode and skill header carrying a `**Plugin**` row; manifests: `ROME/agents/*/.claude-plugin/plugin.json`, `ROME/rome-core/.claude-plugin/plugin.json`, `ROME/rome-core/.mcp.json`; `ROME/rome-core/servers/activity-log/`; `ROME/rome-core/scripts/validate-mcp-dependencies.cjs`; standards and operational docs: `agent-roles-standard.md` §2, `operational/mcp-server-dependencies.md` (ROME-GOV-009), `operational/activity-log-format.md` (ROME-GOV-008), `operational/baseline-coordination.md`, `operational/baseline-universal.md`; `lexicon.md` (Logging Trigger); repo root: `.mcp.json`, `.gitignore`, `README.md`, `GETTING-STARTED.md`, `.github/workflows/` (new); `aordl-standard.md` §7 Maintenance; `ROME_architect/.claude/settings.json` (Stop hook); fidelity script (new check 8e); `VERSION`, `CHANGELOG.md` |
| **Builds On** | ROME-PROP-035 (state.json + guard replace log-based coordination), ROME-PROP-054 Part C (consolidated MCP set, fidelity 7a), ROME-PROP-059 (producer-side logging removed, fidelity 8a, model tiers), ROME-PROP-062 (fidelity 8d) |
| **Lands before** | ROME-PROP-066, ROME-PROP-067. Both add hooks and a runner that should not inherit stale MCP declarations. |
| **Supersedes** | Nothing |

---

## In Plain Terms

The framework's agents read their instructions from role documents. Some of
those documents still tell agents to use tools the framework stopped using
months ago: a logging server, a terminal tool that only works on a Mac, and
add-on packages that were planned but never built. An agent given an
instruction it cannot follow either wastes effort or improvises. This
proposal removes those instructions and the leftover files behind them.

It also fixes four things a new user hits: the display tool is set up with a
path that only exists on the author's computer; two guides link to a file
that was deleted in July; editor settings files are stored in the
repository; and nothing runs the framework's 400-plus tests automatically
when a change is pushed. Nothing changes in how a project is built.

---

## 1. Problem

Verified at v3.6.1, 2026-12-10. `grep` over the shipped tree.

### 1.1 The activity-log server is declared everywhere and used nowhere

Since PROP-035 the audit record is `state.json#audit`, appended by `state.js`,
`guard.js`, `subagent.js` and `verification.js`. No orchestrator module, CLI or
test writes to the activity-log server. PROP-059 removed producer-side log
writes (fidelity 8a). The server is still declared or called in:

| Location | Content |
|----------|---------|
| 8 `ROBOT.md` files (bootstrap, surveyor, roma, charlie, reena, lucien, ashok, sarah) | "inherits the consolidated MCP set: `activity-log-file` (audit), `Seez`, `Mermaid`" |
| `agent-roles-standard.md` §2 (line 40) | Same set, as the standard |
| `bootstrap/modes/P0-bootup.md` | Checklist item and a health check calling `mcp__activity-log__get_statistics()` |
| `roma/modes/orchestrator.md` | Step f "mirror audit to activity-log"; line 184 "audit copy only" |
| `roma/ROBOT.md` lines 26, 71 | Mirror instruction; "audit copy" |
| `roma/procedures/p5-capability-coordination.md` | Two `mcp__activity-log__append` calls |
| `operational/baseline-coordination.md` | Three `mcp__activity-log__append` calls |
| `operational/baseline-universal.md` | Seven `mcp__activity-log-file__query` calls (lines 88–256) used to read project state; line 54 "Edit activity-log.txt manually" |
| `operational/mcp-server-dependencies.md` (ROME-GOV-009, v1.0, 2026-01-08) | Makes `activity-log-file` mandatory and non-optional for every phase plugin; requires a health check before any phase |
| `operational/activity-log-format.md` (ROME-GOV-008) | Format of `ARTIFACTS/activity-log.txt` |
| `lexicon.md` | "Logging Trigger: event requiring mandatory activity log update" |
| 7 `plugin.json` files; `rome-core/.mcp.json` | Server declaration; `.mcp.json` uses `${pluginPath}` / `${projectRoot}` |
| `rome-core/servers/activity-log/` | The server (Node, with tests) |
| `rome-core/scripts/validate-mcp-dependencies.cjs` | Enforces the GOV-009 schema. No script, test or document runs it. GOV-009 and this script also name a third server, `rome-terminal`, that nothing else uses. |

Instruction "mirror audit to activity-log" has no defined trigger, payload or
failure rule. An instance either skips it or improvises calls.

### 1.2 iTerm2 and never-built plugins

- `iterm2-terminal` is declared in the `plugin.json` of lucien, pma, reena,
  sarah and talib. It is macOS-only and no role document uses it.
- 16 headers (10 mode documents, 5 Talib skills, reena's `ROBOT.md`) carry a
  `**Plugin**` row, most naming a plugin that was never built (`rome-p1-aordl`, `rome-p2-analysis`, `rome-p3-design`,
  `rome-p4-config`, `rome-p5-generation`, `rome-p0-bootup`, `rome-qa`).
  Sarah's mode says `rome-qa`. Roles are loaded by `subagent.js#loadRoleSpec`
  from `ROME/agents/<role>/`; no loader reads these rows or the `plugin.json`
  files.

### 1.3 Seez path works on one machine only

Root `.mcp.json` starts Seez with `dart run /Users/will/flutterProjects/Apps/Local/mcps/rome/version7/seez_mcp/bin/mcp_server.dart`.
On any other machine the server fails to start, and every sponsor display or
question routed through Seez fails.

### 1.4 Missing guide still linked

`REQUIREMENTS-AUTHORING-GUIDE.md` (ROME-GUIDE-001) was deleted on 2026-07-19
(commit fcc53c79); the registry marks it Withdrawn. Three documents still link
to it: `README.md` line 51, `GETTING-STARTED.md` line 85, `aordl-standard.md`
§7 Maintenance.

### 1.5 Repository hygiene

- 15 editor files are tracked: 3 `.DS_Store`, 12 under `.idea/` and
  `ROME_architect/.idea/`. `.gitignore` lists `.DS_Store` but not `.idea/`.
- `GETTING-STARTED.md` line 36 names "Opus 4.8". Model choice per role is
  `model-tiers.json` (PROP-059); the orchestrator session is tier `opus`.
- No CI. The tests (`orchestrator/tests/run.cjs`, `lib` `npm test`, which
  includes the AORDL conformance corpus for Node and Go) and the fidelity
  script run only when someone runs them by hand.
- Archie's Stop hook runs `terminal-notifier` unconditionally. It fails on any
  machine without it. Maintainer-only; affects only the owner.

### 1.6 Not a defect (checked)

The critique's "vector db" refers to one planning example in
`Experts/analysis_design_stages/project_decompostion.md` line 156 ("spaCy
integration, vector DB, API endpoints"). It describes a sample project, not
ROME. No change.

---

## 2. Decisions required (sponsor)

### 2.1 The activity-log server

| Option | Effect |
|--------|--------|
| **A (recommended): retire** | Delete `servers/activity-log/`, `.mcp.json` entry, GOV-009 and the validator script; mark ROME-GOV-008 Withdrawn and delete it; remove every declaration and call in §1.1. `state.json#audit` is the only audit record (already true). |
| B: keep as an optional export | Keep the server; Roma never calls it during a run; add a `rome-doctor` command that exports `state.json#audit` to `activity-log.txt` on request. GOV-008/009 rewritten to match. |

A removes ~40 references and one Node package. B keeps a feature nobody has
asked for.

### 2.2 Seez

| Option | Effect |
|--------|--------|
| **A (recommended)** | `.mcp.json` reads the path from an environment variable, `${SEEZ_MCP_PATH}`, with GETTING-STARTED step 2 telling the user to set it. Sponsor display and questions stay on Seez. |
| B | Also make Seez optional: sponsor questions fall back to Claude Code's built-in question tool when Seez is not configured. Changes the sponsor channel in `agent-roles-standard.md` §2.1. Larger; better placed in PROP-067. |

---

## 3. Fix (assumes §2.1 A, §2.2 A)

### 3.1 Consolidated MCP set

- `agent-roles-standard.md` §2: set becomes `Seez` (sponsor) and `Mermaid`
  (visualization). Version 1.5 → 1.6.
- The 8 `ROBOT.md` MCP paragraphs: drop `activity-log-file (audit),`.
  Fidelity 7a (requires Seez) is unaffected.
- `roma/ROBOT.md` lines 26 and 71, `orchestrator.md` step f and line 184:
  remove "mirror audit to activity-log"; say `state.json#audit` is the audit.

### 3.2 Calls and checks

- `P0-bootup.md`: remove the checklist item and the health-check block.
- `p5-capability-coordination.md`: replace both `append` calls with the
  `state.json` record they duplicate, or delete them where they record nothing
  `state.json` lacks. Each replacement names the `state.js` function.
- `baseline-coordination.md`: same treatment for its three calls.
- `baseline-universal.md`: the seven `query` calls become reads of `state.json` through `guard-cli check` / `trace` or `state.js#load`; line 54 deleted.
- `lexicon.md`: Logging Trigger row removed (no remaining user).

### 3.3 Files removed

`ROME/rome-core/servers/activity-log/`, `ROME/rome-core/.mcp.json`,
`ROME/rome-core/scripts/validate-mcp-dependencies.cjs`,
`operational/mcp-server-dependencies.md` (ROME-GOV-009 → Withdrawn),
`operational/activity-log-format.md` (ROME-GOV-008 → Withdrawn). Registry rows
kept with Withdrawn status; UIDs not reused. `ROME/rome-core/scripts/` is then
empty and is removed. No other shipped document cites GOV-008 or GOV-009
(checked: only the lexicon's Logging Trigger row and the server's own README).

### 3.4 Manifests and headers

- Every `plugin.json`: remove `activity-log-file` and `iterm2-terminal` from
  `mcps`.
- Every mode, skill and `ROBOT.md` header: delete the `**Plugin**` row. Each edited doc
  gets a revision row.

### 3.5 Root files

- `.mcp.json`: Seez path → `${SEEZ_MCP_PATH}`. GETTING-STARTED step 2 adds the
  variable.
- `README.md` line 51 and `GETTING-STARTED.md` line 85: remove the guide link;
  point to `aordl-standard.md` and `TECHNICAL-SPEC-AUTHORING-GUIDE.md`.
- `aordl-standard.md` §7 Maintenance: remove the ROME-GUIDE-001 sentence.
  Version bump.
- `GETTING-STARTED.md` line 36: "on Opus 4.8" → "on the `opus` model tier
  (see `ROME/rome-core/orchestrator/model-tiers.json`)".
- `.gitignore`: add `.idea/`. `git rm --cached` the 15 files (files stay on
  disk).

### 3.6 CI

New `.github/workflows/rome-ci.yml`, on push and pull request:

1. Set up Node (LTS) and Go (version from `lib/aordl-parser-go/go.mod`).
2. `npm ci` in `ROME/rome-core/lib`.
3. `node ROME/rome-core/orchestrator/tests/run.cjs`.
4. `npm test` in `ROME/rome-core/lib` (unit tests + Node and Go corpus).
5. `bash ROME_framework_maintenance/scripts/check-framework-fidelity.sh`.
   Check 7b(ii) needs tags: checkout uses `fetch-depth: 0`. The `rome-v*`
   tags exist only locally today; until they are pushed, 7b(ii) fails in CI.

The workflow file is created but not pushed; pushing is the sponsor's call.

### 3.7 Fidelity check 8e (new)

Every MCP server named in a role document (`mcp__<server>__` token or a name
in an "MCP set" paragraph) or in a `plugin.json` `mcps` list is in an allow
list held by the script: `Seez`, `Mermaid`, `context7`. Prevents §1.1 from
recurring. At v3.6.1 the role docs and `docs/` carry four server prefixes:
`mcp__Seez__` (28), `mcp__activity-log__` (20), `mcp__activity-log-file__` (7),
`mcp__rome-terminal__` (2); after §3.1–§3.3 only Seez remains.

### 3.8 Archie's Stop hook

`command -v terminal-notifier >/dev/null && terminal-notifier … || true`.

### 3.9 Version

PATCH, v3.6.2. No state schema or artifact change; MIG-3.6.1→3.6.2 declared
no-op. A vendored `.rome/` from an older release keeps its copy of the server;
nothing calls it.

### 3.10 Not in scope

- Native agent files, tool limits, hooks, runner: PROP-067.
- Budget measurement: PROP-066.
- Seez as optional (§2.2 B): PROP-067 or later.
- Experts as skills, a TypeScript pack, walking skeleton, security scanning,
  reference app: later proposals (ROME-DISC-005 §4).

---

## 4. Ontology, lexicon and axiom alignment

| Item | Effect |
|------|--------|
| AX-09 | Withdrawn UIDs stay registered; not reused. |
| AX-33 (sponsor register) | Unaffected; Seez channel unchanged. |
| AX-40 | Strengthened in practice: one audit record (`state.json#audit`), no second copy to drift. |
| Lexicon | Logging Trigger removed. No new term. |
| ROME-STD-AGENT-ROLES §2 | Consolidated MCP set redefined (§3.1). |

---

## 5. Verification

1. `grep -rn "activity-log\|iterm2" ROME/ --include=*.md --include=*.json` returns only revision-history rows.
2. `grep -rn "^| \*\*Plugin\*\*" ROME/agents` returns nothing.
3. `grep -rn "REQUIREMENTS-AUTHORING-GUIDE\|Opus 4\.8" README.md GETTING-STARTED.md ROME/` returns nothing.
4. `git ls-files | grep -E "\.DS_Store|\.idea/"` returns nothing.
5. `node ROME/rome-core/orchestrator/tests/run.cjs` and `npm test` in `lib` pass.
6. Fidelity script passes, including new 8e; a planted `mcp__activity-log__append` line in a role doc fails 8e.
7. The CI workflow runs green locally under `act`, or on a pushed branch if the sponsor approves a push.
8. With `SEEZ_MCP_PATH` set, Seez starts from the root `.mcp.json`.

## 6. Acceptance criteria

- AC1: No role document, standard or manifest names `activity-log-file` or `iterm2-terminal`.
- AC2: Server, `.mcp.json`, validator script, GOV-008 and GOV-009 removed; registry rows Withdrawn.
- AC3: No `**Plugin**` header rows.
- AC4: Seez path portable; documented in GETTING-STARTED.
- AC5: No link to the withdrawn guide; no model version name in GETTING-STARTED.
- AC6: Editor files untracked; `.gitignore` covers them.
- AC7: CI workflow present and runs tests, corpus and fidelity.
- AC8: Fidelity 8e present with a tagged failing case.
- AC9: v3.6.2, no-op migration step, CHANGELOG, registry rows.

---

## Revision Log

| Rev | Date (ISO 8601) | Summary |
|-----|------------------|---------|
| v1.0 | 2026-12-10T00:00:00Z | Draft from ROME-DISC-005 findings 3, 6, 8, verified against v3.6.1. Two sponsor decisions: retire the activity-log server (recommended) or keep it as an export; Seez path by environment variable. |
| v1.1 | 2026-12-10T00:00:00Z | Recheck: `baseline-universal.md` also has seven `mcp__activity-log-file__query` calls (added to §1.1, §3.2); aordl-standard section is §7 Maintenance, not §8; `rome-terminal` server prefix noted; CI 7b(ii) fails until tags are pushed; `scripts/` folder removed when emptied; no other GOV-008/009 citations. |
| v1.2 | 2026-12-10T00:00:00Z | Implemented (v3.6.2). Options taken: §2.1 A (retire the server), §2.2 A (`${SEEZ_MCP_PATH}`), as recommended. Deviations: `baseline-universal.md` rewritten as 2.0 instead of replacing its seven queries (built on retired ROME-PROC-005); fidelity 4c removed (tested GOV-008); rome-core README, ROME-GOV-005 and Sarah's QA mode also corrected. Verification 1–6 run; 7 (CI green on GitHub) and 8 (Seez from the variable) need the sponsor's push and shell variable. |
