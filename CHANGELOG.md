# ROME Framework Changelog

All notable changes to the ROME Framework will be documented in this file.

## [2026-12-11] - v4.0.0 "Trajan" — the harness writes the records; roles become agent files; spend is measured (PROP-066 §3.3, PROP-067) (MAJOR)

MAJOR. Convention change: YES (MIG-3.6.3→4.0.0: two gaps, orchestrator and operator).

### Why
The guard decides phase transitions from records the orchestrator wrote itself:
who was dispatched, what they returned, and the gate verdict (ROME-DISC-005
findings 1–2). Nothing checked those records, every role had every tool, and no
spend was ever measured (finding 7). Claude Code hooks can now write the records
at the moment a sub-agent starts and stops (spike, PROP-067 §3.1.1).

### Added
- **Role Agent Files**: `.claude/agents/rome-*.md`, 13 files generated from
  `ROME/agents/` by `orchestrator/agents-build.cjs` (list in `agent-files.json`).
  Each fixes the role's model tier. Sarah (`rome-sarah-gate`) has Read, Grep,
  Glob and Bash only; producers have every tool except Agent.
- **Harness hooks** (`orchestrator/hooks/rome-hook.cjs`, wired in the root
  `.claude/settings.json`): PreToolUse on Agent checks the `ROME-PROJECT: <dir>`
  line; SubagentStart records the dispatch; SubagentStop validates and records the
  return, the gate verdict and the measured spend, and sends a malformed return
  back once; PreToolUse on Write/Edit/Bash denies record forgery and limits
  Sarah's shell commands.
- **Harness mode** per project (`state.harness.mode`, `guard-cli harness`):
  `shadow` (default) logs what would be denied and flags records from other
  writers; `enforce` denies and refuses. The sponsor switches; only the sponsor
  switches back.
- `state.js#lock` and atomic `save`: every writing CLI and hook holds
  `state.json.lock`.
- Axioms AX-44 (spend only from a measurement), AX-45 (records only from the
  harness), AX-46 (tools fixed by agent file; gate cannot write). Lexicon: Role
  Agent File, Harness Record, Harness Mode, Measured Spend.
- Fidelity check 10 (agent files match a fresh build; hooks wired). 6b demands
  tagged tests for AX-14, AX-44, AX-45.
- `tests/harness.test.cjs` (40 cases: hook events, denials in both modes,
  engine source checks, agent files, concurrent-write lock).

### Changed
- `budget.record(state, {input, output, cacheRead, cacheWrite, source}, ts)`:
  `source` must be `hook` or `runner`; sets `measured`; the ceiling applies to
  all four token kinds.
- `recordDispatch`, `processReturn`, `recordGateVerdict` take `source`; other
  writers are refused in enforce mode, flagged in shadow mode. A harness verdict
  must cite a harness-recorded gate dispatch. An unbound verdict is refused in
  enforce mode.
- Gate-role returns must carry `verdict {gate, decision, reasons}`.
  `subagent.js#extractReturn` reads the last JSON object of the final message.
- AX-03 restated; AX-14 ENFORCED in enforce mode.
- `rome-start` / `rome-increment --budget` note: spend is measured for role
  agents, not the orchestrator session. GETTING-STARTED example ceiling raised
  from 400,000 to 20,000,000 tokens (a first guess: two minimal test dispatches
  used 176,000 tokens, mostly prompt re-reads).
- Roma's loop (orchestrator.md 5.8): dispatch by agent name with the project
  line; never record a dispatch, return or verdict; report `guard-cli harness` at
  each gate. Sarah's mode, ROBOT.md and gate skills: the verdict goes in the
  return; she runs `guard-cli scan` only without `--ts`.
- agent-roles-standard 1.7 §2 and §4; gate-decision-standard §2–§3; orchestrator
  README (Path A reaffirmed, hooks).

### Verified live (Claude Code 2.1.341, headless, haiku)
On a throwaway project: a `rome-bootstrap-p0` dispatch and return were recorded
by the hooks with measured spend; in enforce mode the orchestrator's `guard-cli
verdict` and its Edit of `state.json` were denied, and `rome-sarah-gate`'s `touch`
was denied; her BLOCK verdict was recorded from her return, bound to her
dispatch.

### Deviation from the proposals
- Shadow mode first (sponsor decision 2026-12-10): AX-45 and the refusal of
  unbound verdicts (PROP-067 §2.3) apply in enforce mode only.
- Spend ceiling counts input, output, cache-read and cache-write tokens
  (PROP-066 §2.2 said input + output; the spike showed that is under a tenth of
  the tokens processed).
- The project is queued at PreToolUse on the Agent call, not read at
  SubagentStart: that event carries no prompt.
- Sarah's Bash allow-list is applied by the shared PreToolUse hook keyed on
  agent name, not by a hook in her agent file (the shared mechanism was tested;
  agent-file hooks were not).
- Producers keep every tool except Agent (`disallowedTools`) instead of a listed
  set: a list would remove Seez, which Talib uses to ask the sponsor questions.
- Agent names use hyphens for dots (`rome-surveyor-p0-5`); skills are listed as
  file paths in the body, not in `skills:` frontmatter (they are not Claude Code
  skills).
- `SOURCE/` writes allowed in P3.5, P4 and P5 (Lucien scaffolds in P4).
- No `guard-cli dispatch|return --from-hook` commands: the hook calls the engine
  directly. Existing records are not rewritten to `source: legacy`; an absent
  source means pre-4.0.0.
- `model-tiers.json` is kept; tool profiles live in the new `agent-files.json`.

### Honest limits
The orchestrator's own shell is not sandboxed; the hooks catch the direct ways
to write a record, not every way (AX-45 note). Roma's own session's spend is not
measured. Hooks govern only sessions rooted at the framework folder and fail open
on an internal error.

## [2026-12-10] - v3.6.3 — the budget stops claiming to enforce an unmeasured limit (PROP-066 §3.2)

PATCH. Convention change: NO (MIG-3.6.2→3.6.3 is a declared no-op).

### Why
Nothing calls `budget.record`, so spend stays 0 and `budget.policy` returned
PROCEED for every limit (ROME-DISC-005 finding 7). A sponsor who set a limit was
protected by nothing, and the framework said otherwise.

### Changed
- `budget.js#policy`: a ceiling with no measured spend (`budget.measured !== true`)
  returns INACTIVE, never PROCEED. No ceiling still returns PROCEED.
- New `guard-cli budget <state.json>`: prints the policy; exit 0 PROCEED or
  INACTIVE, 1 ESCALATE, 3 DEGRADE. Roma's loop (orchestrator.md 5.7, step 2a)
  calls it instead of an uncallable JavaScript function.
- `rome-start` / `rome-increment --budget` print that the limit is recorded but
  not enforced; GETTING-STARTED says so.
- Tests: INACTIVE case, three `guard-cli budget` exit-code cases; the routing-budget
  and integration tests mark their spend as measured.

### Not done (PROP-066 stays Draft)
§3.1 (spike) and §3.3 (spend measured by a hook or runner, AX-44) wait for the
PROP-067 §2.1 decision.

## [2026-12-10] - v3.6.2 — retired infrastructure leaves the role documents; CI (PROP-065)

PATCH. Convention change: NO (MIG-3.6.1→3.6.2 is a declared no-op).

### Why
An external review (ROME-DISC-005) found role documents still telling agents to
use a logging server nothing reads, a macOS-only terminal tool and plugins that
were never built; a Seez path that exists only on the author's machine; links to
a guide deleted in July; tracked editor files; and no CI.

### Removed
- `activity-log-file` MCP server (`rome-core/servers/`), `rome-core/.mcp.json`,
  `rome-core/scripts/validate-mcp-dependencies.cjs`.
- ROME-GOV-008 (Activity Log Format) and ROME-GOV-009 (MCP Server Dependencies):
  Withdrawn; UIDs not reused. Lexicon 1.15: Logging Trigger removed.
- `activity-log-file` from the consolidated MCP set (agent-roles-standard 1.6 §2;
  eight ROBOT.md files) and from seven `plugin.json` manifests; `iterm2-terminal`
  from five.
- Every `mcp__activity-log__*` / `mcp__activity-log-file__*` call in role and
  operational documents: P0 bootup health check; Roma's "mirror audit" step;
  P5 capability coordination (2); baseline-coordination (3); baseline-universal (7
  queries plus append/history/statistics usage).
- 16 `**Plugin**` header rows (10 modes, 5 Talib skills, Reena's ROBOT.md).
- Fidelity 4c (it checked GOV-008).

### Changed
- `baseline-universal.md` 2.0 (ROME-GOV-BASELINE-A): rewritten for the sub-agent
  model — instances never write `state.json` or a log; blockers and amendments
  (`AMENDMENT:` blockers) go in the structured return; instance lifecycle ends in
  the return.
- `baseline-coordination.md` 1.1: sponsor answers recorded by the deciding
  command; amendments and conflicts reported as returned blockers.
- Root `.mcp.json`: Seez path from `${SEEZ_MCP_PATH}`; GETTING-STARTED step 2
  explains it. GETTING-STARTED names the `opus` model tier, not "Opus 4.8".
- README, GETTING-STARTED, aordl-standard 1.3 §7: no link to the withdrawn
  `REQUIREMENTS-AUTHORING-GUIDE.md`.
- `.gitignore` adds `.idea/`; 15 editor files untracked (kept on disk).
- Archie's Stop hook runs `terminal-notifier` only where it exists.

### Added
- `.github/workflows/rome-ci.yml`: orchestrator tests, validator tests and
  conformance corpus (Node and Go), full fidelity check; full history checkout
  for 7b(ii).
- Fidelity 8e (`ROME_framework_maintenance/scripts/check-mcp-servers.cjs`):
  every MCP server named in role docs, shipped docs and manifests is Seez,
  Mermaid or context7.

### Deviation from the proposal
- `baseline-universal.md` was rewritten (2.0) rather than having its seven
  `query` calls replaced: the whole document was built on the retired logging
  protocol (ROME-PROC-005), and agent-roles-standard §5 calls such instructions
  a defect. Sub-agents do not read state through a CLI; they report through the
  return.
- Fidelity 4c removed (not in the proposal): it tested the withdrawn GOV-008.
- `rome-core/README.md` and ROME-GOV-005 also listed the server and the
  withdrawn documents; both updated.
- Sarah's QA mode still called the server "the audit copy"; corrected.
- Statements that the server is retired remain in agent-roles-standard §2, the
  rome-core README and Roma's retired-procedure notes.

## [2026-12-05] - v3.6.1 — maintainer material leaves the shipped tree (PROP-064)

PATCH. Convention change: NO (MIG-3.6.0→3.6.1 is a declared no-op).

### Why
Every project's `.rome/` copied maintainer-only material: ten governance
documents, the fidelity script and every migration step since 3.0.0. None of it
is used to build an app. The folder name `framework-maintenance/` also
overlapped `ROME_framework_maintenance/`.

### Moved
- Nine governance documents (ROME-GOV-001/002/003/004/005/007/010,
  ROME-GOV-BASELINE-C, ROME-IMPL-001) → `ROME_framework_maintenance/governance/`.
  UIDs unchanged.
- `core-principles.md` (ROME-PRIN-001), which runtime documents cite, →
  `ROME/rome-core/docs/foundation/`.
- `check-framework-fidelity.sh`, `compare-proof-runs.cjs` and
  `check-skill-citations.cjs` → `ROME_framework_maintenance/scripts/`. Archie's
  SessionStart hook and the taskflow test plan point there.
- Migration steps: the shipped tree keeps only `3.6.0-3.6.1`. Every step has a
  reading copy in `ROME_framework_maintenance/migration/steps/`.

### Changed
- `rome-upgrade.cjs`: past steps are read from release tags — for each
  boundary, the newest `rome-v*` tag whose tree contains it. The brief and the
  migration log name each step's source. A missing boundary is refused with
  the reason: no git clone, no tags, or no tag contains it.
- AX-35 restated (ontology 1.13); lexicon 1.14 Migration Step.
- Fidelity 7b: (i) one shipped step, ending at this version; (ii) the ladder
  3.0.0 → current composes through `rome-upgrade.cjs`; (iii) the archive holds
  every step. Checks 1–3 scan `docs/` and `governance/`.
- PMA P3 1.8.0, Step 19: plain-language citation ROME-GOV-001 → ROME-AX-33,
  ROME-GOV-006.
- ROME-GOV-005 1.1: tier table, folder tree and references rewritten.
- Registry: paths repointed; eight early migration steps (3.0.0→3.5.0)
  registered for the first time.
- Tags created locally: `rome-v3.5.0`…`rome-v3.5.2` (repair) and
  `rome-v3.5.3`, `rome-v3.5.4`, `rome-v3.6.0`, `rome-v3.6.1`. Not pushed.
- `rome-migrator` command: fetches tags; describes the step sources.

### Deviation from the proposal
- §3.3 said a step is read from the tag of its target version. Four early steps
  (3.0.0→3.2.1) were written later, at v3.3.0, so they are absent from their
  own tags. The ladder reads each step from the newest tag that contains it.
- `check-skill-citations.cjs` (added by PROP-062 after the draft) moved with
  the fidelity script.
- ROME-GOV-007 names no script path, so it needed no edit.

### Until tags are pushed
Users of the published repository have no `rome-v3.5.1`+ tags. A project
behind by more than one boundary cannot upgrade from such a clone until the
tags are pushed.

## [2026-12-05] - v3.6.0 "Antoninus" — tandem AORDL validation (PROP-063)

MINOR. Convention change: YES. The P1 `aordl` fact now means "two
independently written validators agree" (ROME-AX-43). MIG-3.5.4→3.6.0 has one
gap, G1 `aordl-rerun`: re-record the fact with `guard-cli verify --phase P1`.
New prerequisite: Go 1.22 or later.

### Why
`validate-aordl.js` was the only source of the `aordl` fact. A defect in it
could not be detected from inside the framework, and where the standard was
vague, the code silently decided what AORDL meant.

### Added
- ROME-STD-AORDL §8: finding codes AORDL-001…021 with exact rule definitions,
  the canonical report and the command line. Both validators implement it.
  §9: tandem validation.
- Conformance corpus `lib/aordl-parser/conformance/` (81 cases: a positive case
  for every code, negative cases, mode cases, YAML-reading cases), written by
  hand from §8, and `run-conformance.cjs`.
- Go validator `lib/aordl-parser-go/`. Written in a clean-room session whose
  only inputs were the standard, the rule manifest, the corpus and the test
  harness; it never read the Node validator (input list in its README and in
  PROP-063 v1.1). Standard library plus vendored `gopkg.in/yaml.v3`. Built
  locally; binaries are not committed.
- `validate-aordl-tandem.cjs`: PASS, FAIL, DIVERGENCE, UNAVAILABLE.
- `guard-cli verify --phase P1` runs the tandem and records `aordl`; it is the
  only writer. DIVERGENCE files a P1 blocker (kind `aordl-divergence`, owner
  framework maintenance) and audits `AORDL_VALIDATOR_DIVERGENCE`; UNAVAILABLE
  audits `AORDL_VALIDATOR_UNAVAILABLE`. Both record INCONCLUSIVE. An agreeing
  re-run resolves the divergence blocker.
- `verification.js#recordVerification` refuses an `aordl` record whose source
  is not `tandem`. `guard.js#canAdvance` refuses a stored `aordl` record
  without a tandem source (pre-v3.6.0 records).
- AX-43 (ENFORCED, tagged tests), ontology 1.12; lexicon 1.13 Tandem
  Validation, Validator Divergence. AX-41's known-missing list drops `aordl`.
- Fidelity check 9 (both validators vs corpus; every code covered).
  `rome-doctor` reports Go and corpus readiness. `bootstrap.sh` builds the Go
  validator and stops if Go is missing; GETTING-STARTED lists Go.

### Changed
- `validate-aordl.js` 2.0.0: rewritten to §8. `--json` prints the canonical
  report; the old report is `--json-full`. The `execute()` API is kept and
  adds `findings`. The whitelist and term lists moved into the rule manifest.
- Talib P1 1.4.0, Sarah QA-validator 1.6.0 and `quality-gate-p1`, Roma
  orchestrator 5.5: the `aordl` fact is the tandem result, and a DIVERGENCE is a
  framework defect, not a reason to rewrite requirements.

### Found by the tandem before release
Probes with YAML edge cases found four divergences and one Node crash. Each was
pinned by a corpus case and §8.1 was made exact:
- Node read `0b1` as an integer. YAML 1.2 core has no binary integers, so it is
  a string; Node fixed.
- Go accepted `!!timestamp` and `!!null ''`. Only core tags are allowed, and
  `!!null` needs real null content; Go fixed.
- Keys `1` and `'1'` (and `1.0` and `1`) were duplicates to Node and distinct
  to Go. Keys are now compared as text; Go fixed.
- A recursive alias in a scanned field crashed Node with a stack overflow; it
  is now unparseable (AORDL-020).
- Node also used YAML 1.1 extras (timestamps, `<<` merge); it now reads the
  YAML 1.2 core schema.
- Left unspecified in §8.1, where a divergence blocks safely: sequence or
  mapping keys, non-integral float keys, integer keys beyond ±2^53, and the
  `!` tag. The Go YAML library cannot see `!`.

### Results on existing requirements
302 requirement files from earlier ROME projects give the same pass/fail and
the same rules as v3.5.4. Node and Go agree on all of them.

### Open questions (not decided here)
- STRICT and GUIDED give the same result, because warnings never fail a file.
  §5 says "STRICT: any violation = FAIL". Should STRICT also fail on warnings?
  It would fail many existing projects (unapproved verbs are warnings).
- A null or empty `ID`, `Actor`, `Intent` or `CopilotMode` raises no finding,
  only the presence check. `Invariants`, `Outcomes` and `Errors` that are not
  lists are not checked.
- AORDL-009 (UI word anywhere inside the Intent, e.g. "tab" in
  "establishment") is a substring rule. It is kept as it was.

### Deviation from the proposal
- §3.4 gave the runner a `--ts` flag. The runner records nothing, so it has no
  timestamp; `guard-cli verify` records the fact with its own `--ts`.
- §3.3: the Go code was changed after the clean-room session by framework
  maintenance, which had both implementations in view (three fixes above). The
  clean-room claim covers the session that wrote the code, not these fixes.
- Not in §3: `guard.js#canAdvance` also refuses pre-v3.6.0 `aordl` records,
  because the migration gap alone would let an upgraded project mid-P1 advance
  on an old record.

## [2026-12-05] - v3.5.4 — skill catalogue reconciliation (PROP-062)

PATCH. Convention change: NO (MIG-3.5.3→3.5.4 has no transforms and no gaps).

### Why
`subagent.js#loadRoleSpec` gives an instance only the skills under its role's
`skills/` folder. Role documents cited about 170 skills that did not exist
(written for plugins never built), and 23 real skills were never cited. Some
skills were the wrong kind of thing: Parse Server stack knowledge, the retired
CR-### protocol, and two copies of the AORDL validator.

### Removed
- Reena's seven `parse-server-*` skills, `Experts/expert_parse_server/` (empty)
  and `expert_flutter/03_INTEGRATIONS/parse_flutter_integration_patterns.md`.
  The Flutter pack is now backend-neutral. Parse Server is retired.
- CR-protocol skills: Roma's `create-change-request`, `analyze-change-impact`,
  `rollback-change`; Sarah's `approve-change-request`,
  `verify-change-implementation`. Roma has no skills folder.
- AORDL validator copies: Talib's `validate-aordl`, Sarah's
  `validate-aordl-structure`. Talib runs `lib/aordl-parser/validate-aordl.js`;
  Sarah reads the recorded `aordl` fact.
- Lucien's `generate-technical-specs`; its workspace content moved into
  `create-scaffolding-manifest`. `technical-specs.md` retired (lexicon 1.12).

### Added
- Sarah's `quality-gate-p1`, `quality-gate-p4`, `quality-gate-p5` (A required
  facts, B judgement checklist, C verdict). Sarah has eight skills.
- Fidelity check 8d (`scripts/check-skill-citations.cjs`): every skill a role
  document cites exists under that role's `skills/`.

### Changed
- Every role's ROBOT.md and mode documents rewritten to cite only real skills:
  PMA, Lucien, Clara, Charlie, Ashok, Reena, Talib (P1, P2), Sarah, Roma,
  Surveyor. Every real skill is cited at least once.
- `impact-experts.test.cjs`: the two Parse assertions replaced by an
  express-stack assertion; the carried failure is closed.
- PROP-061 residue fixed: Clara's ROBOT.md and PMA's ROBOT.md no longer have
  PMA request or start Clara.
- Flutter expert pack: Parse-specific guidance removed; general rules restated
  backend-neutrally (validate backend JSON, network calls only in remote data
  sources, timeouts for any backend client). The Firebase ban, which was
  justified by "we use Parse", now reads "unless the P3 design and TDRs select
  it". Anti-pattern count 31 → 30.

### Deviation from the proposal
- §5 said no lexicon change. Retiring `technical-specs.md` made the lexicon's
  "Technical Specs Artifact" stale, so it is marked retired (lexicon 1.12).
- §3.8 put check 8d inside the fidelity shell script; the logic is in
  `scripts/check-skill-citations.cjs`, called by check 8d, so it can run alone.

## [2026-12-05] - v3.5.3 — Clara role kind and dispatch (PROP-061)

PATCH. Convention change: NO (MIG-3.5.2→3.5.3 has no transforms and no gaps).

### Why
`lifecycle.js`, `verification.js#checkDesignAssets`, `clara/ROBOT.md` and
Roma's dispatch table treated Clara as a P3 producer. Two standards and three
mode documents still called her an optional validator, and PMA's mode told PMA
to start her with `Task(...)`, which breaks AX-14 (only Roma spawns).

### Fixed
- `agent-roles-standard.md` 1.4: Clara's kind is `producer` (UX design assets);
  the `validator` kind is noted as currently unfilled.
- `gate-decision-standard.md` 1.6: GATE-P3 row names Sarah only.
- `clara/modes/P3-design.md` 1.3.0: header, Dispatch section and exit criteria
  agree with `clara/ROBOT.md`; no logging or "notify PMA" steps.
- `pma/modes/P3-design.md` 1.6.0: the `Task(...)` spawn of Clara is removed;
  PMA integrates Clara's assets once Roma has dispatched her.
- `roma/modes/orchestrator.md` 5.4: Clara is no longer named as verification;
  dispatch order stated (after PMA's use-case return).
- `tests/integration.test.cjs`: Clara's fixture return shows design assets,
  not a validation report.

### Deviation from the proposal
AC6 asked for a `documents` edge in Clara's fixture return. PROP-058 §2.6
(`subagent.js#validateReturn`) rejects a design link that cites the
producer's own artifact, so the fixture carries no edge.

## [2026-09-24] - v3.5.2 — role-doc cutover fix (PROP-060)

PATCH. Fixes ROME-DEFECT-003: `sarah/modes/QA-validator.md`, `sarah/ROBOT.md`,
`talib/modes/P1-aordl.md` and `talib/modes/P2-analysis.md` still carried
instructions PROP-058/059 made obsolete. Convention change: NO (no state
schema or artifact format change; MIG-3.5.1→3.5.2 has no transforms and no
gaps).

### Why
A cross-session report, re-verified line by line, found: Sarah's GATE-P5
entry criteria named a "composite entry" and per-robot phase identifiers that
do not exist in `state.json`'s dispatch-record model, so a correct P5 could
be blocked; her P5 matrix remedy told producers to return `traceabilityEdges`
locations that PROP-058's `validateReturn` rejects; GATE-P5 still required a
`TRACEABILITY.md` per feature alongside the scanned matrix, two sources for
one fact; both mode files still had producer-side activity-log sections
PROP-059 removed the equivalent of elsewhere in the same files; both invoked
skills that do not exist under their `skills/` directories.

### Fixed
- Sarah's GATE-P5 entry criteria rewritten to the dispatch-record form used
  by GATE-P1–P4.
- Sarah's P5 matrix remedy rewritten to the scanned source-comment mechanism;
  the rejected `traceabilityEdges` form stated explicitly.
- `TRACEABILITY.md` retired as a GATE-P5 requirement (decision: the scanned
  matrix is the single source).
- Producer-side "Activity Logging" sections and file/MCP references removed
  from all four files; `sarah/ROBOT.md`'s direct blocker-append instruction
  replaced with a pointer to the structured-return form its own mode file
  already used.
- Skill lists in all four files trimmed to what exists under each role's
  `skills/`; gates and steps with no skill are marked as reading the
  artifacts directly.

### Follow-up, same session
The pattern above also remained in `bootstrap/modes/P0-bootup.md`,
`bootstrap/ROBOT.md`, `clara/modes/P3-design.md`, `clara/ROBOT.md`,
`pma/modes/P3-design.md`, `pma/ROBOT.md`, `lucien/modes/P4-config.md`,
`lucien/skills/scaffold-workspace/SKILL.md`, five `roma/procedures/*.md`
files, `talib/ROBOT.md`, and `sarah/skills/verify-change-implementation/SKILL.md`.
All were fixed the same session (ROME-PROP-060 §3.5). Two of the
`roma/procedures/` files surfaced a real gap rather than residue: neither
`state.json` nor any other mechanism currently tracks per-feature/
per-capability/per-story progress or amendment requests the way the activity
log once did; those files now say so explicitly instead of being rewritten
around an invented mechanism (ROME-PROP-060 §3.7).

### Known, still not fixed
Fidelity check 8a is not widened to catch the broader forms (section
headings, the `activity-log.txt` path) — a semantic gap, not because work
remains deferred (ROME-PROP-060 §3.6). Three items in `sarah/skills/
{quality-gate-p2,quality-gate-p3,approve-change-request}` were left
unresolved at lower confidence rather than guessed at. `sarah/ROBOT.md`'s
skill list carries separate, non-cutover staleness against `sarah/skills/`,
also not fixed here (ROME-PROP-060 §3.2) — a new, unregistered finding.

## [2026-09-22] - v3.5.1 — current-model alignment (PROP-059)

PATCH. Adjusts the agent layer to the Claude 5 generation (Opus 5, Fable 5 /
5.1) per Anthropic's published prompting guidance. Convention change: NO
(no state schema or artifact format change; MIG-3.5.0→3.5.1 has no transforms
and no gaps).

### Why
The recommended-model table named superseded versions and nothing in the code
read it. Five producer mode files still carried pre-PROP-035 "log phase
start/complete" and robot-to-robot hand-off steps under a banner declaring
them obsolete; current models follow instructions closely enough that a file
saying both "do X first" and "X is obsolete" is a real risk. Role prompts used
CRITICAL/MANDATORY as emphasis, which current models over-apply. No rule told
a sub-agent to finish its dispatch rather than end on a question, or told Roma
when it may start agents or stop for the sponsor.

### Added
- **`orchestrator/model-tiers.json`**: model tier per role, by Claude Code
  alias. `loadRoleSpec` returns `model`; Roma passes it at dispatch;
  `recordDispatch` stores it.
- **`orchestrator/prompts/operating-rules.md`**: shared block appended to
  every sub-agent prompt between the active mode and the return contract.
- **Roma §"Delegation, pausing and reporting"** in `orchestrator.md`.
- **Fidelity check 8** (quick and full): 8a no pre-cutover logging phrases
  under `agents/`; 8b standard §3 names tiers by alias only; 8c every role
  resolves to a tier and every tier key is a role.
- Lexicon 1.11: Model Tier, Operating Rules. Ontology 1.11: REL-27.

### Changed
- `agent-roles-standard.md` 1.3: "Model tier" column by alias; §5 and the
  intro no longer claim role content is unchanged.
- Talib P1/P2, Ashok/Reena/Charlie P5: obsolete banner, MANDATORY FIRST/FINAL
  ACTION sections, activity-log exit criteria, feature start/complete logging,
  terminal-notifier and robot-to-robot "notify" steps removed; steps
  renumbered. Implementation-proposal approval now returns BLOCKED for Roma to
  ask the sponsor (AX-33) instead of pausing inside the dispatch.
- Sarah QA-validator: "Activity Log Validation" at each gate replaced by a
  dispatch-record check against `state.json` (sponsor decision §5.3);
  blockers reported via the structured return.
- Emphasis rewrite: CRITICAL/MANDATORY used as stress replaced with the plain
  instruction and its consequence (Talib, Sarah, Lucien, PMA skill, Roma
  procedures, P5 modes). Severity enum values unchanged.

### Not done (follow-ups, out of PROP-059 scope)
- Talib P1/P2 still call `mcp__Seez__ask_questions` directly for ambiguity
  resolution; ROME-STD-AGENT-ROLES §2.1 routes questions through Roma.
- Bootstrap, Clara, PMA, Lucien and Roma procedures still show
  `mcp__activity-log__append` (hyphen form) as a coordination call; the
  lexicon's "Logging Trigger" entry still defines mandatory producer logging.
- Whether P5 producers should still write `TRACEABILITY.md` now that the
  matrix is scanned from source (PROP-058).
- AC8 proof run on `testapps/pinnote` not yet executed (needs a Roma session).

## [2026-09-11] - v3.5.0 "Aurelius" — derived traceability (PROP-058)

Codename **Aurelius**. Restores PROP-041 §A2 as designed: the code and test
half of traceability is read from the source tree, not declared by producers.
Convention change: YES (scope per increment, scanned edges, stored matrix
removed; migration step MIG-3.4.0→3.5.0 with four gaps, nothing retro-gated).

### Why
On a live project the stored traceability table answered the sponsor with a
fleet route for a booking-view requirement. Investigation found no version of
the framework had ever written that table; every requirement-scoped fact took
its scope from whoever recorded it; `checkTestAdequacy` passed on an empty
list; and the AORDL validator had no entry point, so the `aordl` fact had been
satisfied by assertion since v2.3.0. Five faults, one shape: stated intent and
actual behaviour disagreeing with nothing to notice.

### Added
- **Scanner** (`orchestrator/scan.js`, `guard-cli scan`): walks `SOURCE/`,
  finds requirement ids in comments (language-aware; string literals and
  code never count), yields `path:line` edges tagged `source: scan`, plus
  unattributed files and unknown ids. Persisted wholesale, never merged.
- **Increment scope** (`state.js#setScope`, `guard-cli scope`): the in-scope
  requirement list lives on the increment; set at intake from the corpus,
  at change-begin from the change's traced requirements, or by the sponsor.
- **`guard-cli verify`**: the only writer of `traceability`, `matrix`,
  `testAdequacy`. **`guard-cli check`/`advance`** recompute them and refuse a
  record that disagrees (AX-40).
- **INCONCLUSIVE**: third state for scoped checks when scope is unset/empty
  or nothing was assessed. The guard treats it as not passing.
- **Accumulated test coverage** (`traceability.testCoverage`): union across
  increments, so claiming a mature requirement no longer demands re-reporting
  tests other increments ran.
- **P5 regression rule**: a requirement linked at the previous sealed
  increment must still be linked, whatever the current scope.
- **AX-40, AX-41, AX-42** (ontology 1.9). `tests/axioms.test.cjs` names the
  five required facts that still lack a checker.
- **AORDL validator CLI** (from the frob-admin clone): runnable at last;
  `id_pattern` in the rules manifest admits subject-prefixed ids
  (`REQ-NOTIF11`); `aordl-standard.md` 1.1.
- **`guard-cli intake --clear-tdrs / --replace-infra`**: the escapes the
  AX-36 message promised now exist (CHG-120).

### Changed
- `buildMatrix` computes only; `guard-cli trace` computes and labels sources.
  `state.traceability.matrix` is deleted on load (`MATRIX_FIELD_DROPPED`).
- `validateReturn` rejects declared `implements`/`enforces`/`validates`
  edges and `documents` edges that cite the producer's own artifact.
- `routeFromICR` puts `tdrs`/`infraConstraints` on its result only when the
  record carried them (CHG-118, adopted from the clone with its tests;
  CHG-119: recorded infra constraints are never replaced silently).
- `INTAKE_FINALIZED` audits the register as it stands, not what the intake
  carried.
- `tests/run.cjs` runs every suite in its directory (three had been omitted:
  axioms, increments, intake).
- `rome-start`/`rome-upgrade` run `npm install` in the vendored `lib/`;
  `lib/node_modules` is no longer tracked in git.

### Known
- `impact-experts.test.cjs`: one pre-existing failure ("parse pack selected
  for parse-server service"), unrelated, carried.
- CHG-121 (conditional gate verdict) is deferred to its own proposal.

## [2026-07-29] - v3.4.0 "Hadrian" — formal workflows (PROP-057)

Codename **Hadrian**. Closes the workflow gap: AORDL captures atomic actions
but not the arrows between them — order, system-triggered steps, timers, and
what happens after a failure. Those now live in FLOW artifacts: sponsor-owned
journeys above the requirements, statechart discipline underneath, journey
presentation on top. Convention change: YES (new artifact kind + new GATE-P1
fact; migration step MIG-3.3.1→3.4.0 with one sponsor gap: flows-or-omission
at next re-entry — nothing retro-gated).

### Added
- **FLOW artifacts** (`ARTIFACTS/_requirements/flows/FLOW-###.yaml`,
  ROME-STD-FLOW): steps reference REQ ids (never restate content); system
  behaviour lives ONLY in flow system steps (AORDL's actor rule untouched);
  transitions carry actor/system/timer/error triggers; per-error routing.
- **Deterministic validator** (`lib/flow/validate-flow.cjs`, V0–V7):
  reachability (error routes count as arrows), path-to-end, both-direction
  error routing (unrouted error AND stale route fail — AX-39), recorded
  sponsor Confirmation (AX-38). Writes the DERIVED reverse index
  `flow-index.json`; surfaces orphan requirements.
- **Draft-and-confirm** (`lib/flow/flow-draft.cjs`): DRAFT skeletons
  generated from pre/postcondition chains (heuristic validated against a
  90-requirement live set: 17 drafts, 15 structurally valid); every inference
  carries confidence; every error starts UNROUTED; refuses to overwrite
  sponsor-owned flows. `flow-render.cjs` generates Mermaid views (never
  hand-edited).
- **GATE-P1 fact `flowValidation`** (`verification.js#checkFlowValidation`):
  passes only on all-flows-confirmed-and-clean, or a recorded sponsor
  omission (`state.js#recordFlowsOmission`, AX-27 pattern — absence is a
  decision, never a default).
- **AX-38/39** (ontology v1.8, ENT-21 Flow, REL-25/26) with 20 tagged tests
  in `flows.test.cjs`; lexicon v1.8 (Flow, Error Routing, Flow Index);
  fidelity ENFORCED list extended.

### Fixed (post-implementation coherence review, same release)
- Flow tooling works in VENDORED engines (which exclude node_modules):
  `flow-lib.cjs` bundles a YAML-subset fallback parser (verified equivalent
  to js-yaml on an 89-file live requirement set, 0 mismatches; fallback dump
  is JSON — valid YAML). Without this, re-entry P1 on a vendored project
  would have crashed.
- `gate-decision-standard.md` §3 fact table: P1 row gained `flowValidation`
  (had drifted from lifecycle.js on release day); USER-GUIDE gains the
  sponsor-facing journey-confirmation step.

391+ tests green across suites; the pre-existing `impact-experts.test.cjs`
failure remains, unrelated.

## [2026-07-28] - v3.3.1 "Severus" — TDR register integrity (PROP-056)

PATCH release fixing two HIGH field defects found on a live project
(`frob-admin-Bacon`, ROME-DEFECT-001): an intake carrying no TDRs silently
erased the whole TDR register (and the conformance gate then passed
unconditionally on the empty register), and a TDR could only ever be deviated
from once — multi-component decisions became unamendable, forcing
sponsor-approved deviations to live outside orchestration state. Convention
change: NO (additive state fields, `load()`-derived defaults; migration step
MIG-3.3.0→3.3.1 shipped, gap-free).

### Fixed
- **Silent register wipe (AX-36)** — `state.js#finalizeIntake`: no `tdrs` key
  → register unchanged; a replacement dropping ids is refused unless
  `clearTdrs:true`; any accepted reduction audits `TDR_REGISTER_REDUCED` with
  the lost ids.
- **Silent false pass (AX-36)** — `verification.js#checkTdrConformance`: an
  empty register that was ever populated now FAILS ("register lost") instead
  of passing trivially; never-populated projects unchanged.
- **Duplicate DEV ids (AX-36)** — deviation ids minted from persisted
  `state.tdrDeviationSeq` (monotonic), derived from history on legacy states.
- **One-shot deviation trap (AX-37)** — `recordTdrDeviation` accepts `scope`
  (guard-cli `--scope`); scoped sponsor approval records a carve-out and the
  TDR stays APPROVED for all other scopes. Unscoped approval keeps legacy
  whole-TDR supersession. Only unscoped approvals exempt conformance.

### Added
- **Change-queue priority + stash (PROP-054 v1.4, sponsor request)** — queue
  entries carry sponsor-set `priority` (HIGH/NORMAL/LOW, default NORMAL);
  `prioritizeChange`/`reopenChange` in `state.js` (audited; PARKED formalized
  as the stash, classification kept on reopen); `rome-change.cjs`
  `--priority/--prioritize/--reopen` and priority-ordered `--list`. Priority
  is an ordering signal only — never a routing or classification input.
- `rome-doctor.cjs` — read-only project health check: lost register,
  duplicate DEV ids, over-supersession advisories. Repairs are sponsor
  decisions, never automatic.
- `tests/tdr-integrity.test.cjs` — 15 tagged violation tests (AX-36/37 +
  AX-29 reinforcement); wired into `tests/run.cjs`; fidelity 6b enforces.
- Migration step `3.3.0-3.3.1/step.md` (AX-35): auto field defaults + doctor
  semantics duties.
- Ontology v1.7 (AX-36/37), lexicon v1.7 (Carve-Out; Deviation Request
  updated), uid-registry v4.18 (also backfills missing PROP-053/054/055
  registrations from v3.3.0).

406 tests pass across suites; the pre-existing `impact-experts.test.cjs`
failure ("parse pack selected for parse-server service") remains, unrelated.

## [2026-07-27] - v3.3.0 "Severus" — change-type taxonomy + project version migration (PROP-054/055)

Codename **Severus**. Two gaps closed: (1) there was no right-sized path for
changing a DELIVERED project — a one-line bug fix formally required the full
pipeline; (2) vendored projects were frozen forever on the framework that
built them. Convention change: YES (state gains conventionLevel/changeQueue;
migration step MIG-3.2.1→3.3.0 shipped, gap-free).

### Added — change types & re-entry (PROP-054)
- **CT taxonomy CT-1..CT-5** (defect fix / minor amendment / requirement
  change / new capability / restructure), classified by the highest artifact
  tier reworked. Five labels, THREE mechanisms: light path (CT-1/2),
  trace-scoped rework (CT-3/5), and CT-4 delegated to the existing increment
  mechanism — never a parallel growth path.
- **Change queue** (`state.changeQueue[]`, append-only) + `queueChange`/
  `classifyChange`/`confirmChange`/`beginChange`; confirmed changes run as
  change-scoped increments (tagged `change:{id,ct}`) so ALL gate/seal
  machinery applies unchanged.
- **`routing.js#routeChange`** — CT-scoped routings (CT-1/2 → [P5]; CT-3 →
  [P1,(P3),P5] by traced design impact; CT-5 → [P1,P3,P4,P5]).
- **`impact.js#blastRadius`** — trace-verified affected set with an honest
  `granularityCeiling` (no graph → 'project'; component-only trace →
  'component'): the path widens rather than pretending precision.
- **`rome-change.cjs`** — queue/list/begin CLI; classification stays with
  Roma+sponsor.
- **Sentinel `CLAUDE.md`** scaffolded into every project folder (ROME-DEF-003):
  redirects mis-opened sessions to the framework root, or activates
  vendored-engine mode for relocated projects.
- **AX-31** trace-verified classification, **AX-32** no untraced delivery
  (both ENFORCED, tagged tests in `changes-upgrade.test.cjs`); **AX-33**
  sponsor register — plain structured English to the sponsor, display direct
  via Seez from any sub-agent, questions one-voice through Roma (ASSERTED;
  Seez-set inheritance checked by new fidelity 7a).

### Added — project version migration (PROP-055)
- **`state.conventionLevel`** — the version number IS the rule-set
  declaration (AX-34, ENFORCED): MAJOR/MINOR ⇔ conventions changed; PATCH
  convention-neutral. Older states default losslessly on load.
- **`rome-core/migrations/<from>-<to>/step.md`** — declared per-boundary
  steps (transforms / gaps closed by derive→RECONSTRUCTED or sponsor /
  semantics ledger). Retro-authored: 3.0.0→3.1.0, 3.1.0→3.1.1 (grandfathered
  convention-changing PATCH), 3.1.1→3.2.0, 3.2.0→3.2.1 (no-op).
- **`rome-upgrade.cjs`** — composes the contiguous ladder (refuses holes —
  AX-35, ENFORCED), prints a plain-terms pre-approval brief incl. the
  escape-hatch comparison vs a fresh migration-intent re-intake, and on
  `--apply`: append-only state snapshot, semantics accumulated into
  `migration-log.md`, gaps → `state.upgrade.pending` (closed as change-queue
  work), engine swap LAST with the old engine retained at `.rome-prev/`.
- **Compatibility read mode** (orchestrator.md): below-level projects are
  read freely, never gated against post-level rules; migration-log consulted
  before touching pre-migration artifacts.

### Framework alignment
- Ontology v1.6 (AX-31..35), lexicon v1.6 (Change Type, Change Queue,
  Change-Scoped Run, Blast Radius, Convention Level, Migration Step,
  Migration Log — and the intent-vs-CT boundary resolving the
  refinement/extension overlap). ROME-STD-AGENT-ROLES v1.2 (MCP inheritance +
  sponsor register). Fidelity checks 7a (every ROBOT.md declares the Seez
  set) and 7b (contiguous migration ladder to the current version).
- GETTING-STARTED "Coming back to change something"; USER-GUIDE plain CT table.

### Verify
- 391 tests pass across suites (+17 in `changes-upgrade.test.cjs`, tagged
  AX-31/32/34/35). One PRE-EXISTING failure (impact-experts: parse-server
  expert pack not selected) predates this release — reproduced on a clean
  tree; not introduced or fixed here. Fidelity green incl. new 7a/7b. Upgrade
  ladder 3.0.0→3.2.1 verified live (dry-run brief + apply + rollback
  artifacts).

## [2026-07-17] - v3.2.1 — post-implementation consistency pass (PATCH)

*(Entry backfilled at v3.3.0 — the 3.2.x releases predate it in git only.)*
3-way review of the PROP-035..052 era: orchestrator VERIFY step rebuilt from
lifecycle.js, duplicate lexicon terms resolved, stale cross-references fixed.
Convention change: NO (no-op migration boundary).

## [2026-07-17] - v3.2.0 — sponsor architecture agreement + technical spec standard (PROP-051/052)

*(Entry backfilled at v3.3.0.)* Sponsor P3/P4 architecture checkpoint (AIB +
CONFIRM/REDIRECT/DELEGATE, AX-27), declared dev/prod divergence (AX-28), TDR
extraction with carrier reliability + gate-binding conformance (AX-29/30),
canonical `decisions.tdr.yaml`, infra-constraint capture at intake.
Convention change: YES (migration step MIG-3.1.1→3.2.0, retro-authored).

## [2026-07-17] - v3.1.1 — testing declared in tech-stack.yaml (PATCH)

Small but sponsor-visible: the test framework per capability was an implicit
ecosystem convention that only materialised in P4 config files — nowhere could
the sponsor see or veto the testing approach at design time.

### Changed
- **tech-stack.yaml gains a REQUIRED `testing` block per capability** (framework,
  types, run command), declared by PMA at P3 and presented to the sponsor with
  the rest of the stack (5c). Lucien derives P4 test config/CI stages FROM it
  (no independent choice); executability `steps[]` derive from `testing.command`.
  Deviating from ecosystem-native tooling requires stated rationale.

## [2026-07-17] - v3.1.0 "Marcus" — design authority pass (D5 fix + PROP-037 completion)

Codename **Marcus** (Aurelius). Settles who decides the look: the sponsor decides
patterns via the prototype gate; Clara owns the design system; the generator's
discretion shrinks to mechanics. Closes fob-admin D5 — the last open defect from
the live-run report.

### Fixed — D5: the Clara contradiction
- Sponsor decision: **Clara is the UX Designer** her ROBOT.md describes. The
  orchestrator matrix (which had recast her as a validator) is corrected: P3 =
  PMA (architecture/specs) + Clara (design system, user flows), gated by Sarah.
- Clara's activation changes from "optional, on PMA request" (the root cause —
  never requested, never run) to **standard for any project with a ui capability**.
- **New required P3 fact `designAssets` (ROME-AX-26, ENFORCED):** a ui-app project
  cannot pass GATE-P3 with an empty `design-assets/` directory
  (`verification.js#checkDesignAssets`; non-UI projects pass trivially).
- Charlie's four "(if Clara provided)" conditionals — the escape hatch that let
  the fob-admin design gap ship (74-file restyle) — removed: a missing design
  system is now a blocker to raise, never a condition to skip.

### Fixed — P3.5 completion (PROP-037)
- **Reena's missing P3.5 prototype mode written** (the phase was fully wired at
  orchestration level but its designated owner had no instructions). Division of
  labour: Reena T0–T2 (wireframe render / static / clickable), Charlie T3
  (target-stack skeleton). `lifecycle.js` P3.5 owner → `reena|charlie`;
  P3 owner → `pma|clara`.
- Prototype mode renders sponsor WF-* wireframes where supplied — the visual gate
  criterion becomes "matches WF-x", not taste.

### Added — prototype default-on for UI projects
- `intake.js#recommendPrototype`: Surveyor sets `prototype: {enabled: true}` when
  staged inputs carry UI intent (WF-* sidecars, visual assets). Sponsor may opt
  out — recorded in the ICR, never silent.

### Verify
- 320 tests pass (+7). Fidelity green (6a: 19 citations; 6b: 16 ENFORCED axioms).
  STD-GATE v1.3; ontology v1.4 (AX-26).

## [2026-07-17] - v3.0.0 "Antoninus" — first-class increments + input staging (MAJOR)

Codename **Antoninus** — the builder of the long peace. Implements PROP-048 and
PROP-049 together: a project can now GROW (increments) and the sponsor decides the
build-out's shape through the inputs (staging, core subsystems, declared stubs).
Closes fob-admin D15 and the program-planning gap from the sponsor design session.

### BREAKING — state schema v1 → v2 (ROME-MIG-002, auto-migrating)
Lifecycle fields (`routing`, `currentPhase`, `phases`, `gateLedger`, `blockers`,
`dispatch`, `budget`, `verification`, `oq`, `testManifest`, `inputReliability`)
now live per-increment under `state.increments[]`; `activeIncrement` selects the
live one. Shared at project level: `traceability` (edges tagged by increment),
`audit`, plus new `stubs[]` and `stagePlan`. **`load()` migrates v1 states
automatically and losslessly** (wrapped as increment 0 — nothing deleted, per
AX-19); no user action. Tool authors: read lifecycle via `state.js#active(state)`.
Existing projects keep running on their vendored ≤ v2.8 framework regardless.

### Added — increments (PROP-048)
- `state.js`: `active()`, `sealActive()`, `beginIncrement()`, `migrateV1()`.
  Sealed increments are immutable — the guard refuses verdicts and advances on
  them (**AX-19**, append-only preservation).
- One shared traceability store; coverage is the union across increments
  (**AX-20** — edges tagged by producing increment).
- `isComplete` is per-increment; the project has no terminal state (**AX-21**).
- **`rome-increment.cjs`** — grow an existing project: seals the completed
  increment, begins the next (Surveyor intake by default, PROP-047), never
  overwrites. Refuses to grow past an incomplete increment.

### Added — staging & build-out decisions (PROP-049)
- Staging convention: `raw-requirements/stage-N/` (stage 0 = foundation, stage 1
  = the product MVP *by curation*); each stage binds to one increment.
- `routing.js#validateStagePlan`: **AX-23** — no stage presumes a core subsystem
  no same-or-earlier stage provides or stubs (sponsor-authorizable); forward
  stage dependencies WARN at intake.
- `verification.js#checkStageConsistency`: **AX-22** STRICT at P2 — new required
  P2 fact `stageConsistency` (unstaged projects pass trivially).
- Stub ledger `state.stubs[]` + `checkStubs`; the guard blocks the P5 delivery
  edge on any ACTIVE stub past its `implementBy` increment (**AX-24**, no silent
  stubs — the rule that would have caught fob-admin's shipped fake token).

### Framework alignment
- Ontology v1.3 (ENT-15..19, REL-14..21, AX-19..24) and lexicon v1.3 (Increment,
  Project, Stage, Core Subsystem, Stub, Build-Out Decision). ROME-STD-GATE v1.2.
  Check 6b now demands tagged violation tests for 15 ENFORCED axioms.
- ROME-MIG-002 migration guide (plain-terms + tool-author notes).

### Verify
- 313 tests pass (+29 increment/staging, incl. per-axiom tags and a v1→v2
  migration round-trip). E2E: rome-start → complete → rome-increment verified
  live (refusal on incomplete project; seal preserves all 5 gate records).

## [2026-07-16] - v2.8.0 "Hadrian" — input characterization & reliability gating (D3/D4/D16)

Codename **Hadrian**. Implements PROP-047 — the input-side blind spot, the
fob-admin run's largest source of rework. The fix is mostly *wiring up the
Surveyor role that already existed but was bypassed*, plus one real extension.

### Fixed
- **D3 — `rome-start` fabricated Surveyor's verdict.** It hardcoded
  `qualityVerdict: 'SUFFICIENT'` and routed on it, certifying an empty folder
  before any input was staged — making `routeFromICR`'s `INSUFFICIENT` refusal dead
  code. Now `rome-start` emits **no** verdict: it scaffolds, routes *provisionally
  through intake* (`routeInitial`), and stops. Surveyor's P0.5 pass produces the real
  ICR from staged inputs; `routeFromICR` enforces **AX-17** (route only on a present
  `SUFFICIENT` verdict over a non-empty input set). The dead guard is now live.
- **D4 — greenfield could never invoke Surveyor.** Intake ran only for brownfield.
  `rome-start` now routes greenfield through intake by default and exposes
  `--force-intake` / `--no-intake`; `intake.js#classifyInputs` flags heterogeneous
  input sets (mixed formats, binaries, many files) as the ones most needing it.
- **D16 — the sponsor's reliability markers were ignored.** New
  `intake.js#parseReliability` reads `**Status:** Reliable/PROPOSED/RECONSTRUCTED/
  UNDEFINED` markers; **AX-18** blocks routing a shaky input into requirements unless
  the sponsor sets `sponsorAuthorized: true`. Surface, don't silently build on sand.

### Framework alignment (companion changes)
- **Lexicon v1.2 + Ontology v1.2**: defined the previously-missing terms (Input,
  Surveyor, ICR, Quality Verdict, Input Reliability); added ENT-13 (Input), ENT-14
  (ICR), REL-11/12/13, and **AX-17/AX-18** — both ENFORCED via `routing.js#routeFromICR`,
  both with tagged violation tests. Fidelity check 6b extended to cover routing-time
  ENFORCED axioms (now 10). `state.inputReliability[]` added (additive; no schema break).

### Honest limits
- Surveyor *running* and *reading files* is orchestrator-driven (like the integration
  fact) — the framework enforces the gate; the agent does the reading. `--no-intake`
  is an explicit, audited escape for confidently-clean inputs.

### Verify
- Tests: 284 pass (was 267; +17). All six fidelity checks green (6a: 12 citations, 6b: 10 axioms).

## [2026-07-16] - v2.7.0 "Trajan" — verdict binding (D1) + integration fact (D2/D8b)

Codename **Trajan**. Implements PROP-045 and PROP-046 — the two architectural
fob-admin defects where the framework asserted something was fine when it wasn't.

### Fixed
- **D1 — gate verdicts were forgeable (PROP-045).** `recordGateVerdict` trusted a
  caller-supplied `role` string, so one line forged any gate without a Sarah
  sub-agent ever running — collapsing PROP-035's core "holds even if the
  orchestrator errs" claim. Verdicts now bind to a **completed gate-role dispatch**
  cited by `dispatchId`; the role is **derived from the dispatch record**, not
  trusted. A forged verdict must now forge a whole dispatch, not a string. Legacy
  unbound `role` verdicts are accepted for one release with a `VERDICT_LEGACY_UNBOUND`
  audit flag. AX-03 restated to match what it now guarantees. `guard-cli verdict`
  gains `--dispatch`.
- **D2/D8b — the framework certified browser-broken products VERIFIED (PROP-046).**
  P5 checked six component-level facts; nothing ran the integrated system, and the
  contracts gate compared route strings, not payloads (a producer/consumer agreed on
  all 25 URLs and disagreed on nearly every field — every booking rendered blank).
  - **`integration`** is now a STRICT P5 fact: start the real system, drive one
    requirement across the seam, assert the response against the contract shape.
    Un-runnable stacks record it `WAIVED (sponsor-authorized)` with an audit entry —
    never a silent skip.
  - **`contracts.js` fails closed (D8):** a consumer evaluated to zero usage is
    flagged `consumer-no-usage` instead of passing vacuously (the broken-extractor
    signature). `kind:'api'` contract members MUST be field-level (`Booking.partySize`);
    `detectDrift` already compares arbitrary member strings, so no comparison-code
    change is needed — only that extraction emit fields.
  - `executability`'s component-only scope is documented (not renamed) in ROME-STD-GATE.

### Honest limits
- PROP-045 raises forgery cost from one line to a fabricated dispatch+return; a fully
  dishonest orchestrator still needs an out-of-process transcript check (scoped as a
  non-goal, pairs with D18). AX-03 says so.
- PROP-046 Part B is doc-level: the framework now *requires* field-level members and
  fails closed on empty extraction, but emitting field members is the generator's job.

### Verify
- Tests: 267 pass (was 256; +11). All six fidelity checks green.

## [2026-07-16] - v2.6.0 "Nerva" — fob-admin defect fixes (cheap tier: D6, D7, D17)

Codename **Nerva** — restorer of stability. Fixes three silent-corruption defects
found in the fob-admin Module-1 live run (`FRAMEWORK-DEFECTS-2026-07-15.md`),
verified still live against v2.5.0 before fixing. All three failed *silently* —
green checks over broken state.

### Fixed
- **D17 — traceability and matrix disagreed on what counts as "code".**
  `checkTraceability` counted only `implements`; `buildMatrix` counted
  `implements`+`enforces`. A control-type requirement satisfied via `enforces`
  (e.g. "the API MUST reject non-owners") passed `matrix` STRICT and failed
  `traceability` requireTest on identical edges — the phase both satisfied and
  failed its own P5 preconditions. Extracted the verb set to a single
  `lifecycle.js#CODE_SATISFIES` constant now read by both checks **and** by
  `axioms.js#checkP5NoNewRequirements` (AX-15) — which had the same bug,
  introduced in v2.5.0. They can no longer drift.
- **D6 — a valid return could not close its own dispatch.** `processReturn`
  matches the RUNNING dispatch by `ret.agent`, but `validateReturn` never
  required `agent`, so a schema-valid return left its dispatch RUNNING forever
  (8 phantom dispatches on the live run). `agent` is now required and named in
  the return contract; an unmatched return emits a `RETURN_UNMATCHED` audit event
  instead of silently no-op'ing.
- **D7 — `testManifest` was invented, unvalidated, unmerged, misnamed.**
  `processReturn` never merged it (so `checkTestAdequacy` saw nothing and reported
  "no tests" for every requirement) and its key disagreed with `traceabilityEdges`.
  Now a first-class part of the return: validated by `validateReturn`, merged into
  `state.testManifest`, keyed by `req` (canonical, matching edges; `requirement`
  accepted as a legacy alias).

### Added
- `state.testManifest[]` (additive; old states default to `[]` — no schema break).
- 11 regression tests (verification + subagent suites) pinning D6/D7/D17.

### Not addressed (still open, need proposals + design input)
Per the sponsor's "cheap tier only" scope. The architectural defects remain:
D1 (gate verdicts are forgeable — not bound to a real Sarah dispatch; note this
bounds what v2.5.0's AX-03 actually guarantees), D2/D8b (no integration or
payload-schema check — the framework certifies browser-broken products VERIFIED),
D3/D4/D16 (input reliability never assessed), D5 (Clara role contradiction),
D15 (no first-class increments), and the D8/D9/D11/D12/D18 foot-guns. The report's
thesis stands: ROME checks internal consistency, not correspondence to reality.

### Verify
- Tests: 256 pass (was 245; +11). All six fidelity checks green.

## [2026-07-16] - v2.5.0 "Titus" — axiom enforcement (ONT-001 ASSERTED tier → CHECKED)

Codename **Titus** — Vespasian's successor. Implements PROP-044: empties the
ontology's ASSERTED tier and makes the ENFORCED tier self-auditing.

### Added
- **`axioms.js`** — five CHECKED axiom functions promoting ROME-AX-12..16 out of
  ASSERTED (pure functions over state, `guard.js` style):
  - AX-12 one Role per Instance (`dispatch[]`),
  - AX-13 role-level separation of duties — a producing Role does not also hold
    gate authority in the same phase (sponsor OQ-2: role-level, not instance),
  - AX-14 orchestrator-only spawn (`dispatch[].spawnedBy`),
  - AX-15 P5 introduces no requirement absent upstream (traceability edges),
  - AX-16 no silent recovery — no phase completes over a non-terminal blocker
    (sponsor OQ-1: CHECKED, not ENFORCED).
- **`tests/axioms.test.cjs`** (22 tests) — Part A maps one violation test to each
  ENFORCED axiom (AX-01..08), tagged by ID; Part B covers AX-12..16.
- **`guard-cli.cjs axioms <state.json>`** — reports CHECKED-axiom violations
  without blocking (they are detect-after-the-fact, not gate preconditions).
- **Fidelity check 6b** — asserts every ENFORCED axiom keeps a tagged violation
  test. With 6a (citation existence) this closes the "function exists but no
  longer enforces" gap PROP-043 had left open (its OQ-2 tail). Verified: 6b fails
  when a tag is removed.

### Changed
- **`recordDispatch`** gains an additive `spawnedBy` field (defaults to the
  orchestrator role) — the only new state AX-14 needs. No schema break.
- **ROME-ONT-001 → v1.1**: AX-12..16 moved to the CHECKED tier with per-axiom
  scope limits stated inline; ASSERTED tier now empty; AX-11 deepened to cover 6b.
- **activity-log-format.md**: `role` documented as canonical; `robot` retained as
  a **backward-compatible legacy alias** (sponsor OQ-3: alias, not hard rename).
  Existing `robot:` entries and the 103 agent-mode examples remain valid as
  aliases and may migrate to `role:` opportunistically — no mass rename, no break.

### Notes
- All three PROP-044 parts are additive → single MINOR release, no v3.0.0 split.
- Tests: 245 pass (was 223; +22). Fidelity: all six checks green.

## [2026-07-16] - v2.4.1 "Vespasian" — terminology drift cleanup

PATCH. Documentation corrections + fidelity-script fix; no functional change.

### Fixed
- **Deprecated `Layer` terminology drift** (fidelity check 3, long-standing WARN).
  The term was retired in favour of `Capability`, but survived in four places:
  `activity-log-format.md` (`layer`/`layer:database` field → `capability`),
  `document-taxonomy.md` (a fixed Layer/Robot→Database/Backend/Frontend table →
  illustrative Capability/Role rows), `terminology-management.md` (listed `Layer`
  as current → marked deprecated), and three P4/P5 agent-mode log examples
  (`layer:frontend`/`layer:backend` → `capability:ui-app`/`capability:api`) that
  would otherwise propagate the dead syntax into real project logs at runtime.
- **Fidelity check 3 sharpened.** It matched the bare word `Layer`, firing on
  ordinary architectural English ("system layers") and on the deprecation notes
  themselves. Now matches only the deprecated value syntax `layer:database|backend|frontend`.
  Verified it still catches a reintroduced `layer:` and no longer false-positives.
  Full fidelity run is now green on all six checks.

### Known drift (flagged, not fixed — needs a proposal)
- The activity-log format defines a **`robot` field** (`robot:ashok`), used 58×
  in the spec and 103× across agent modes. This is internally consistent but
  inconsistent with the lexicon's retirement of "Robot" → Role/Instance. Renaming
  it (`robot:` → `role:`) is a functional format migration touching what agents
  emit and what parsers read — out of scope for a patch. Candidate for a future
  proposal alongside the PROP-044 enforcement work.

## [2026-07-15] - v2.4.0 "Vespasian" — ontology, axiom set, and verified provenance

Codename **Vespasian** — restorer of order after a chaotic interval. Nero skipped, as
Caligula was before him. This release makes the framework's invariants explicit and,
for the first time, mechanically checkable.

### Added
- **Ontology & Axiom Set (ROME-ONT-001, PROP-043)**: new foundation document defining
  the entity set (12), the relation set with cardinalities (10), and a numbered axiom
  set (16). Each axiom carries enforcement provenance — `ENFORCED` (deterministic code
  refuses the violation), `CHECKED` (a script detects it after the fact), or `ASSERTED`
  (intent only, explicitly *not* a guarantee). Standards, gates, and reviews can now
  cite `ROME-AX-###` instead of restating prose. The `ASSERTED` rows are the enforcement
  backlog.
- **Fidelity check 6 — axiom provenance (ROME-AX-11)**: every `<module>.js#<function>`
  cited by an axiom must exist; the check fails on renames and deletions. Verified
  against a deliberate rename. This is the answer to PROP-043 OQ2, taken now rather
  than deferred: an unverified `ENFORCED` claim reads as a guarantee while decaying
  silently.

### Changed
- **ROME-LEX-001 → v1.1** (companion fix, PROP-043 §P3). The phase table claimed P0–P5
  with a gate at every boundary; the implemented model is P0 (ungated) → P0.5 → P1 → P2
  → P3 → P3.5 → P4 → P5, rebuilt from `lifecycle.js` with gate and optional columns.
  "Robot" re-labeled a retired legacy alias → Role/Instance per ROME-STD-AGENT-ROLES;
  Role and Instance added. Logging Trigger repointed from the retired ROME-PROC-005 to
  ROME-GOV-008. Revision log added — the document had none since initial issue,
  contrary to ROME-GOV-001. Term definitions otherwise unchanged.
- **UID registry → v4.2**: added the ONT type code, registered ROME-ONT-001, and noted
  ROME-ENT/REL/AX as sub-document patterns that take no UID of their own.

### Fixed
- **ROME-STD-GATE → v1.1**: the §3 `requires` table had drifted from `lifecycle.js`.
  P2 requires `sponsorOq`, P3/P3.5 require `matrix`, and P5 requires `matrix` as a
  sixth fact — all landed with PROP-041/042 in v2.3.0 without the standard following.
  `matrix` and `sponsorOq` were named by the table but never defined; now defined.
  §3 rule 8 had been added in v2.1.0 with no revision entry; logged retrospectively.
  `lifecycle.js` (`PHASES[].requires`) named authoritative to stop the table drifting
  again. Found by verifying PROP-043's axiom provenance against the code, and fixed
  first — an ontology built on a drifted standard institutionalizes the drift.

### Note on PROP-043 as drafted
Implementation verified all eight `ENFORCED` claims against the code. Three did not
survive contact and were corrected before issue: AX-06 asserted "phases cannot be
skipped", which ROME does not guarantee (`resolveRouting` rejects reordering but
permits omitting optional phases by design — intent routing, PROP-036); the
`guard.js r1..r8` citations referenced markers that do not exist, against a numbering
that conflicts with the standard's; and AX-08's fact table inherited the STD-GATE
staleness above. See the proposal's revision log for detail.

## [2026-07-15] - v2.3.0 "Claudius" — link-level + artifact-graph traceability

Codename **Claudius** — the emperor known for compiling the records; a traceability release.

### Added
- **Artifact-graph traceability (PROP-042)**: requirements and artifacts are now both
  first-class nodes in a bipartite graph with typed, directed edges. Sub-agents return
  `traceabilityEdges[]`; `processReturn` upserts them on natural key
  `(req, artifactId, satisfiesHow)` — latest assertion wins, no duplicate accumulation.
  Canonical artifact id is `component:artifactId`, so two components may define
  identically named artifacts without collision. A `byArtifact` reverse index (rebuilt
  by `rebuildIndexes()`) backs `computeImpact()` and `guard-cli.cjs trace`. Three-level
  coverage: declared / linked (P3 WARN) / implemented (P5 entry). Renames update `path`
  metadata only and leave the canonical id and its edges intact.
- **Link-level traceability matrix (PROP-041 Part A)**: `buildMatrix()` projects located
  edges into per-requirement design/code/tests buckets. Granularity is section anchors
  at P3 (stable across prose edits), line-level at P5. Enforcement is phased —
  WARN-only at P3, STRICT at P5.
- **Sponsor-OQ gating (PROP-041 Part B)**: `state.oq` tracks open questions from Talib's
  P2 return. No new gate verdict — a gate APPROVEs with `provisional: true` plus a
  `deferrals[]` ledger, and a deferral is valid ONLY with explicit `sponsorAuthorized: true`.
  `resolveDeferral()` clears the provisional flag once answered.

### Changed
- `traceability-standard.md` rewritten around the edge store, coverage levels, and matrix.
- Agent modes updated to emit edges: talib P2, clara/pma P3, ashok/charlie/reena P5,
  sarah QA-validator.
- `state.traceability.deltas[]` retained as a legacy flat list for backward compat
  during the PROP-042 transition.

### Docs
- Added GETTING-STARTED.md — newbie walkthrough (PRD → app).

## [2026-06-19] - v2.2.0 "Tiberius" — vendoring + skill/expert dedup

### Added
- **Per-project framework vendoring**: rome-start copies a frozen framework snapshot
  into <projectDir>/.rome/ by default (--no-vendor to skip) and records provenance
  {version, commit, vendored} in state.json. Each project is self-contained and
  reproducible as the framework evolves.

### Changed
- **Skill/Expert dedup**: removed 9 Flutter knowledge-as-skills from charlie (covered
  by Experts/expert_flutter, injected via experts.js); kept the action skills
  generate-ui-screens/components + an expertPacks reference. agent-roles-standard §3b
  documents the rule: knowledge → expert pack, never a skill.
- Fixed a pre-existing JSON error in charlie plugin.json; dropped retired iterm2-terminal.

## [2026-06-19] - v2.1.0 "Augustus" — Enforcement hardening + tree cleanup

Codename **Augustus** (the founder) — the foundational sub-agent architecture line.

### Fixed
- **Guard now requires mechanical evidence, not just a verdict** (PROP-035 §3.5
  hardening). Each phase declares `requires`; the guard refuses to advance unless
  every required fact (executability, contracts, secrets, traceability, MVP
  test-adequacy, AORDL) is recorded AND passing in `state.verification`. An LLM
  gate role can no longer APPROVE without the checks having run. New `verification.js`
  + `driver` VERIFY step. Traceability is always-enforced (iterative safety);
  test-adequacy follows the MVP rule (only declared Outcomes/Errors must be tested).

### Added
- Per-role **recommended-model** guidance in `agent-roles-standard.md` (Opus on
  Roma/Sarah/PMA; Sonnet producers; Haiku intake/scaffold).

### Removed (cleanup)
- `ROME_tools/` (gutted in cutover), `PLUGINS/` (Flutter skills now in `Experts/`),
  `GENERATION-PLUGINS-MANIFEST.md` + `PLUGIN-MANIFEST.md` (retired phase-plugin model),
  and the M2/M3/037 proof scratch dirs (results preserved in
  `ROME_framework_maintenance/reviews/`). Top-level tree is now: ROME, Experts,
  ROME_framework_maintenance, ROME_architect, testapps, test-project + current docs.

### Tests
- 154 orchestrator + 45 lib, all green.

## [2026-06-19] - v2.0.0 — Single-Session Sub-Agent Orchestration (ROME-PROP-035..040)

Major re-architecture: from human-switched multi-session "robots" to a single
**orchestrator session that drives native sub-agents**, with deterministic
enforcement. **BREAKING.**

### Added
- **Orchestrator core** (`rome-core/orchestrator/`): `state.js` (state.json = source of truth), `guard.js`/`guard-cli.cjs` (deterministic phase-advance enforcement — self-approval structurally impossible), `subagent.js` (role→sub-agent loader + structured-return contract), `lifecycle.js`, `driver.js`, `rome-start.cjs` (project entry point).
- `topology.js` (PROP-038 DAG fan-out), `executability.js` (PROP-039 build/verify/self-heal), `contracts.js` (PROP-039 drift), `routing.js` (PROP-036 intent routing), `budget.js`/`impact.js`/`experts.js`/`security.js` (PROP-040), `visualize.js` (PROP-037 Mermaid).
- Framework **standards** (`rome-core/docs/standards/`): aordl, agent-roles, traceability, gate-decision, security. Repaired the AORDL validator (was non-runnable).
- New **Surveyor** role (PROP-036 intake) and **Charlie P3.5** prototype mode (PROP-037).
- ~190 automated tests; live end-to-end proofs (M2 design triad, M3 parallel build, 036 intake, 037 prototype).

### Changed
- `robot-plugins/` → **`agents/`**. Roma rewritten (v5.0) as the lifecycle driver. Activity-log demoted to audit-only.

### Removed
- All emulation machinery: `rome-p5-generation/`, the 6 phase-plugin shells (`rome-p0..p4`, `rome-qa`), the custom skill runtime (`SkillInvoker`/`SkillRegistry`), `p5-hybrid` orchestrator, `ActivityLogCoordinator`, per-robot `add-mcps-v4.sh`, log-enforcement hooks, stale `*-plugins-complete.json` manifests (~5,600 lines).

### Decisions
- D1 native skills · D2 state.json source of truth · D3 consolidated MCP set · D4 PROP-034 first · Path-A operation (live session, no SDK runner).

## [2026-01-28] - Robot Plugins Architecture (ROME-PROP-019)

### Implemented
- **Robot Plugins Directory Structure**
  - Created `/ROME/robot-plugins/` with 10 robot subdirectories
  - Each robot contains: `ROBOT.md` (identity), `.claude-plugin/plugin.json` (metadata), `modes/` (phase-specific behavior)
  - Robots: bootstrap, talib, roma, pma, clara, lucien, ashok, reena, charlie, sarah

- **Robot Identity Separation**
  - **bootstrap**: P0 bootup robot with `modes/P0-bootup.md`
  - **talib**: Multi-phase robot (P1-aordl, P2-analysis) - single ROBOT.md replaces duplicate agent definitions
  - **roma**: Phase-agnostic orchestrator across all phases
  - **pma**: P3 design architect
  - **clara**: P3 UX designer
  - **lucien**: P4 configuration specialist
  - **ashok**: P5 backend engineer
  - **reena**: P5 frontend engineer
  - **charlie**: P5 integration engineer
  - **sarah**: Phase-agnostic QA validator

- **Phase Plugin Updates**
  - Updated 8 phase `plugin.json` files (rome-p0-bootup through rome-qa, rome-core)
  - Removed `agents` array from `provides` section
  - Added robot dependencies to `dependencies` section
  - Added `requires.robots` array with mode specifications
  - Removed agent exports from `exports` section

- **Documentation Updates**
  - **USER-GUIDE.md**: Updated all robot locations to `robot-plugins/{robot}/ROBOT.md`
  - Added mode information in parentheses for clarity
  - Updated typical session flow examples with new paths
  - Changed terminology from "agent" to "robot" throughout

### Rationale
- **Eliminates Duplication**: Talib previously existed in 2 locations with 2 separate Agent UIDs (`rome-p1-aordl:talib`, `rome-p2-analysis:talib`)
- **Single Source of Truth**: Each robot now defined once with phase-specific modes
- **Clear Separation of Concerns**:
  - Robot plugins define WHO (identity, role, capabilities)
  - Phase plugins define WHAT (skills, commands, phase logic)
  - Mode files define HOW (phase-specific behavior overlays)
- **Scalability**: Adding new phase for existing robot only requires new mode file
- **Framework Intent Alignment**: USER-GUIDE.md documented "Talib (P1 mode)" and "Talib (P2 mode)" - architecture now matches

### Architecture Transformation

**Before (Phase-Embedded Agents):**
```
/ROME/
  rome-p1-aordl/
    agents/talib/AGENT.md         # Agent UID: rome-p1-aordl:talib
  rome-p2-analysis/
    agents/talib/AGENT.md         # Agent UID: rome-p2-analysis:talib (DUPLICATE)
  rome-p3-design/
    agents/pma/AGENT.md
    agents/clara/AGENT.md
```

**After (Robot Plugins):**
```
/ROME/
  robot-plugins/
    talib/
      ROBOT.md                    # Robot UID: talib (SINGLE SOURCE)
      .claude-plugin/plugin.json
      modes/
        P1-aordl.md              # Phase-specific behavior
        P2-analysis.md           # Phase-specific behavior
    pma/
      ROBOT.md
      .claude-plugin/plugin.json
    clara/
      ROBOT.md
      .claude-plugin/plugin.json

  rome-p1-aordl/
    .claude-plugin/plugin.json    # References: robot-plugins/talib (P1 mode)
    skills/                       # Phase owns skills

  rome-p2-analysis/
    .claude-plugin/plugin.json    # References: robot-plugins/talib (P2 mode)
    skills/
```

### Pattern Changes

```json
// OLD: Phase plugin.json (rome-p1-aordl)
{
  "provides": {
    "agents": ["talib"],
    "skills": [...]
  },
  "dependencies": {
    "rome-core": "^1.0.0"
  },
  "exports": {
    "agents/talib/AGENT.md": "Talib agent for AORDL",
    "skills/...": "..."
  }
}

// NEW: Phase plugin.json (rome-p1-aordl)
{
  "provides": {
    "skills": [...]
  },
  "dependencies": {
    "rome-core": "^1.0.0",
    "robot-plugins/talib": "^1.0.0"
  },
  "requires": {
    "robots": [
      {
        "name": "talib",
        "mode": "P1-aordl",
        "source": "robot-plugins/talib"
      }
    ]
  },
  "exports": {
    "skills/...": "..."
  }
}
```

### Impact
- **All Phases**: Robot identity now centralized in robot-plugins directory
- **Talib (P1/P2)**: Single robot definition replaces duplicate agent definitions
- **USER-GUIDE.md**: All paths updated from `agents/{robot}/AGENT.md` to `robot-plugins/{robot}/ROBOT.md`
- **Plugin Dependencies**: Phase plugins explicitly declare robot dependencies with mode specifications
- **Developer Experience**: Clear separation between robot identity (WHO) and phase behavior (HOW)
- **Discoverability**: `ls robot-plugins/` shows all available robots, `ls robot-plugins/talib/modes/` shows robot's phase capabilities

### Implementation Statistics
- **Files Created**: 23 files (10 ROBOT.md, 10 plugin.json, 1 P0-bootup.md mode file, 1 proposal, 1 proposal update)
- **Files Modified**: 9 files (8 phase plugin.json, 1 USER-GUIDE.md)
- **Total Changes**: 68 files changed, +2962 lines, -25835 lines
- **Commits**: 3 commits (implementation, proposal marking, documentation fix)
  - 982b614: feat(architecture): implement robot-plugins architecture (ROME-PROP-019)
  - 7d260c5: docs(proposal): mark ROME-PROP-019 as implemented
  - d0c4e3a: fix(docs): complete USER-GUIDE.md migration to robot-plugins

### Success Criteria Met
✓ Talib exists in ONE location: `robot-plugins/talib/ROBOT.md`
✓ Talib P1 mode activates via rome-p1-aordl plugin reference
✓ Talib P2 mode activates via rome-p2-analysis plugin reference
✓ No duplication of robot identity metadata
✓ Phase plugins declare robot dependencies explicitly
✓ USER-GUIDE.md structure matches actual architecture
✓ All 10 robots migrated to robot-plugins

### Related Documents
- ROME-PROP-019: Robot Plugins Architecture Proposal
- ROME-DEF-001: Framework Analyst & Architect Role Definition
- USER-GUIDE.md: Framework user documentation

### Known Limitations
- Mode files only created for Bootstrap (`modes/P0-bootup.md`)
- Talib P1-aordl.md and P2-analysis.md mode files not yet created (procedural logic remains in phase plugin AGENT.md files)
- Other robots rely on phase plugin AGENT.md files for detailed procedures
- Future work: Extract phase-specific procedures from AGENT.md to mode files

---

## [2025-12-30] - Project-Level MCP Configuration & Activity Log Server Update (ROME-PROP-014)

### Implemented
- **Project-Level MCP Configuration**
  - Created `.mcp.json` template in `robot-templates/` for project-level MCP server configuration
  - Updated `ignite-rome.sh` to initialize `.mcp.json` during bootstrap
  - All robot templates maintain `addmcp.sh` symlink for MCP server setup

- **Activity Log Server Migration**
  - Updated from `activity-log` (MongoDB) to `activity-log-file` (file-based) v2.0.0
  - **ROME-PHASE-001 v1.2**: P00-bootup operations-guidelines.md
    - Updated MCP server reference to `activity-log-file`
    - Changed validation tool from `list_available_databases` to `get_statistics`
    - Updated exit criteria: database → file initialization
    - Updated outputs table: MongoDB reference → file path
    - Added `.mcp.json` initialization to project structure
  - **ROME-PROC-005 v2.0**: Activity Logging Protocol (breaking change)
    - Updated dependencies from database-backed to file-backed system
    - Replaced "Database Discovery" section with "File System Architecture"
    - Documented event log (`ARTIFACTS/activity-log.txt`) and state index (`ARTIFACTS/activity-state.yaml`)
    - Clarified MCP server name as `activity-log-file` throughout

- **Bootstrap Script Enhancement**
  - Added `.mcp.json` template copy step to `ignite-rome.sh`
  - Added MCP configuration note to completion message

### Rationale
- **Standardized MCP Configuration**: Project-level `.mcp.json` eliminates per-robot MCP setup confusion
- **Simplified Bootstrap**: Single initialization point for all MCP servers
- **Updated References**: Removed stale MongoDB references, aligned with current file-based system
- **Breaking Change**: activity-log-file v2.0.0 uses different tools than MongoDB version

### Tool Changes
```javascript
// Validation (operations-guidelines.md)
OLD: mcp__activity-log__list_available_databases
NEW: mcp__activity-log__get_statistics

// Storage Location
OLD: MongoDB database: rome_[project_name]
NEW: File: ARTIFACTS/activity-log.txt
```

### Architecture
**Before:**
- No standardized `.mcp.json` initialization
- MCP servers configured ad-hoc per robot
- Documentation referenced obsolete MongoDB system

**After:**
- `.mcp.json` template created during bootstrap
- Single project-level MCP configuration
- Documentation aligned with file-based activity-log-file v2.0.0

### Impact
- **P00-bootup**: Bootstrap now initializes `.mcp.json` automatically
- **All Phases**: Updated references to activity-log-file MCP server
- **Documentation**: Removed all stale database references
- **Developer Experience**: Clear guidance on MCP server configuration

### Related Documents
- ROME-PROP-014: MCP Configuration and Activity Log Migration Proposal
- ROME-PHASE-001 v1.2: P00-bootup Operations Guidelines
- ROME-PROC-005 v2.0: Activity Logging Protocol

---

## [2025-12-18] - Event Log Activity Tracking System (ROME-PROP-007)

### Implemented
- **All 10 Robot Templates → v2.0**: Complete migration to event log system
  - **ROME-ROBOT-001 v2.0**: Bootstrap - Project initialization with event log
  - **ROME-ROBOT-002 v4.0**: Talib - Analysis phase (P1-P2)
  - **ROME-ROBOT-003 v2.0**: PMA - Design phase (P3)
  - **ROME-ROBOT-004 v2.0**: Roma - Orchestrator across all phases
  - **ROME-ROBOT-005 v2.0**: Sarah - QA gates (P2-P5)
  - **ROME-ROBOT-006 v2.0**: Clara - UX design (P3)
  - **ROME-ROBOT-007 v2.0**: Charlie - Frontend generation (P5)
  - **ROME-ROBOT-008 v2.0**: Reena - Backend generation (P5)
  - **ROME-ROBOT-009 v2.0**: Lucien - DevOps configuration (P4)
  - **ROME-ROBOT-010 v2.0**: Ashok - Database generation (P5)

- **Activity Logging Protocol v2.0** (ROME-PROC-005)
  - Replaced `update_entry()` with `append()` pattern
  - Replaced `add_entry()` with `append({type, id, attributes})`
  - Replaced `find_by_*()` queries with `query()` and direct YAML reads
  - Field renames: `startDate→started`, `completionDate→completed`, `createdDate→created`
  - Type capitalization: `"feature"→"FEATURE"`, `"blocker"→"BLOCKER"`
  - Added mandatory `robot` identifier to all events

- **Event Log Format Specification** (ROME-GOV-008)
  - Pipe-delimited format: `TIMESTAMP | TYPE | ID | ATTRIBUTES`
  - Auto-generated state index: `ARTIFACTS/activity-state.yaml`
  - Support for PHASE, FEATURE, STORY, BLOCKER, AMENDMENT event types

- **MCP Server Implementation**: Complete Dart implementation
  - `append({type, id, attributes})` - Write events to log
  - `rebuild_state()` - Regenerate state index from log
  - `query({filters})` - Query current state
  - `get_history({id})` - Get event history for specific ID
  - `get_statistics()` - Get activity statistics

- **Migration Guide** (ROME-MIG-001)
  - 7-step procedure for MongoDB → Event log migration
  - Complete rollback procedures (immediate and gradual)
  - Troubleshooting guide with 6 common issues

- **ROME-GOV-002 v2.5**: UID Registry
  - Added MIG type code for migration documents
  - Registered ROME-MIG-001

### Rationale
- **Eliminates MongoDB dependency**: No database setup required for new projects
- **40x faster writes**: 1-5ms vs 50-200ms (MongoDB)
- **5-20x faster reads**: Direct file access vs database queries
- **Git-trackable**: Text-based event log enables version control
- **Complete audit trail**: Append-only log preserves full history
- **Zero connection overhead**: No database connections or connection pooling
- **Portable projects**: Just copy directory, no database export/import

### Pattern Changes
```javascript
// OLD: MongoDB update pattern
mcp__activity-log__update_entry(
  id: "PHASE-1",
  updates: {status: "IN_PROGRESS", startDate: "2025-12-18T10:00:00Z"}
)

// NEW: Append event pattern
mcp__activity-log__append({
  type: "PHASE",
  id: "PHASE-1",
  attributes: {
    status: "IN_PROGRESS",
    robot: "talib",
    started: "2025-12-18T10:00:00Z"
  }
})

// OLD: MongoDB query pattern
mcp__activity-log__find_by_status("BLOCKED")

// NEW: Query state or direct YAML read
mcp__activity-log__query({status: "BLOCKED"})
// OR
const state = Read("ARTIFACTS/activity-state.yaml")
const blocked = state.by_status.BLOCKED
```

### Architecture Transformation
**Before (MongoDB):**
- Database dependency required
- Point-in-time state only
- Complex queries needed
- 100-500ms connection time
- Binary format (not git-trackable)

**After (Event Log):**
- No database needed
- Complete audit trail
- Simple file reads
- 0ms connection time
- Text format (git-trackable)

### Performance Improvements
| Metric | MongoDB | Event Log | Improvement |
|--------|---------|-----------|-------------|
| Write Speed | 50-200ms | 1-5ms | **40x faster** |
| Read Speed | 20-100ms | 1-20ms | **5-20x faster** |
| Connection | 100-500ms | 0ms | **instant** |
| Git Tracking | No | Yes | **+version control** |

### Impact
- **All Phases (P0-P5)**: All robots now use consistent event log pattern
- **New Projects**: No MongoDB setup required - Bootstrap v2.0 creates event log automatically
- **Existing Projects**: Can migrate using ROME-MIG-001 (7-step process with rollback)
- **Performance**: 40x faster writes, 5-20x faster reads
- **DevOps**: Simpler deployment (no database infrastructure)
- **Version Control**: Full project history in git including activity tracking

### Related Documents
- ROME-PROP-007: Event Log Activity Tracking Proposal
- ROME-PROP-007-IMPL: Implementation Plan
- ROME-PROP-007-100-PERCENT-COMPLETE: Final completion report
- ROME-MIG-001: MongoDB to Event Log Migration Guide
- ROME-PROC-005: Activity Logging Protocol v2.0
- ROME-GOV-008: Activity Log Format Specification

### Implementation Statistics
- **Files Created**: 22 (MCP server, documentation, guides)
- **Files Modified**: 14 (10 robots + 4 governance docs)
- **Total Edits**: ~111 edits across all robot templates
- **Implementation Time**: ~8 hours (across 2 sessions)
- **Status**: 100% COMPLETE - PRODUCTION READY

---

## [2025-12-18] - Story ID Semantic Correction (ROME-PROP-005)

### Implemented
- **ROME-LEX-001 v1.1**: Added Work Decomposition section
  - Defined Epic, Feature, Story hierarchy (Epic > Feature > Story)
  - Story ID pattern: `STORY-[EPIC]-[FEAT]-[SEQ]-[LAYER]`
  - Added comprehensive hierarchy example
  - Updated alignment section with Agile/Scrum/SAFe/Jira terminology

- **ROME-PHASE-004 v2.1**: Updated Story ID pattern in actionlist schema
  - Changed from `STORY-###` to `STORY-[EPIC]-[FEAT]-[SEQ]-[LAYER]`

- **ROME-ROBOT-003 v1.6**: Updated PMA procedures
  - Added Step 12.1: Epic identification guidance
  - Updated actionlist schema with Epic field in features
  - Updated story ID pattern in robot assignment
  - Renumbered subsequent steps

### Rationale
- Aligns with Principle 8 (Terminological Integrity): standard domain language
- Corrects semantic inversion (Feature contained Epic in old pattern)
- Matches universal hierarchy: Epic (months) > Feature (weeks) > Story (hours)
- Compatible with Agile, Scrum, SAFe, Jira, Azure DevOps

### Pattern Change
```
OLD: STORY-[FEAT]-[EPIC]-[SEQ]-[LAYER]
     STORY-001-1-2-api (Feature 001, Epic 1, Story 2)

NEW: STORY-[EPIC]-[FEAT]-[SEQ]-[LAYER]
     STORY-001-001-2-api (Epic 001, Feature 001, Story 2)
```

### Impact
- **Phase P03 (Design)**: PMA uses new pattern for work breakdown
- **Phases P04/P05**: Robots reference new Story IDs
- **Zero migration cost**: Framework in draft, no production usage

### Related Documents
- ROME-PROP-005: Story ID Semantic Correction Proposal
- ROME-LEX-001: Lexicon
- ROME-PHASE-004: Phase 3 Design Operations Guidelines
- ROME-ROBOT-003: PMA Robot Definition

---

## [2025-12-18] - Design Artifact Conciseness (ROME-PROP-004)

### Implemented
- **ROME-PHASE-004 v2.0**: Phase 3 Design Operations Guidelines
  - Converted technology stack schema to declarative YAML format (70% size reduction)
  - Streamlined use case schema to concise action → response flow format (40% reduction)
  - Added API design schema with pattern references instead of full payload examples (80% reduction)
  - Removed justification requirements from Exit Criteria and Quality Gate 2
  - Maintained data dictionary completeness (single source of truth)

- **Artifact Templates Created**: `/ROME/life-cycle/P03-design/artifact-templates/`
  - `tech-stack-template.yaml`: Reference implementation of declarative tech stack
  - `use-case-template.md`: Concise use case format with examples
  - `api-design-template.md`: Pattern-based API design with format guidelines

- **ROME-ROBOT-003 v1.5**: PMA Robot Definition
  - Updated Step 5 (Tech Stack) to reference declarative YAML format
  - Updated Step 8 (API Design) to use concise pattern-based format
  - Updated Step 9 (Use Cases) to use action → response flow format
  - Added template file references for all artifacts
  - Updated Architecture Review template to remove "Alternatives Considered" column

- **ROME-ROBOT-006 v1.1**: Clara Robot Definition
  - Updated use case format reference to align with concise schema
  - Adjusted UI Requirements integration format

- **ROME-GOV-002 v2.0**: UID Registry
  - Added PROP type code for framework proposals
  - Registered ROME-PROP-001 through ROME-PROP-004

### Rationale
- Aligns with ROME-DEF-001 LLM optimization principle (terse, high-signal output)
- Reduces P03 document bloat by 40-60%
- Accelerates design phase completion by ~20%
- Eliminates justification/rationale requirements (context preserved in git history)
- No downstream impact: P04/P05 phases consume decisions only, not rationale

### Impact
- **Phase P03 (Design)**: Direct impact - PMA uses new schemas immediately
- **Phases P04/P05**: No impact - consume decisions, not rationale
- **Token Efficiency**: 40% reduction in LLM token consumption for design artifacts

### Related Documents
- ROME-PROP-004: Design Artifact Conciseness Proposal
- ROME-PHASE-004: Phase 3 Design Operations Guidelines
- ROME-ROBOT-003: PMA Robot Definition
- ROME-ROBOT-006: Clara Robot Definition
