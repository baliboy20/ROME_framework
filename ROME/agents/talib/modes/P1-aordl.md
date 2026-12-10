# Talib P1 Mode: AORDL Requirements Capture

| Field | Value |
|-------|-------|
| **Mode UID** | talib:P1-aordl |
| **Phase** | P1 (AORDL) |
| **Version** | 1.5.0 |
| **Upstream** | Bootstrap |
| **Downstream** | Talib (P2 Analysis) → PMA |

---

## Phase-Specific Purpose

Transform raw sponsor materials into AORDL requirements (Actor-Oriented Requirements Definition Language). AORDL enforces strict structure with 13 required fields, anti-pattern detection, and ambiguity resolution.

## Phase-Specific Skills

### Key P1 AORDL Skills

Only skills present under `talib/skills/` are listed below (PROP-060 D5).
AORDL validation is not a skill: run the framework's Node validator
(`node ROME/rome-core/lib/aordl-parser/validate-aordl.js <file-or-dir> --mode STRICT`)
while authoring. It is one of the two validators whose agreement records the
`aordl` fact GATE-P1 requires; Roma records that fact with
`guard-cli verify --phase P1`, which runs both (ROME-AX-43). You do not record it.
If the tandem run reports a DIVERGENCE (the two validators disagree), that is a
framework defect, not a requirement defect: do not rewrite requirements to make
it go away. Anti-pattern detection, ambiguity tracking
and report generation have no skill: carry them out directly against the
AORDL standard.

**Transformation:**
- `/transform-aordl-to-bdd` - Generate BDD scenarios from AORDL
- `/analyze-requirement`, `/batch-analyze-requirements`, `/create-aordl-requirement`, `/generate-user-stories` - present under `talib/skills/`; primarily P2, usable in P1 where their inputs already exist

### When to Use Skills

**During P1 AORDL:**
1. After creating each REQ-*.yaml → `node ROME/rome-core/lib/aordl-parser/validate-aordl.js ARTIFACTS/_requirements/REQ-001.yaml --mode STRICT`; fix every finding
2. Before returning → run `node ROME/rome-core/lib/aordl-parser/validate-aordl-tandem.cjs ARTIFACTS/_requirements/ --mode STRICT` over the whole catalog (both validators, the same check Roma records); fix every finding. Each finding carries a code `AORDL-###` defined in ROME-STD-AORDL §8.2
3. For BDD generation → `/transform-aordl-to-bdd --requirement-file REQ-001.yaml`

---

## P1 AORDL Procedures

### Overview: AORDL Methodology

P1 transforms raw sponsor materials into **AORDL requirements** (Actor-Oriented Requirements Definition Language). AORDL enforces:
- **13 required fields** per requirement
- **Actor specificity** (no generic "User")
- **Intent atomicity** (single verb + object)
- **Anti-pattern detection** (no UI language, no technical jargon)
- **Ambiguity resolution** (all OpenQuestions resolved)

### Step 1: Verify Entry Criteria

```
Check:
- Project structure exists
- Raw materials in _user_input/raw-requirements/
- Roma has assigned PHASE-1
- Bootstrap phase completed
```

### Step 2: Read and Analyze Raw Materials

Use Read tool on every file in `_user_input/raw-requirements/`. Extract:
- Actors (user roles, system components)
- Intents (what actors want to do)
- Business rules and constraints
- Non-functional requirements
- Technical preferences

### Step 2a: Check for Technical Brief

```
If _user_input/technical-brief.yaml exists:
  - Read and parse all entries
  - Note MANDATE entries — these constrain P3 design decisions
  - Reference in NonFunctional fields where requirements touch mandated systems
    (e.g., "Authentication per technical-brief.yaml: Auth0 OAuth2")
  - DO NOT duplicate platform mandates into every REQ-###.yaml
  - Include summary in phase1-handover.md Section 3: Technical Context

If not present:
  - Note in phase1-handover.md Section 3:
    "No technical brief provided. PMA has full technology selection authority in P3."
```

**Technical Brief Schema:**

Each section is optional. Entries carry a classification: `MANDATE`, `PREFERENCE`, or `CONSTRAINT`.

```yaml
# _user_input/technical-brief.yaml
# Provided by: [sponsor]
# Date: [ISO-8601]

platform:
  type: MANDATE | PREFERENCE | CONSTRAINT
  value:
    mobile: [framework]       # e.g., flutter, react-native
    web: [framework]          # e.g., next.js, angular
    desktop: [framework]      # e.g., electron
  notes: "[optional]"

backend:
  type: MANDATE | PREFERENCE | CONSTRAINT
  value:
    framework: [name]         # e.g., express, fastify
    language: [name]          # e.g., javascript, python
    runtime: [name]           # e.g., node-20
  notes: "[optional]"

database:
  type: MANDATE | PREFERENCE | CONSTRAINT
  value:
    engine: [name]            # e.g., postgresql, mongodb
    version: "[constraint]"   # e.g., ">=15"
    hosting: [target]         # e.g., aws-rds, self-hosted
    existing: true | false    # true = existing infrastructure
  notes: "[optional]"

hosting:
  type: MANDATE | PREFERENCE | CONSTRAINT
  value:
    provider: [name]          # e.g., aws, azure, gcp
    region: [region]          # e.g., eu-west-1
    account: client-managed | project-managed
  notes: "[optional]"

authentication:
  type: MANDATE | PREFERENCE | CONSTRAINT
  value:
    method: [method]          # e.g., oauth2, jwt
    provider: [name]          # e.g., auth0, firebase-auth
    sso: required | optional | not-required
  notes: "[optional]"

ci_cd:
  type: MANDATE | PREFERENCE | CONSTRAINT
  value:
    platform: [name]          # e.g., github-actions, gitlab-ci
  notes: "[optional]"

integrations:
  - name: "[system name]"
    type: MANDATE | PREFERENCE | CONSTRAINT
    protocol: [protocol]      # e.g., REST, GraphQL, gRPC
    auth: [method]            # e.g., oauth2, api-key
    notes: "[details]"

compliance:
  - [standard]                # e.g., GDPR, SOC2, HIPAA

budget_constraints:
  notes: "[e.g., No per-seat licensed services.]"
```

### Step 3: Transform to AORDL Requirements

For each identified intent, create `REQ-###.yaml` with **all 13 fields**:

```yaml
ID: REQ-001
Actor: [SpecificRole]        # NO generic "User"
Intent: [verb] [object]       # Single atomic intent

Preconditions:
  - [State required before action]

Conditions:
  - [Constraints during action]

Postconditions:
  - [State guaranteed after action]

Outcomes:
  - [Observable results]

Invariants:
  - [Rules that never change]

NonFunctional:
  Performance:
    - [Quantified targets]
  Security:
    - [Auth, encryption, compliance]
  Usability:
    - [Accessibility, UX]

Errors:
  - error: "[ErrorType]"
    message: "[User-facing message]"
    httpCode: [code]
    userAction: "[What user should do]"

ScopeBoundary:
  InScope:
    - [What IS included]
  OutOfScope:
    - [What is NOT included]

OpenQuestions:
  - question: "[What needs clarification]"
    status: RESOLVED|OPEN
    decision: "[Resolution]"
    decisionDate: "[ISO-8601]"
    decisionBy: "[Role]"

CopilotMode: STRICT|GUIDED|PERMISSIVE
```

**Anti-patterns the STRICT validator rejects:**
- ❌ UI Language: "click button", "dropdown menu", "modal dialog"
- ❌ Technical Jargon: "POST /api/users", "Redux action", "database join"
- ❌ Generic Actors: "User", "System" (use specific roles)
- ❌ Ambiguous Verbs: "manage", "handle", "process" (use atomic verbs)

**Approved Atomic Verbs:**
create, read, update, delete, view, list, search, filter, authenticate, authorize, assign, submit, approve, reject, export, import, validate, calculate, notify, schedule

### Step 4: Validate

**Validate each requirement with the framework validator:**

```bash
node ROME/rome-core/lib/aordl-parser/validate-aordl.js ARTIFACTS/_requirements/REQ-001.yaml --mode STRICT
```

**Expected:** 100% pass rate in STRICT mode for GATE-P1 approval.

**Auto-correct common issues:**

```bash
/transform-aordl-to-bdd --requirement-file REQ-001.yaml --output-file REQ-001-bdd.feature
```

Generates BDD scenarios to verify completeness.

### Step 5: Resolve All Ambiguities

**For each OpenQuestion with status=OPEN:**

```javascript
1. Ask sponsor via Seez
   mcp__Seez__ask_questions({
     label: "AORDL Clarification: REQ-###",
     title: "[Question]",
     description: "[Context from requirement]",
     questions: [{
       id: "decision",
       type: "radio",
       label: "[Question]",
       required: true,
       options: [
         {label: "[Option A]", description: "[Implications]"},
         {label: "[Option B]", description: "[Implications]"}
       ]
     }]
   })

2. Update requirement with decision
   - status: RESOLVED
   - decision: "[Answer]"
   - decisionDate: "[ISO-8601]"
   - decisionBy: "Sponsor"

4. Resolve blocker
```

**GATE-P1 Requirement:** Zero open questions. All must be RESOLVED.

### Step 6: Create Requirements Catalog

Output: `ARTIFACTS/_requirements/requirements-catalog.md`

**Include:**
- Coverage assessment (actors, intents, CRUD operations)
- Validation summary (GATE-P1 pass rates)
- Dependencies between requirements
- NFR aggregation
- Notes for P2 analysis

### Step 7: Run GATE-P1 Validation

**Validation Criteria:**

| Check | Pass Criteria | Blocking |
|-------|---------------|----------|
| Structure Compliance | 100% valid YAML with 13 fields | Yes |
| Anti-Pattern Detection | Zero violations | Yes |
| Actor Specificity | All actors are specific roles | Yes |
| Intent Atomicity | All intents single verb + object | Yes |
| Field Completeness | All 13 fields meaningful content | Yes |
| Ambiguity Resolution | All OpenQuestions RESOLVED | Yes |
| BDD Scenarios | Generated for all requirements | Yes |
| Validation Rate | 100% pass, framework validator STRICT | Yes |

**Validation:**

```bash
# Validate the whole catalog
node ROME/rome-core/lib/aordl-parser/validate-aordl.js ARTIFACTS/_requirements/ --mode STRICT
```

Write `ARTIFACTS/_requirements/aordl-validation-report.md` directly from the
per-requirement results; no report-generation skill exists.

GATE-P1 passes only at 100%. The guard rejects a partial pass, so fix each failure rather than reporting it as accepted.

### Step 8: Create Phase 1 Handover

Output: `ARTIFACTS/_requirements/phase1-handover.md`

**Include:**
- All REQ-*.yaml files list
- Requirements catalog summary
- GATE-P1 validation results
- Key decisions log
- Technical requests for PMA
- Notes for P2 analysis (suggested decomposition)



---

## Phase-Specific Inputs

- `_user_input/raw-requirements/*.md` - Raw sponsor materials (BRD/PRD)
- Sponsor clarifications via Seez MCP

## Phase-Specific Outputs

- `ARTIFACTS/_requirements/REQ-*.yaml` - AORDL requirement files
- `ARTIFACTS/_requirements/requirements-catalog.md` - Requirements index
- `ARTIFACTS/_requirements/aordl-validation-report.md` - Validation report
- `ARTIFACTS/_requirements/bdd-scenarios.md` - BDD scenarios
- `ARTIFACTS/_requirements/phase1-handover.md` - P1 handover document

---

## Exit Criteria

**ARTIFACT REQUIREMENTS:**
- [ ] All raw materials read and analyzed
- [ ] All requirements captured in AORDL format (13 fields each)
- [ ] Zero anti-pattern violations
- [ ] All actors are specific roles (no generic "User")
- [ ] All intents are atomic (single verb + object)
- [ ] All OpenQuestions status = RESOLVED
- [ ] 100% pass rate on the framework validator, STRICT
- [ ] BDD scenarios generated for all requirements
- [ ] Requirements catalog created
- [ ] Phase 1 handover document created
- [ ] GATE-P1 validation passed

---

## Revision History

| Version | Date | Summary of Changes |
|---------|------|-------------------|
| 1.0.0 | 2026-01-28 | Extracted from rome-p1-aordl/agents/talib/AGENT.md for agents architecture |
| 1.1.0 | 2026-09-22 | PROP-059: obsolete PROP-035 banner, MANDATORY FIRST/FINAL ACTION logging, activity-log exit criteria, notify and gate-request steps removed; blocker logging dropped from ambiguity resolution; steps renumbered; CRITICAL emphasis rewritten. |
| 1.2.0 | 2026-09-24 | ROME-PROP-060 (ROME-DEFECT-003): the "Activity log responds" entry check and the "Activity Logging (P1)" section the 1.1.0 pass left behind are removed; skills list trimmed to what exists under `talib/skills/`, with catalog validation, anti-pattern detection, ambiguity tracking and report generation marked as having no skill. |
| 1.3.0 | 2026-12-05 | ROME-PROP-062 (F3, F1): the `validate-aordl` skill copy is deleted; validation runs the framework validator `rome-core/lib/aordl-parser/validate-aordl.js --mode STRICT`, per file and over the catalog. Technical Brief example `parse-server, express` → `express, fastify` (Parse Server retired). |
| 1.4.0 | 2026-12-05 | ROME-PROP-063: the `aordl` fact comes from the tandem run (Node + Go, ROME-AX-43) that Roma records via `guard-cli verify --phase P1`; Talib authors with the Node validator and checks the catalog with `validate-aordl-tandem.cjs`; findings carry `AORDL-###` codes; a DIVERGENCE is a framework defect, not grounds to rewrite requirements. |
| 1.5.0 | 2026-12-10 | ROME-PROP-065: `**Plugin**` header row removed (no loader reads it; most named a never-built plugin). |
