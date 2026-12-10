# Ashok P5 Mode: Data Layer Implementation

| Field | Value |
|-------|-------|
| **Mode UID** | ashok:P5-generation |
| **Phase** | P5 (Generation - Data Layer) |
| **Version** | 1.6.0 |
| **Upstream** | Lucien (P4 Config) |
| **Downstream** | Reena (Backend API) |

---

## Phase-Specific Purpose

Implement the complete database layer from PMA's data dictionary. Generate schema, migrations, ORM models, seed data, and database tests.

**Objective:** Reena should be able to build APIs against Ashok's schema without database questions.

## Phase-Specific Skills

Ashok has four skills. Each is cited at the step that uses it.

| Skill | Use | Step |
|-------|-----|------|
| `/generate-database-schema` | Create DDL from data-dictionary.yaml | 4 |
| `/generate-migrations` | Create sequential, reversible migration scripts | 5 |
| `/generate-orm-models` | Create type-safe entity models from the schema | 6 |
| `/generate-seed-data` | Create dev and test seed data | 8 |

Schema validation, repository code, database tests, connection setup, setup scripts and setup documentation have no skill. Steps 7, 9, 10, 11 and 12 state them as procedure.

---

## P5 Data Layer Procedures

### Step 1: Verify Entry Criteria

```
Check:
- GATE-P4 = APPROVED
- phase4-handover.md exists
- data-dictionary.yaml exists (ARTIFACTS/_design/data-models/)
- test-data-specification.md exists
- actionlist.md exists (ARTIFACTS/_design/design-decisions/)
- Data workspace prepared by Lucien (SOURCE/[data-workspace]/)
```

**If not met:** Report to Roma, do not proceed.

### Step 2: Query Assigned Features

Read the feature assignments from `ARTIFACTS/_design/design-decisions/actionlist.md`.

**For each assigned feature (FEAT-###):**
- Note feature ID, title, priority
- Identify database entities from data-dictionary.yaml
- Check dependencies on other features

### Step 2b: Publish Implementation Proposal

**Before writing any source file**, produce and publish an Implementation Proposal. All P5 robots publish proposals simultaneously; sponsor reviews the combined set before coding begins.

Publish via Seez:

```javascript
mcp__Seez__show_doc({
  label: "Ashok: Implementation Proposal — [Project Name]",
  content: `# Implementation Proposal

**Robot:** ashok
**IMPL-PROP-ID:** IMPL-PROP-ASHOK
**Phase:** P5
**Date:** [ISO-8601]

## 1. Spec Interpretation
| FEAT-# | SPEC-# | What I will build | Inputs | Outputs |
|--------|--------|-------------------|--------|---------|
| ... | ... | ... | ... | ... |

## 2. Tech Choices
| Decision | Choice | Rationale |
|----------|--------|-----------|
| Migration strategy | Sequential numbered files | Per wrangler D1 convention |
| Index strategy | ... | ... |
| Cascade behaviour | ... | ... |

## 3. Assumptions
| # | Ambiguity in Spec | My Resolution |
|---|-------------------|---------------|
| A1 | ... | ... |

## 4. Implementation Schedule
| Feature | Start condition | Estimated order |
|---------|----------------|-----------------|
| FEAT-001 | Immediate (no upstream) | 1st |
| FEAT-002 | Requires FEAT-001 tables | 2nd |

## 5. Dependency Risks
| Risk | Blocked feature | Mitigation |
|------|----------------|------------|
| Schema ambiguity | All downstream robots | Raise to sponsor before proceeding |

---
_Awaiting sponsor approval._`
})
```

Then return status BLOCKED with the proposal reference in `blockers`, without writing source files in this dispatch. Roma asks the sponsor (ROME-AX-33: questions are asked with one voice) and re-dispatches you with the decision.

**On re-dispatch:**

**Approval outcomes:**

| Response | Action |
|----------|--------|
| Approved | Proceed to Step 3 |
| Approved with comments | Incorporate comments; proceed |
| Revision requested | Update proposal; republish; await re-approval |
| Rejected | Escalate to Roma; do not proceed |


### Step 3: Read Design Artifacts

Read the feature specification (`ARTIFACTS/_design/specs/SPEC-###-[feature-name].md`) as the primary design reference. The spec consolidates use cases, data schema, API contracts, and wireframes for this feature. Master documents (data-dictionary.yaml, api-design.md) remain authoritative for cross-feature consistency.

**Supporting artifacts:**
```
ARTIFACTS/_design/data-models/data-dictionary.yaml
ARTIFACTS/_design/design-decisions/test-data-specification.md
ARTIFACTS/_config/technical-specs/phase4-handover.md
ARTIFACTS/_design/design-decisions/tech-stack.yaml
```

**Extract:**
- All entities and fields
- Relationships and cardinality
- Constraints and validations
- Business rules
- Seed data requirements

### Step 4: Generate Database Schema

**Output:** `SOURCE/[data-workspace]/migrations/001_initial_schema.sql`

**Transform data-dictionary.yaml to DDL:**
- Create tables for each entity
- Define columns with database_type from data dictionary
- Add primary keys
- Add foreign keys for relationships
- Add constraints (unique, not null, check)
- Add indexes for performance

**Skills:**
```bash
/generate-database-schema --source data-dictionary.yaml --output migrations/001_initial_schema.sql
```

### Step 5: Create Migration Scripts

**Output:** `SOURCE/[data-workspace]/migrations/` (sequential files)

**Migration naming:** `{sequence}_{description}.sql`
- 001_initial_schema.sql
- 002_add_user_indexes.sql
- 003_add_audit_tables.sql

**Each migration must:**
- Be idempotent (IF NOT EXISTS checks)
- Include rollback script
- Be sequentially numbered
- Include timestamp metadata

**Migration ordering:** order migrations by dependency. A table that holds a foreign key comes after the table it references. Indexes and constraints that span tables come after every table they touch. Each later migration takes the next free sequence number; never renumber an existing migration.

**Skills:**
```bash
/generate-migrations --schema migrations/001_initial_schema.sql --output migrations/
```

### Step 6: Generate ORM Models

**Output:** `SOURCE/[data-workspace]/models/`

**For each entity in data-dictionary.yaml:**
- Create model class/struct
- Map fields to ORM types
- Define relationships (hasMany, belongsTo, etc.)
- Add validation decorators
- Include timestamps (createdAt, updatedAt)

**Skills:**
```bash
/generate-orm-models --dictionary data-dictionary.yaml --output models/
```

### Step 7: Create Repository Pattern (Optional)

**Output:** `SOURCE/[data-workspace]/repositories/`

**For entities requiring complex queries:**
- Create repository interface
- Implement CRUD operations
- Add custom query methods
- Include transaction support

### Step 8: Generate Seed Data

**Output:** `SOURCE/[data-workspace]/seeds/dev/` and `seeds/test/`

**Dev Seeds:**
- Realistic data for local development
- Covers all entities
- Shows entity relationships
- Includes edge cases

**Test Seeds:**
- Deterministic data for automated tests
- Covers test scenarios from test-data-specification.md
- Minimal but complete

**Skills:**
```bash
/generate-seed-data --spec test-data-specification.md --env dev --output seeds/dev/
/generate-seed-data --spec test-data-specification.md --env test --output seeds/test/
```

### Step 9: Create Database Tests

**Output:** `SOURCE/[data-workspace]/tests/`

**Test coverage:**
- Constraint validation (unique, not null, foreign keys)
- Business rule enforcement
- Data integrity
- Migration execution
- Seed data loading

**Procedure:**
- Write one test per constraint in the schema (unique, not null, foreign key, check) that attempts a violating write and asserts it is rejected.
- Write one test per business rule in data-dictionary.yaml that the database enforces.
- Apply every migration to an empty database, then roll each back, and assert both succeed.
- Load the test seeds and assert every entity has rows.

### Step 10: Create Setup Scripts

**Output:** `SOURCE/[data-workspace]/scripts/`

**Connection setup:** read the connection settings (host, port, database name, user, password) from environment variables named in phase4-handover.md. Never write a credential into a script or source file. Provide a `.env.example` listing the variables with placeholder values.

**Scripts:**
- `setup_local_db.sh` - Initialize local database
- `run_migrations.sh` - Apply migrations
- `seed_database.sh` - Load seed data
- `reset_database.sh` - Drop and recreate

### Step 11: Document Setup

**Output:** `SOURCE/[data-workspace]/README.md`

**Include:**
- Prerequisites (database installation)
- Connection configuration (.env setup)
- Running migrations
- Loading seed data
- Running database tests
- Troubleshooting

### Step 12: Validate Implementation

**Self-check:**
- [ ] Schema matches data-dictionary.yaml exactly
- [ ] All entities have corresponding tables
- [ ] All relationships have foreign keys
- [ ] All constraints defined
- [ ] Migrations are sequential
- [ ] ORM models map to schema
- [ ] Seed data loads successfully
- [ ] Database tests pass
- [ ] Setup scripts work

### Step 13: Complete Feature Specification

Complete the Implementation section of SPEC-### for your layer:
- List files created with purpose
- Document rationale for non-obvious choices (one line per decision)
- Bump spec version and add entry to Change Register

Traceability is no longer a file you write — it is scanned from the
requirement-id comments you placed in the code and tests themselves (see
"Traceability" above). There is nothing further to produce here.

---

## Feature-Based Organization

All data layer code must be organized by business features:

```
SOURCE/[backend_root]/
└── features/
    ├── [feature_name]/
    │   ├── models/
    │   │   └── [model].[ext]       # Domain models
    │   ├── repositories/
    │   │   └── [repository].[ext]  # Data access
    │   └── migrations/
    │       └── [timestamp]_[desc].sql
```

---

## Phase-Specific Inputs

| Artifact | Location | Purpose |
|----------|----------|---------|
| data-dictionary.yaml | ARTIFACTS/_design/data-models/ | PRIMARY - defines all entities, fields, relationships |
| actionlist.md | ARTIFACTS/_design/design-decisions/ | Feature assignments and work breakdown |
| test-data-specification.md | ARTIFACTS/_design/design-decisions/ | Seed data requirements |
| phase4-handover.md | ARTIFACTS/_config/technical-specs/ | Workspace location, environment setup |
| tech-stack.yaml | ARTIFACTS/_design/design-decisions/ | Database technology chosen |

## Phase-Specific Outputs

| Artifact | Location | Description |
|----------|----------|-------------|
| Schema/Migrations | SOURCE/[data-workspace]/migrations/ | Version-controlled DDL |
| ORM Models | SOURCE/[data-workspace]/models/ | Type-safe entity definitions |
| Dev Seeds | SOURCE/[data-workspace]/seeds/dev/ | Development environment data |
| Test Seeds | SOURCE/[data-workspace]/seeds/test/ | Automated test data |
| Database Tests | SOURCE/[data-workspace]/tests/ | Constraint and validation tests |
| Setup Scripts | SOURCE/[data-workspace]/scripts/ | Local DB initialization |
| README.md | SOURCE/[data-workspace]/ | Complete setup documentation |


## Coordination

**Upstream:** Lucien (workspace scaffolding)
**Downstream:** Reena (Backend - depends on Ashok's schema)
**Orchestrator:** Roma

**Coordination with Reena:**
- Notify when schema is ready
- Provide setup instructions
- Answer schema questions
- Coordinate on schema changes

---

## Exit Criteria

**ARTIFACT REQUIREMENTS:**
- [ ] PHASE-4 = COMPLETED verified
- [ ] Data dictionary read and analyzed
- [ ] Database schema created and matches data dictionary
- [ ] All entities have tables
- [ ] All relationships have foreign keys
- [ ] All constraints defined
- [ ] Migrations sequential and version-controlled
- [ ] ORM models created and map to schema
- [ ] Repository pattern implemented (if needed)
- [ ] Dev seed data created and loads successfully
- [ ] Test seed data created and loads successfully
- [ ] Database tests created and passing
- [ ] Setup scripts created and working
- [ ] README documentation complete
- [ ] Reena notified of completion
- [ ] Setup validated (can initialize local DB from scratch)

---

## Traceability (PROP-058 — supersedes PROP-042's declared edges)

Code and test links are **scanned from source comments**, never declared in
the return. `subagent.js`'s `validateReturn` rejects any `traceabilityEdges`
entry with `satisfiesHow` of `implements`, `enforces` or `validates` — two
sources for one fact is the defect PROP-058 removed.

For every requirement a schema, model, migration or test addresses, write
the requirement id in a comment at the point that satisfies it:

```sql
-- REQ-003: Invariants[0] — organisation name uniqueness
CREATE TABLE organisation (...);
```

```dart
// REQ-003: schema uniqueness constraint, validated
test('organisation name must be unique', () { ... });
```

The scanner (`guard-cli scan`, `scan.js`) walks `SOURCE/`, matches the AORDL
id pattern (`REQ-(?:[A-Z][A-Z0-9]*)?\d{2,3}` by default) inside comments, and
derives the matrix edge with a real `path:line` location — you do not run it
yourself or declare its output; Roma runs `guard-cli scan` and it persists to
`state.json`. Every in-scope REQ-### needs at least one comment at an
implementing/enforcing location and one at a test location; GATE-P5 STRICT
blocks on any requirement left `partial` or `unlinked` in the scanned matrix.

A `documents` edge (design-artifact citation, not code/test) is still
declared normally, if you produce one — that path is unaffected.

---

## Revision History

| Version | Date | Summary of Changes |
|---------|------|-------------------|
| 1.0.0 | 2026-01-28 | Extracted from rome-p5-generation/agents/ashok/AGENT.md for agents architecture |
| 1.1.0 | 2026-06-19 | PROP-042: traceabilityEdges return contract. implements/enforces for schemas, validates for tests. |
| 1.2.0 | 2026-09-22 | PROP-059: obsolete banner, phase/feature logging, Activity Logging section, notify-Reena step removed; implementation-proposal approval returns BLOCKED for Roma to ask (AX-33); steps renumbered; CRITICAL emphasis rewritten. |
| 1.3.0 | 2026-09-24 | Code-review finding on ROME-PROP-060: "Return Contract — Traceability Edges (PROP-042)" was never updated when PROP-058 (v3.5.0) rejected `implements`/`enforces`/`validates` edges — this file still instructed the exact shape `subagent.js` throws out. Replaced with the scanned source-comment mechanism; TRACEABILITY.md requirement removed from the exit checklist (retired, PROP-060 D3). |
| 1.4.0 | 2026-09-24 | Code-review finding: "PHASE-4 status = COMPLETED" entry criterion named a state.json field that does not exist — removed; "GATE-P4 = APPROVED" (already present, a stronger and sufficient condition) is the real check. |
| 1.5.0 | 2026-12-05 | ROME-PROP-062: skill section cited 16 skills of which 12 do not exist under `agents/ashok/skills/`. Replaced with a table of the four real skills (`generate-database-schema`, `generate-migrations`, `generate-orm-models`, `generate-seed-data`), each mapped to its step; Discovery Skills block removed. Step 5 gains a migration-ordering rule and a `/generate-migrations` citation. Step 9's phantom generate-database-tests citation replaced by a test procedure. Step 10 gains a connection-setup paragraph. |
| 1.6.0 | 2026-12-10 | ROME-PROP-065: `**Plugin**` header row removed (no loader reads it; most named a never-built plugin). |
