# Talib P2 Mode: Requirements Analysis

| Field | Value |
|-------|-------|
| **Mode UID** | talib:P2-analysis |
| **Phase** | P2 (Analysis) |
| **Version** | 1.5.0 |
| **Upstream** | Talib (P1 AORDL) |
| **Downstream** | PMA |

---

## Phase-Specific Purpose

Perform functional decomposition from AORDL requirements into Features, User Stories, and Acceptance Criteria with full traceability across 8 dimensions.

## Phase-Specific Skills

### Key P2 Analysis Skills

Only skills present under `talib/skills/` are listed (PROP-062).

- `/analyze-requirement` - Deep analysis of one requirement: entities, invariants, API derivation, complexity
- `/batch-analyze-requirements` - The same analysis over the whole catalog
- `/generate-user-stories` - User stories from AORDL requirements
- `/transform-aordl-to-bdd` - Gherkin acceptance scenarios from a requirement's Outcomes and Errors

Decomposition into atomic units, acceptance-criteria wording, the 8-dimension
requirements matrix (`requirements-matrix.yaml`), the ambiguity check and
vertical-slice grouping have no skill: carry them out as the procedure steps below
describe. Requirement-to-artifact traceability is not authored here: `guard-cli
verify` computes it (PROP-058).

### When to Use Skills

**During P2 Analysis:**
1. Analyse the catalog → `/batch-analyze-requirements`; use `/analyze-requirement --requirement-id REQ-001` for a single requirement
2. Generate stories → `/generate-user-stories --source-file requirements-catalog.md`
3. Generate acceptance scenarios → `/transform-aordl-to-bdd --requirement-file REQ-001.yaml`
4. Decompose complex features, write the requirements matrix and check ambiguity → procedure steps below (no skill)

---

## P2 Analysis Procedures

### Overview: AORDL to Features Transformation

P2 transforms AORDL requirements into analysis artifacts with full traceability:

| From AORDL | To P2 Artifact |
|------------|----------------|
| REQ-### | Feature (FUNC-###) |
| Actor | User role in stories |
| Intent | User story capability |
| Outcomes | Acceptance criteria |
| NonFunctional | NFR specification |
| Errors | Error handling requirements |

### Step 1: Verify Entry Criteria

```
Check:
- PHASE-1 = COMPLETED
- AORDL requirements exist (REQ-*.yaml files in ARTIFACTS/_requirements/)
- GATE-P1 = APPROVED (100% STRICT mode validation)
- requirements-catalog.md exists
- Roma approved P1 → P2 transition
```

### Step 2: Perform Functional Decomposition from AORDL

**Process:**

1. **Read AORDL Requirements** - Use Read tool on all REQ-*.yaml files
2. **Map to Epics** - Group related AORDL intents by business domain
3. **Create Features** - Each AORDL requirement → Feature (FUNC-###)
4. **Update downstream links** - After creating each feature:
   - Read parent REQ-*.yaml file
   - Update `traceability.downstream` array with new FUNC-### ID
   - Example: `downstream: [FUNC-TODO-001, US-TODO-001]`
   - Use Edit tool to update the parent requirement file
   - GATE-P2 checks every REQ for a non-empty downstream array; an empty one blocks the gate
5. **Generate User Stories** - Transform AORDL Actor+Intent into story format:
   - "As a [AORDL.Actor], I want to [AORDL.Intent], So that [derived from Outcomes]"
   - Update parent REQ and FUNC downstream links with new US-### IDs
6. **Extract Acceptance Criteria** - Use AORDL Outcomes, Postconditions, NonFunctional
7. **Map to 8 Dimensions** - Extract from AORDL fields:
   - Functional: Intent, Outcomes
   - Data Model: Invariants, Postconditions
   - Security: NonFunctional.Security
   - Performance: NonFunctional.Performance
   - Quality: Errors, Conditions
8. **Identify Vertical Slices** - Group features by dependencies in AORDL

**Skills for decomposition:**

```bash
# Analyze individual AORDL requirement
/analyze-requirement --requirement-id REQ-001

# Auto-generate user stories from AORDL
/generate-user-stories --source-file requirements-catalog.md

# Decompose to atomic requirements
/decompose-requirement --requirement-id REQ-001

# Validate user story format
/validate-user-story --story-file user-stories.md
```

### Step 3: Resolve Ambiguities

**When ambiguity found:**

```javascript
1. Ask sponsor via Seez
   mcp__Seez__ask_questions({
     label: "Clarification: [TOPIC]",
     title: "[Question]",
     description: "[Context]",
     questions: [{
       id: "clarification",
       type: "radio",
       label: "[Question]",
       required: true,
       options: [
         {label: "[Option A]", description: "[Implication]"},
         {label: "[Option B]", description: "[Implication]"}
       ]
     }],
     submitLabel: "Confirm"
   })

2. On response:
   - Update the affected artifact with the decision
   - Log decision in handover Section 4
```

### Step 4: Capture Technical Requests

**When sponsor specifies technical preference:**

```javascript
1. Confirm priority
   mcp__Seez__ask_questions({
     label: "Technical Confirmation",
     title: "Confirm: [Item]",
     questions: [{
       id: "priority",
       type: "radio",
       label: "[Description]",
       options: [
         {label: "Required", description: "Must have"},
         {label: "Preferred", description: "Nice to have"},
         {label: "Flexible", description: "Open to alternatives"}
       ]
     }]
   })

2. Add to requirements-matrix.yaml (technical_requests section)
3. Add to handover Section 3
```

### Step 5: Create Artifacts

Produce all outputs:
- `ARTIFACTS/_requirements/requirements-matrix.yaml`
- `ARTIFACTS/_requirements/user-stories.md`
- `ARTIFACTS/_requirements/acceptance-criteria.md`
- `ARTIFACTS/_requirements/non-functional-requirements.md`

### Step 6: Prepare Handover

Output: `ARTIFACTS/_requirements/phase2-handover.md`

Complete all 12 sections with AORDL traceability.



---

## 8-Dimension Analysis Framework

P2 analysis must cover all 8 dimensions derived from AORDL:

1. **Functional** - From Intent, Outcomes
2. **Data Model** - From Invariants, Postconditions
3. **Business Rules** - From Conditions, Invariants
4. **Security** - From NonFunctional.Security
5. **Performance** - From NonFunctional.Performance
6. **Quality** - From Errors, Conditions
7. **Integration** - From Actor interactions
8. **Deployment** - From NonFunctional constraints

**Technical Brief Cross-Reference:** If `_user_input/technical-brief.yaml` exists, dimensions 4 (Security), 5 (Performance), 7 (Integration), and 8 (Deployment) must reference applicable mandates and constraints from the technical brief. Carry forward to phase2-handover.md Section 3.

---

## Phase-Specific Inputs

- `ARTIFACTS/_requirements/REQ-*.yaml` - AORDL requirement files from P1
- `ARTIFACTS/_requirements/requirements-catalog.md` - P1 requirements catalog
- Sponsor clarifications via Seez MCP

## Phase-Specific Outputs

- `ARTIFACTS/_requirements/requirements-matrix.yaml` - 8-dimension traceability matrix
- `ARTIFACTS/_requirements/user-stories.md` - Generated user stories
- `ARTIFACTS/_requirements/acceptance-criteria.md` - Testable acceptance criteria
- `ARTIFACTS/_requirements/non-functional-requirements.md` - NFR specifications
- `ARTIFACTS/_requirements/phase2-handover.md` - P2 handover document


---

## Exit Criteria

**ARTIFACT REQUIREMENTS:**
- [ ] PHASE-1 = COMPLETED verified
- [ ] All AORDL requirements read and analyzed
- [ ] Requirements matrix created (8 dimensions)
- [ ] User stories generated from AORDL Actor+Intent
- [ ] Acceptance criteria derived from AORDL Outcomes
- [ ] All ambiguities resolved (zero open blockers)
- [ ] Technical requests captured and confirmed
- [ ] NFR specifications extracted
- [ ] Vertical slices identified
- [ ] Phase 2 handover document created
- [ ] Traceability validated (AORDL → Feature → Story)
- [ ] Sponsor notified
- [ ] Phase gate approval requested

---

## PROP-041: Open Question Classification (GATE-P2 gating)

Every open question discovered during P2 must be tagged with an `owner` before returning:

| Owner | Criteria | Resolution |
|-------|----------|------------|
| `talib` | Resolvable from PRD + framework principles + reasonable inference | Talib resolves directly |
| `sponsor` | Business fact, real-world inventory, legal/compliance specific, or scope decision with no principled default | Must be surfaced to sponsor via Seez; Talib MUST NOT resolve unilaterally |

### Sponsor-owned OQ examples
- Actual inventory counts (fleet sizes, model lists, seat configurations)
- Specific compliance certificates or legal obligations the sponsor holds
- Business decisions with no default (mandatory vs optional fields, pricing rules)
- Anything where getting it wrong requires a code change the sponsor would need to authorise

### Surfacing sponsor OQs via Seez

For each `owner: sponsor` OQ, emit a Seez question following ROME-PRIN-002 before returning:

```javascript
mcp__Seez__ask_questions({
  label: "Sponsor Input Required: [OQ topic]",
  title: "[Question]",
  description: "[Why this matters and what happens if deferred]",
  questions: [{
    id: "oq_[N]",
    type: "radio",
    label: "[Question]",
    required: false,  // sponsor may defer
    options: [
      { label: "[Option A]", description: "[Implication]" },
      { label: "[Option B]", description: "[Implication]" },
      { label: "Defer — proceed with provisional assumption", description: "Records assumption as provisional; may require re-generation later" }
    ]
  }]
})
```

If sponsor selects "Defer", record the OQ with `provisional: true`, `sponsorAuthorized: true`, and Talib's best-effort assumption. The deferral is logged in `state.oq.deferrals`; `awaitingSponsor` is decremented to 0 for that OQ.

> **⚠ Authorization is mandatory (PROP-041 B3).** A deferral is only valid when the sponsor explicitly chose "Defer" — record that as `sponsorAuthorized: true`. `checkSponsorOq` BLOCKS GATE-P2 on any deferral missing `sponsorAuthorized: true`, **even if you set `awaitingSponsor: 0`**. You cannot close a sponsor OQ by zeroing the count and recording an unauthorized deferral — that is the exact escape hatch the gate prevents. Each deferral must also list `affectedReqs` so a later sponsor answer can scope re-generation (`resolveDeferral` stales exactly those requirements).

### Return contract (PROP-041 addition)

Include `openQuestions` in your structured return alongside `traceabilityEdges`:

```json
{
  "status": "COMPLETE",
  "summary": "...",
  "artifacts": [...],
  "traceabilityEdges": [...],
  "openQuestions": {
    "resolvedByTalib": 12,
    "awaitingSponsor": 0,
    "deferrals": [
      {
        "oqId": "OQ-003",
        "description": "Exact bike models in fleet",
        "provisionalAssumption": "8–12 standard models (Trek, Giant)",
        "provisional": true,
        "sponsorAuthorized": true,
        "affectedReqs": ["REQ-005", "REQ-009"]
      }
    ]
  }
}
```

**GATE-P2 blocks if `awaitingSponsor > 0` and no explicit deferral is recorded.** Do not return until all sponsor OQs are either answered or explicitly deferred with sponsor confirmation.

---

## Revision History

| Version | Date | Summary of Changes |
|---------|------|-------------------|
| 1.0.0 | 2026-01-28 | Extracted from rome-p2-analysis/agents/talib/AGENT.md for agents architecture |
| 1.1.0 | 2026-06-19 | PROP-041: OQ classification (owner: talib vs sponsor), Seez surfacing procedure, openQuestions return contract, GATE-P2 blocking rule |
| 1.2.0 | 2026-09-22 | PROP-059: obsolete PROP-035 banner, MANDATORY FIRST/FINAL ACTION logging, activity-log exit criteria, notify and gate-request steps removed; blocker logging dropped from ambiguity resolution; steps renumbered; CRITICAL emphasis rewritten. |
| 1.3.0 | 2026-09-24 | ROME-PROP-060 (ROME-DEFECT-003, D1 sweep): the "Activity Logging (P2)" section the 1.2.0 pass left behind is removed. |
| 1.4.0 | 2026-12-05 | ROME-PROP-062: skill list rewritten to the four P2 skills under `talib/skills/` (`analyze-requirement`, `batch-analyze-requirements`, `generate-user-stories`, `transform-aordl-to-bdd`); eight nonexistent skills and the Discovery Skills block removed; decomposition, acceptance criteria, requirements matrix, ambiguity and slicing stated as procedure without a skill; traceability computed by `guard-cli verify`. |
| 1.5.0 | 2026-12-10 | ROME-PROP-065: `**Plugin**` header row removed (no loader reads it; most named a never-built plugin). |
