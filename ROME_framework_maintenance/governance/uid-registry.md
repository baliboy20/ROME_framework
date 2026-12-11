# ROME Framework: UID Registry

| Field | Value |
|-------|-------|
| **Document UID** | ROME-GOV-002 |
| **Version** | 4.44 |
| **Date** | 2026-12-11T00:00:00Z |
| **Status** | Draft |
| **Document Type** | Governance |
| **Author** | Framework Analyst & Architect |
| **Changes Approved** | false |

---

## Purpose

Maintains the authoritative registry of all Document UIDs within the ROME framework. Ensures uniqueness, prevents conflicts, and tracks allocation.

## Scope

- All documents within `/ROME/` requiring persistent identification
- Temporary/draft documents in `/ROME_architect/` may use ROME-REV-### series

---

## UID Format

```
ROME-[TYPE]-[NUMBER]
```

- **TYPE**: 2-5 character code indicating document category
- **NUMBER**: 3-digit zero-padded sequence (001-999)

---

## Type Codes

| Code | Category | Reserved Range | Description |
|------|----------|----------------|-------------|
| PRIN | Principles | 001-099 | Core framework principles |
| IMPL | Implementation/Policy | 001-099 | Principle implementation policies |
| LEX | Lexicon | 001-009 | Terminology definitions |
| PROC | Procedure | 001-099 | Operational procedures |
| PHASE | Phase Specification | 001-010 | Phase definitions |
| ROBOT | Robot Definition | 001-020 | Robot role definitions |
| GOV | Governance | 001-020 | Framework governance documents |
| CFG | Configuration | 001-020 | Environment/channel configuration |
| DEF | Definition | 001-099 | Role/concept definitions |
| PROP | Proposal | 001-099 | Framework modification proposals |
| MIG | Migration | 001-099 | Migration guides and procedures |
| REV | Review | 001-999 | Temporary review documents |
| SPEC | Technical Specification | 001-099 | Internal framework technical specifications (non-standard: uses word suffix instead of number) |
| STD | Standard | n/a | Normative cross-cutting standards (non-standard: uses word suffix instead of number) |
| ONT | Ontology | 001-009 | Formal entity/relation/axiom sets |
| PLAN | Implementation Plan | 001-099 | Staged build plans for an accepted proposal; numbered to match the proposal |
| GUIDE | Guide | 001-099 | Portable how-to documents for humans/sessions outside the framework context |

---

## Allocated UIDs

### Technical Specification Documents

| UID | Document | Location | Status |
|-----|----------|----------|--------|
| ROME-SPEC-SKILL-FRAMEWORK | Skill Framework Technical Specification | ~~Deleted~~ — superseded by SKILL.md-based implementation (PROP-019/020) | Deprecated |
| ROME-SPEC-SUBAGENT-FRAMEWORK | Subagent Framework Technical Specification | ~~Deleted~~ — superseded by Claude Code Task tool (PROP-011/021) | Deprecated |

### Standards Documents

Normative cross-cutting standards extracted per PROP-034 Track A. Enforced mechanically by the orchestrator guard.

| UID | Document | Location | Status |
|-----|----------|----------|--------|
| ROME-STD-AGENT-ROLES | Agent Roles Standard | `/ROME/rome-core/docs/standards/agent-roles-standard.md` | Active |
| ROME-STD-AORDL | AORDL Standard | `/ROME/rome-core/docs/standards/aordl-standard.md` | Active |
| ROME-STD-GATE | Gate Decision Standard | `/ROME/rome-core/docs/standards/gate-decision-standard.md` | Active |
| ROME-STD-SECURITY | Security Standard | `/ROME/rome-core/docs/standards/security-standard.md` | Active |
| ROME-STD-TRACE | Traceability Standard | `/ROME/rome-core/docs/standards/traceability-standard.md` | Active |
| ROME-STD-TECHSPEC | Technical Specification Standard (TDRs) | `/ROME/rome-core/docs/standards/techspec-standard.md` | Active |

### Foundation Documents

> **Sub-document ID patterns.** `ROME-ENT-##`, `ROME-REL-##`, and `ROME-AX-##` are scoped to ROME-ONT-001 and take no UID of their own — they are not allocated here and must not be registered as standalone entries.

| UID | Document | Location | Status |
|-----|----------|----------|--------|
| ROME-PRIN-001 | Core Principles | `/ROME/rome-core/docs/foundation/core-principles.md` | Draft |
| ROME-IMPL-001 | Core Principles Policy | `/ROME_framework_maintenance/governance/core-principles-policy.md` | Draft |
| ROME-LEX-001 | Lexicon | `/ROME/rome-core/docs/foundation/lexicon.md` | Draft |
| ROME-ONT-001 | Ontology & Axiom Set | `/ROME/rome-core/docs/foundation/ontology.md` | Active |

### Guides

| UID | Document | Location | Status |
|-----|----------|----------|--------|
| ROME-GUIDE-001 | Requirements Authoring for AORDL (portable) | ~~Deleted~~ — file removed 2026-07-19 (commit fcc53c79); UID not reusable | Withdrawn |
| ROME-GUIDE-002 | Technical Spec Authoring (portable; TDRs) | `/TECHNICAL-SPEC-AUTHORING-GUIDE.md` | Active |

### Governance Documents

| UID | Document | Location | Status |
|-----|----------|----------|--------|
| ROME-GOV-001 | Document Standards | `/ROME_framework_maintenance/governance/document-standards.md` | Draft |
| ROME-GOV-002 | UID Registry | `/ROME_framework_maintenance/governance/uid-registry.md` | Draft |
| ROME-GOV-003 | Amendment Procedures | `/ROME_framework_maintenance/governance/amendment-procedures.md` | Draft |
| ROME-GOV-004 | Terminology Management | `/ROME_framework_maintenance/governance/terminology-management.md` | Draft |
| ROME-GOV-005 | Document Architecture | `/ROME_framework_maintenance/governance/document-architecture.md` | Draft |
| ROME-GOV-006 | Sponsor Interaction | `/ROME/rome-core/docs/operational/sponsor-interaction.md` | Active |
| ROME-GOV-007 | Framework Fidelity | `/ROME_framework_maintenance/governance/framework-fidelity.md` | Draft |
| ROME-GOV-008 | ~~Activity Log Format~~ | ~~Deleted~~ — withdrawn by PROP-065 (v3.6.2) with the `activity-log-file` server; UID not reusable | Withdrawn |
| ROME-GOV-009 | ~~MCP Server Dependencies~~ | ~~Deleted~~ — withdrawn by PROP-065 (v3.6.2) with the `activity-log-file` server; UID not reusable | Withdrawn |
| ROME-GOV-010 | Document Taxonomy | `/ROME_framework_maintenance/governance/document-taxonomy.md` | Draft |
| ROME-GOV-BASELINE | Robot Baseline (Monolithic) | `/ROME/rome-core/docs/governance/robot-baseline.md` | Deprecated |
| ROME-GOV-BASELINE-A | Baseline: Universal | `/ROME/rome-core/docs/operational/baseline-universal.md` | Draft |
| ROME-GOV-BASELINE-B | Baseline: Coordination | `/ROME/rome-core/docs/operational/baseline-coordination.md` | Draft |
| ROME-GOV-BASELINE-C | Baseline: Governance | `/ROME_framework_maintenance/governance/baseline-governance.md` | Draft |
| ROME-GOV-011 | Git Conventions | `/ROME/rome-core/docs/operational/git-conventions.md` | Draft |

### Configuration Documents

| UID | Document | Location | Status |
|-----|----------|----------|--------|
| ROME-CFG-001 | ~~Sponsor Interaction Config~~ | Superseded by ROME-GOV-006 | Deprecated |

### Procedure Documents

| UID | Document | Location | Status |
|-----|----------|----------|--------|
| ROME-PROC-002 | ~~Sponsor Interaction Protocol~~ | Superseded by ROME-GOV-006 | Deprecated |
| ROME-PROC-005 | ~~Activity Logging Protocol~~ | ~~Deleted~~ — robot-templates/ retired in v2.0 (PROP-035); activity logging later via the `activity-log-file` MCP (ROME-GOV-008); both withdrawn by PROP-065 | Deprecated |
| ROME-PROC-006 | ~~Quality Gate Protocol~~ | Superseded by ROME-STD-GATE; archived at `/ROME_framework_maintenance/archive/life-cycle/cross-phase-procedures/quality-gate-protocol.md` | Deprecated |

### Phase Specifications

Retired in v2.0 (PROP-035): the `life-cycle/` tree was archived and phase behaviour now lives in per-agent mode files (`/ROME/agents/<agent>/modes/P<n>-<phase>.md`) driven by the orchestrator. Archived copies retained at `/ROME_framework_maintenance/archive/life-cycle/`. UIDs are not reallocated.

| UID | Document | Location | Status |
|-----|----------|----------|--------|
| ROME-PHASE-001 | ~~Phase 0 - Bootup~~ | Archived — `/ROME_framework_maintenance/archive/life-cycle/P00-bootup/operations-guidelines.md` | Deprecated |
| ROME-PHASE-002 | ~~Phase 1 - Ingest~~ | Archived — `/ROME_framework_maintenance/archive/life-cycle/P01-aordl/operations-guidelines.md` | Deprecated |
| ROME-PHASE-003 | ~~Phase 2 - Analysis~~ | Archived — `/ROME_framework_maintenance/archive/life-cycle/P02-analysis/operations-guidelines.md` | Deprecated |
| ROME-PHASE-004 | ~~Phase 3 - Design~~ | Archived — `/ROME_framework_maintenance/archive/life-cycle/P03-design/operations-guidelines.md` | Deprecated |
| ROME-PHASE-005 | ~~Phase 4 - Config~~ | Archived — `/ROME_framework_maintenance/archive/life-cycle/P04-config/operations-guidelines.md` | Deprecated |
| ROME-PHASE-006 | ~~Phase 5 - Generation~~ | Archived — `/ROME_framework_maintenance/archive/life-cycle/P05-generation/operations-guidelines.md` | Deprecated |

### Robot Definitions

Relocated in v2.0 (PROP-035): `robot-templates/<robot>/CLAUDE.md` → `agents/<agent>/ROBOT.md`. Role/instance semantics are defined by ROME-STD-AGENT-ROLES.

| UID | Document | Location | Status |
|-----|----------|----------|--------|
| ROME-ROBOT-001 | Bootstrap Robot | `/ROME/agents/bootstrap/ROBOT.md` | Draft |
| ROME-ROBOT-002 | Talib Robot | `/ROME/agents/talib/ROBOT.md` | Draft |
| ROME-ROBOT-003 | PMA Robot | `/ROME/agents/pma/ROBOT.md` | Draft |
| ROME-ROBOT-004 | Roma Robot | `/ROME/agents/roma/ROBOT.md` | Draft |
| ROME-ROBOT-005 | Sarah Robot | `/ROME/agents/sarah/ROBOT.md` | Draft |
| ROME-ROBOT-006 | Clara Robot | `/ROME/agents/clara/ROBOT.md` | Draft |
| ROME-ROBOT-007 | Charlie Robot | `/ROME/agents/charlie/ROBOT.md` | Draft |
| ROME-ROBOT-008 | Reena Robot | `/ROME/agents/reena/ROBOT.md` | Draft |
| ROME-ROBOT-009 | Lucien Robot | `/ROME/agents/lucien/ROBOT.md` | Draft |
| ROME-ROBOT-010 | Ashok Robot | `/ROME/agents/ashok/ROBOT.md` | Draft |
| ROME-ROBOT-011 | Surveyor Robot | `/ROME/agents/surveyor/ROBOT.md` | Draft |

### Role Definitions

| UID | Document | Location | Status |
|-----|----------|----------|--------|
| ROME-DEF-001 | Framework Analyst & Architect | `/ROME_architect/CLAUDE.md` | Draft |

### Proposal Documents

| UID | Document | Location | Status |
|-----|----------|----------|--------|
| ROME-PROP-001 | Parallel Development | `/ROME_framework_maintenance/proposals/ROME-PROP-001-parallel-development.md` | Proposal |
| ROME-PROP-015 | Change Management Protocol | `/ROME_framework_maintenance/proposals/ROME-PROP-015-change-management.md` | Proposal |
| ROME-PROP-002 | Code Traceability Protocol | `/ROME_framework_maintenance/proposals/ROME-PROP-002-code-traceability.md` | Proposal |
| ROME-PROP-003 | Multi-Agent Optimization | `/ROME_framework_maintenance/proposals/ROME-PROP-003-multi-agent-optimization.md` | Proposal |
| ROME-PROP-004 | Design Artifact Conciseness | `/ROME_framework_maintenance/proposals/ROME-PROP-004-design-artifact-conciseness.md` | Implemented |
| ROME-PROP-005 | Story ID Semantic Correction | `/ROME_framework_maintenance/proposals/ROME-PROP-005-story-id-semantic-correction.md` | Implemented |
| ROME-PROP-006 | Integration Testing Framework | `/ROME_framework_maintenance/proposals/ROME-PROP-006-integration-testing-framework.md` | Proposal |
| ROME-PROP-007 | Event Log Activity Tracking | `/ROME_framework_maintenance/proposals/ROME-PROP-007-event-log-activity-tracking.md` | In Progress (40%) |
| ROME-PROP-008 | Framework Processing Speed Optimization | `/ROME_framework_maintenance/proposals/ROME-PROP-008-framework-processing-optimization.md` | Proposal |
| ROME-PROP-018 | Phase-Based Plugin Architecture | `/ROME_framework_maintenance/proposals/ROME-PROP-018-phase-based-plugin-architecture.md` | Superseded (by PROP-034) |
| ROME-PROP-023 | ~~Operational/Governance Separation~~ | ~~Deleted~~ — no file present; separation delivered via the `operational/` vs `framework-maintenance/` docs split | Deprecated |
| ROME-PROP-026 | Change Management & Compliance Completeness | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-026-change-compliance-completeness.md` | Implemented |
| ROME-PROP-027 | Framework Versioning | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-027-framework-versioning.md` | Implemented |
| ROME-PROP-028 | P5 Implementation Proposal Gate | `/ROME_framework_maintenance/proposals/ROME-PROP-028-p5-implementation-proposal.md` | Draft |
| ROME-PROP-029 | P5 Completion Enforcement | `/ROME_framework_maintenance/proposals/ROME-PROP-029-p5-completion-enforcement.md` | Draft |
| ROME-PROP-030 | Roma Robot Documentation Restructure | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-030-roma-doc-restructure.md` | Implemented |
| ROME-PROP-034 | Phase Plugin Consolidation | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-034-phase-plugin-consolidation.md` | Implemented |
| ROME-PROP-035 | Sub-Agent Orchestration Model | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-035-subagent-orchestration-model.md` | Implemented (v2.0) |
| ROME-PROP-036 | Input Characterization & Intent Routing | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-036-input-characterization-intent-routing.md` | Implemented |
| ROME-PROP-037 | Visualization & Prototyping | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-037-visualization-prototyping.md` | Implemented |
| ROME-PROP-038 | Topology-Driven Capability Instancing | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-038-topology-driven-capability-instancing.md` | Implemented |
| ROME-PROP-039 | Executability & Resilience Contracts | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-039-executability-resilience-contracts.md` | Implemented |
| ROME-PROP-040 | Governance, Knowledge & Security | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-040-governance-knowledge-security.md` | Implemented |
| ROME-PROP-041 | Link-Level Traceability & Sponsor-OQ Gating | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-041-link-level-traceability-and-sponsor-oq-gating.md` | Implemented (v2.3.0) |
| ROME-PROP-042 | Artifact-Graph Traceability Model | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-042-artifact-graph-traceability.md` | Implemented (v2.3.0) |
| ROME-PROP-043 | Framework Ontology & Axiom Set | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-043-framework-ontology-and-axioms.md` | Implemented (v2.4.0) |
| ROME-PROP-044 | Axiom Enforcement & Role-Model Alignment | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-044-axiom-enforcement-and-role-model-alignment.md` | Implemented (v2.5.0) |
| ROME-PROP-045 | Verdict–Dispatch Binding | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-045-verdict-dispatch-binding.md` | Implemented (v2.7.0) |
| ROME-PROP-046 | Integration Fact & Payload-Level Contracts | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-046-integration-fact-and-payload-contracts.md` | Implemented (v2.7.0) |
| ROME-PROP-047 | Input Characterization & Reliability Gating | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-047-input-characterization-and-reliability.md` | Implemented (v2.8.0) |
| ROME-PROP-048 | First-Class Increments | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-048-first-class-increments.md` | Implemented (v3.0.0) |
| ROME-PROP-049 | Input Staging & Build-Out Decisions | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-049-input-staging-and-buildout-decisions.md` | Implemented (v3.0.0) |
| ROME-PROP-051 | Sponsor Architecture & Infrastructure Agreement | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-051-sponsor-architecture-agreement.md` | Implemented (v3.2.0) |
| ROME-PROP-052 | Technical Specification Standard (TDRs) | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-052-technical-spec-standard.md` | Implemented (v3.2.0) |
| ROME-PROP-050 | Input Format Standard (ROME-STD-INPUT) | `/ROME_framework_maintenance/proposals/ROME-PROP-050-input-format-standard.md` | Draft |
| ROME-PROP-053 | P5 Seam Integrity | `/ROME_framework_maintenance/proposals/ROME-PROP-053-p5-seam-integrity.md` | Draft |
| ROME-PROP-054 | Change-Type Taxonomy & Sponsor Communication | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-054-change-type-taxonomy-and-sponsor-communication.md` | Implemented (v3.3.0) |
| ROME-PROP-055 | Project Version Migration | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-055-project-version-migration.md` | Implemented (v3.3.0) |
| ROME-PROP-056 | TDR Register Integrity | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-056-tdr-register-integrity.md` | Implemented (v3.3.1) |
| ROME-DEFECT-001 | Field Defect Report — TDR Register Integrity (frob-admin-Bacon) | `/ROME_framework_maintenance/defect-reports/ROME-DEFECT-001-tdr-register-integrity.md` | Closed (superseded by ROME-PROP-056) |
| ROME-DEFECT-002 | Defect Report — Framework Document Consistency (seven open defects, D1–D7) | `/ROME_framework_maintenance/defect-reports/ROME-DEFECT-002-framework-document-consistency.md` | Draft (open) |
| ROME-DEFECT-003 | Defect Report — Role documents carry pre-cutover instructions after PROP-058/059 (D1-D5 closed by PROP-060, including the full D1 sweep; D6 open) | `/ROME_framework_maintenance/defect-reports/ROME-DEFECT-003-role-doc-cutover-residue.md` | Draft (mostly closed) |
| ROME-PROP-060 | Role-doc cutover fix — Sarah and Talib rewritten off pre-PROP-058/059 mechanisms | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-060-role-doc-cutover-fix.md` | Implemented (v3.5.2) |
| ROME-PROP-061 | Clara role kind (validator → producer) and dispatch path (PMA-spawned → Roma-dispatched) corrected across standards, role docs and tests | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-061-clara-role-kind-and-dispatch.md` | Implemented (v3.5.3) |
| ROME-PROP-062 | Skill catalogue reconciliation — every role's cited skills match its skills folder; Parse Server retired; CR-protocol skills retired; fidelity 8d | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-062-skill-catalogue-reconciliation.md` | Implemented (v3.5.4) |
| ROME-PROP-063 | Tandem AORDL validation — independent Node and Go validators must agree (AX-43 proposed) | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-063-tandem-aordl-validator.md` | Implemented (v3.6.0) |
| ROME-PROP-064 | Maintainer material leaves the shipped tree — governance docs and fidelity tooling to `ROME_framework_maintenance/`, ROME-PRIN-001 to `docs/foundation/`, past migration steps read from release tags (AX-35 restated) | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-064-maintainer-material-out-of-shipped-tree.md` | Implemented (v3.6.1) |
| ROME-PROP-065 | Retired infrastructure leaves the role documents (activity-log server, iTerm2, never-built plugins); portable Seez path; withdrawn guide unlinked; editor files untracked; CI workflow; fidelity 8e | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-065-retired-infrastructure-and-repo-hygiene.md` | Implemented (v3.6.2) |
| ROME-PROP-066 | Budget counts measured spend (hook or runner), or reports INACTIVE; AX-44 proposed | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-066-measured-budget.md` | Implemented (v3.6.3, v4.0.0) |
| ROME-PROP-067 | Harness-written dispatch, return and verdict records (hooks; runner as alternative); roles as generated native agent files with tool and model limits; AX-03 restated, AX-14 promoted, AX-45/46 proposed | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-067-harness-enforced-dispatch-and-native-agents.md` | Implemented (v4.0.0) |
| ROME-PROP-057 | Formal Workflows (FLOW artifacts above AORDL) | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-057-formal-workflows.md` | Implemented (v3.4.0) |
| ROME-MIG-3.0.0-3.1.0 | Migration step 3.0.0→3.1.0 (PROP-055 retro; registered late by PROP-064) | `/ROME_framework_maintenance/migration/steps/3.0.0-3.1.0/step.md` | Active |
| ROME-MIG-3.1.0-3.1.1 | Migration step 3.1.0→3.1.1 (PROP-055 retro; registered late by PROP-064) | `/ROME_framework_maintenance/migration/steps/3.1.0-3.1.1/step.md` | Active |
| ROME-MIG-3.1.1-3.2.0 | Migration step 3.1.1→3.2.0 (PROP-055 retro; registered late by PROP-064) | `/ROME_framework_maintenance/migration/steps/3.1.1-3.2.0/step.md` | Active |
| ROME-MIG-3.2.0-3.2.1 | Migration step 3.2.0→3.2.1 (PROP-055 retro; registered late by PROP-064) | `/ROME_framework_maintenance/migration/steps/3.2.0-3.2.1/step.md` | Active |
| ROME-MIG-3.2.1-3.3.0 | Migration step 3.2.1→3.3.0 (PROP-054/055; registered late by PROP-064) | `/ROME_framework_maintenance/migration/steps/3.2.1-3.3.0/step.md` | Active |
| ROME-MIG-3.3.0-3.3.1 | Migration step 3.3.0→3.3.1 (PROP-056; registered late by PROP-064) | `/ROME_framework_maintenance/migration/steps/3.3.0-3.3.1/step.md` | Active |
| ROME-MIG-3.3.1-3.4.0 | Migration step 3.3.1→3.4.0 (PROP-057; registered late by PROP-064) | `/ROME_framework_maintenance/migration/steps/3.3.1-3.4.0/step.md` | Active |
| ROME-MIG-3.4.0-3.5.0 | Migration step 3.4.0→3.5.0 (PROP-058; registered late by PROP-064) | `/ROME_framework_maintenance/migration/steps/3.4.0-3.5.0/step.md` | Active |
| ROME-MIG-3.5.0-3.5.1 | Migration step 3.5.0→3.5.1 (PROP-059; no transforms, no gaps) | `/ROME_framework_maintenance/migration/steps/3.5.0-3.5.1/step.md` | Active |
| ROME-MIG-3.5.1-3.5.2 | Migration step 3.5.1→3.5.2 (PROP-060; no transforms, no gaps) | `/ROME_framework_maintenance/migration/steps/3.5.1-3.5.2/step.md` | Active |
| ROME-MIG-3.5.2-3.5.3 | Migration step 3.5.2→3.5.3 (PROP-061) | `/ROME_framework_maintenance/migration/steps/3.5.2-3.5.3/step.md` | Active |
| ROME-MIG-3.5.3-3.5.4 | Migration step 3.5.3→3.5.4 (PROP-062) | `/ROME_framework_maintenance/migration/steps/3.5.3-3.5.4/step.md` | Active |
| ROME-MIG-3.5.4-3.6.0 | Migration step 3.5.4→3.6.0 (PROP-063) | `/ROME_framework_maintenance/migration/steps/3.5.4-3.6.0/step.md` | Active |
| ROME-MIG-3.6.0-3.6.1 | Migration step 3.6.0→3.6.1 (PROP-064) | `/ROME_framework_maintenance/migration/steps/3.6.0-3.6.1/step.md` | Active |
| ROME-MIG-3.6.1-3.6.2 | Migration step 3.6.1→3.6.2 (PROP-065) | `/ROME_framework_maintenance/migration/steps/3.6.1-3.6.2/step.md` | Active |
| ROME-MIG-3.6.2-3.6.3 | Migration step 3.6.2→3.6.3 (PROP-066 §3.2) | `/ROME_framework_maintenance/migration/steps/3.6.2-3.6.3/step.md` | Active |
| ROME-MIG-3.6.3-4.0.0 | Migration step 3.6.3→4.0.0 (PROP-066 §3.3, PROP-067) | `/ROME/rome-core/migrations/3.6.3-4.0.0/step.md` | Active |
| ROME-STD-FLOW | Flow Standard (formal workflow artifacts) | `/ROME/rome-core/docs/standards/flow-standard.md` | Active |
| ROME-DISC-001 | Discussion — OWL Ontological Definitions for ROME | published artifact (claude.ai/code/artifact/62d7cc6e-1e99-4137-85e8-48fe9ccfded5) | Discussion |
| ROME-DISC-002 | Discussion — Rule Bloat Review | `/ROME_framework_maintenance/discussions/ROME-DISC-002-rule-bloat-review.md` | Discussion |
| ROME-DISC-003 | Discussion — Expedited Changes (sponsor-directed edits, post-approval) | `/ROME_framework_maintenance/discussions/ROME-DISC-003-expedited-changes.md` | Discussion |
| ROME-DISC-004 | Discussion — Anthropic agent literature review (nine sources; 28 candidates for triage) | `/ROME_framework_maintenance/discussions/ROME-DISC-004-anthropic-agent-literature-review.md` | Discussion |
| ROME-DISC-005 | Discussion — external critique of v3.5.0 and its recheck, verified against v3.6.1; disposition to PROP-065/066/067 | `/ROME_framework_maintenance/discussions/ROME-DISC-005-external-critique-v3.5.0.md` | Discussion |
| ROME-PROP-058 | Derived Traceability (scanned matrix, scope from state, stored matrix removed; consolidates DISC-007 and CHG-118/119/120/123) | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-058-derived-traceability.md` | Implemented (v3.5.0) |
| ROME-REVIEW-PROP-058 | Proof run of derived traceability on frob-admin-Bacon (PROP-058 AC11) | `/ROME_framework_maintenance/reviews/ROME-REVIEW-PROP-058-proof-frob-admin.md` | Complete |
| ROME-PROP-059 | Current-Model Alignment (model tiers by alias passed at dispatch, shared sub-agent operating rules, Roma delegation/pause rules, obsolete and over-emphasised prompt text removed) | `/ROME_framework_maintenance/implemented-proposals/ROME-PROP-059-current-model-alignment.md` | Implemented (v3.5.1; AC8 proof run pending) |

### Implementation Plans

| UID | Document | Location | Status |
|-----|----------|----------|--------|
| ROME-PLAN-035 | PROP-035 Implementation Plan | `/ROME_framework_maintenance/proposals/ROME-PROP-035-IMPLEMENTATION-PLAN.md` | Complete |

### Migration Documents

| UID | Document | Location | Status |
|-----|----------|----------|--------|
| ROME-MIG-001 | MongoDB to Event Log Migration Guide | `/ROME_framework_maintenance/migration/MIGRATION-GUIDE.md` | Complete |
| ROME-MIG-002 | State Schema v1 → Increment Model | `/ROME_framework_maintenance/migration/ROME-MIG-002-state-v1-to-increments.md` | Active |

### Review Documents (Temporary)

| UID | Document | Location | Status |
|-----|----------|----------|--------|
| ROME-REV-002 | ~~Git Activity Tracking Review~~ | ~~Deleted~~ — temporary review, work concluded | Deprecated |
| ROME-REV-003 | ~~Activity Log Compliance Review~~ | ~~Deleted~~ — temporary review, work concluded | Deprecated |
| ROME-REV-004 | ~~Activity Log MCP Source Review~~ | ~~Deleted~~ — temporary review, work concluded | Deprecated |
| ROME-REV-005 | AORDL Ingest Pipeline Gap Review | `/ROME_framework_maintenance/reviews/aordl-ingest-pipeline-gap-review.md` | Review |

---

## Allocation Rules

### New UID Allocation

1. Check this registry for next available number in category
2. Reserve UID by adding entry to this document
3. Create document with reserved UID
4. Update registry entry with location and status

### UID Persistence

- UIDs are **permanent** - never reassigned after allocation
- Deprecated documents retain their UID
- Document relocation updates location in registry, UID unchanged

### Reserved Ranges

| Range | Purpose |
|-------|---------|
| ROME-*-000 | Reserved (never use) |
| ROME-REV-* | Temporary documents, may be recycled after 90 days |

---

## Maintenance

### Update Triggers

This registry MUST be updated when:
- New document created
- Document relocated
- Document status changes
- Document deprecated

### Responsibility

- Framework Analyst & Architect maintains this registry
- Robots creating documents must request UID allocation

---

## Revision History

| Version | Date | Summary of Changes |
|---------|------|-------------------|
| 1.0 | 2025-11-21T00:00:00Z | Initial registry creation |
| 1.1 | 2025-11-21T00:00:00Z | Updated ROME-PHASE-001 and ROME-ROBOT-001 status to Draft |
| 1.2 | 2025-11-21T00:00:00Z | Added ROME-GOV-007 (Framework Fidelity) |
| 1.3 | 2025-11-24T00:00:00Z | Updated ROME-ROBOT-003 (PMA) and ROME-ROBOT-006 (Clara) status to Draft |
| 1.4 | 2025-11-24T00:00:00Z | Added ROME-ROBOT-009 (Lucien), updated ROME-PHASE-005 status to Draft |
| 1.5 | 2025-11-24T00:00:00Z | Added ROME-ROBOT-010 (Ashok), updated ROME-ROBOT-008 (Reena) and ROME-PHASE-006 status to Draft |
| 1.6 | 2025-11-24T00:00:00Z | Updated ROME-ROBOT-007 (Charlie) status to Draft |
| 1.7 | 2025-11-24T00:00:00Z | Updated ROME-ROBOT-002 (Talib) and ROME-ROBOT-005 (Sarah) status to Draft |
| 1.8 | 2025-11-24T00:00:00Z | Updated ROME-ROBOT-004 (Roma) status to Draft |
| 1.9 | 2025-11-24T00:00:00Z | Added ROME-PROC-006 (Quality Gate Protocol) |
| 2.0 | 2025-12-18T00:00:00Z | Added PROP type code, registered ROME-PROP-001 through ROME-PROP-004 |
| 2.1 | 2025-12-18T00:00:00Z | Registered ROME-PROP-005, updated ROME-PROP-004 and ROME-PROP-005 status to Implemented |
| 2.2 | 2025-12-18T00:00:00Z | Registered ROME-PROP-006 (Integration Testing Framework) |
| 2.3 | 2025-12-18T00:00:00Z | Registered ROME-PROP-007 (Event Log Activity Tracking) |
| 2.4 | 2025-12-18T00:00:00Z | Registered ROME-GOV-008 (Activity Log Format) |
| 2.5 | 2025-12-18T00:00:00Z | Added MIG type code, registered ROME-MIG-001 (Migration Guide), updated ROME-PROP-007 status to "In Progress (40%)" |
| 2.6 | 2026-01-07T00:00:00Z | Registered ROME-PROP-008 (Phase-Based Plugin Architecture) |
| 2.7 | 2026-02-24T00:00:00Z | Updated locations for ROME-PROP-023 operational/governance separation. Added ROME-GOV-BASELINE-A/B/C tiered baselines. Deprecated ROME-GOV-BASELINE. |
| 2.8 | 2026-02-25T00:00:00Z | Registered ROME-GOV-010 (Document Taxonomy). Resolved UID conflict: document-taxonomy.md reassigned from ROME-GOV-008 to ROME-GOV-010. |
| 2.9 | 2026-02-27T00:00:00Z | Registered ROME-PROP-026 (Change Management & Compliance Completeness). Reserved ROME-GOV-011 (Git Conventions) per PROP-026 Phase B. |
| 3.0 | 2026-02-27T00:00:00Z | ROME-PROP-026 Phase A: Registered ROME-PROP-015 (moved from implemented-proposals/ to proposals/, status corrected to Proposal). |
| 3.1 | 2026-02-27T00:00:00Z | ROME-PROP-026 implemented: updated PROP-026 status to Implemented, updated location to implemented-proposals/. Updated ROME-GOV-011 status from Reserved to Draft. |
| 3.2 | 2026-02-27T00:00:00Z | Added SPEC type code. Registered ROME-SPEC-SKILL-FRAMEWORK and ROME-SPEC-SUBAGENT-FRAMEWORK (found unregistered during fidelity check). |
| 3.3 | 2026-02-27T00:00:00Z | Registered ROME-PROP-027 (Framework Versioning). |
| 3.4 | 2026-02-27T00:00:00Z | ROME-PROP-027 implemented: updated status to Implemented, path updated to implemented-proposals/. |
| 3.5 | 2026-02-27T00:00:00Z | Housekeeping: deleted ROME-SPEC-SKILL-FRAMEWORK and ROME-SPEC-SUBAGENT-FRAMEWORK (Node.js-era specs, superseded by PROP-011/019/020/021). Marked Deprecated. |
| 3.6 | 2026-02-27T00:00:00Z | Registered ROME-PROP-028 (P5 Implementation Proposal Gate). |
| 3.7 | 2026-02-28T00:00:00Z | Registered ROME-PROP-029 (P5 Completion Enforcement — composite PHASE-5 event, GATE-P5 mandate, zero-timestamp rejection). |
| 3.8 | 2026-03-03T20:00:00Z | Registered ROME-PROP-030 (Roma Robot Documentation Restructure — monolith split, proposal ref removal, capability-based rollback). |
| 3.9 | 2026-03-04T00:00:00Z | Framework v1.2.1: PROP-030 implemented (Roma doc restructure), proposal reference removal sweep across 20+ operational docs. PATCH bump — no breaking changes. |
| 4.44 | 2026-12-11T00:00:00Z | PROP-066 (§3.3) and PROP-067 implemented (v4.0.0 "Trajan" — MAJOR) and moved to implemented-proposals/. Registered ROME-MIG-3.6.3-4.0.0; ROME-MIG-3.6.2-3.6.3 repointed to the maintenance archive. |
| 4.43 | 2026-12-10T00:00:00Z | PROP-066 §3.2 implemented (v3.6.3 — PATCH): budget reports INACTIVE when spend is not measured; proposal stays Draft for §3.1/§3.3. Registered ROME-MIG-3.6.2-3.6.3; ROME-MIG-3.6.1-3.6.2 repointed to the maintenance archive. |
| 4.42 | 2026-12-10T00:00:00Z | PROP-065 implemented (v3.6.2 — PATCH) and moved to implemented-proposals/. ROME-GOV-008 and ROME-GOV-009 Withdrawn (activity-log server retired). Registered ROME-MIG-3.6.1-3.6.2; ROME-MIG-3.6.0-3.6.1 repointed to the maintenance archive. |
| 4.41 | 2026-12-10T00:00:00Z | Registered ROME-DISC-005 (external critique of v3.5.0, verified against v3.6.1) and draft proposals ROME-PROP-065 (retired infrastructure and repo hygiene; PATCH), ROME-PROP-066 (measured budget; MINOR; depends on PROP-067 §2.1), ROME-PROP-067 (harness-enforced records and native agent files; MAJOR). |
| 4.40 | 2026-12-05T00:00:00Z | PROP-064 implemented (v3.6.1 — PATCH) and moved to implemented-proposals/. Registry moved to ROME_framework_maintenance/governance/; governance paths repointed; ROME-PRIN-001 to docs/foundation/; past MIG rows repointed to the maintenance archive; ROME-MIG-3.0.0-3.1.0 … 3.4.0-3.5.0 registered (late). Registered ROME-MIG-3.6.0-3.6.1. |
| 4.39 | 2026-12-05T00:00:00Z | PROP-063 implemented (v3.6.0 "Antoninus" — MINOR) and moved to implemented-proposals/. Registered ROME-MIG-3.5.4-3.6.0. |
| 4.38 | 2026-12-05T00:00:00Z | PROP-062 implemented (v3.5.4 — PATCH) and moved to implemented-proposals/. Registered ROME-MIG-3.5.3-3.5.4. |
| 4.37 | 2026-12-05T00:00:00Z | PROP-061 implemented (v3.5.3 — PATCH) and moved to implemented-proposals/. Registered ROME-MIG-3.5.2-3.5.3. |
| 4.0 | 2026-03-05T00:00:00Z | Registered ROME-PROP-034 (Phase Plugin Consolidation — retire phase plugins, elevate content to robot plugins and framework standards). Registered ROME-REV-005 (AORDL Ingest Pipeline Gap Review). |
| 4.36 | 2026-12-05T00:00:00Z | Registered ROME-PROP-064 (maintainer material out of the shipped tree; PATCH; lands after PROP-061–063). Header version/date corrected: was 4.33 / 2026-09-25 while the log reached 4.35. |
| 4.35 | 2026-10-28T00:00:00Z | Registered ROME-PROP-062 (skill catalogue reconciliation across all roles: ~100 phantom skill citations, 23 uncited skills, Parse Server retired by sponsor decision, five CR-protocol skills retired, three gate skills added, fidelity 8d) and ROME-PROP-063 (tandem AORDL validation, Node + clean-room Go, divergence = INCONCLUSIVE + blocker; AX-43 proposed; MINOR). |
| 4.34 | 2026-10-28T00:00:00Z | Registered ROME-PROP-061 (Clara is a P3 producer dispatched by Roma — seven verified inconsistencies across agent-roles-standard, gate-decision-standard, clara/pma/roma mode docs and the integration test fixture; doc-and-test-only PATCH proposed). |
| 4.33 | 2026-09-25T00:00:00Z | Registered ROME-DISC-004 (Anthropic agent literature review — nine sponsor-supplied sources read against ROME; 28 candidates grouped for triage, none adopted). |
| 4.32 | 2026-09-24T00:00:00Z | PROP-060 v1.2: code-review pass found eight defects in the proposal's own fix (including a false AC3 claim, and P5 producer docs never updated to the checker their own file was fixed to expect); all eight fixed, plus seven more instances of the same PHASE-N entry-criteria pattern found across every P3/P4/P5 producer during verification. |
| 4.31 | 2026-09-24T00:00:00Z | PROP-060 v1.1: same-session sweep of every file named in DEFECT-003 D1's secondary list (bootstrap, clara, pma, lucien, five roma procedures, talib/ROBOT.md, one sarah skill). Closes D1-D5 in full. D6 (fidelity check 8a) still open, three low-confidence items left unresolved, sarah/ROBOT.md skill-list drift left as a new unregistered finding. |
| 4.30 | 2026-09-24T00:00:00Z | PROP-060 implemented (v3.5.2 — PATCH) and moved to implemented-proposals/. Registered ROME-MIG-3.5.1-3.5.2. Closes ROME-DEFECT-003 D1/D2/D4/D5 for sarah/talib and D3 (TRACEABILITY.md retired); D6 and a further 12-file sweep left open, scoped in PROP-060 §3.5. |
| 4.29 | 2026-09-24T00:00:00Z | Registered ROME-DEFECT-003 (role-doc cutover residue after PROP-058/059 — six open defects from a cross-session report, re-verified). |
| 4.28 | 2026-09-22T00:00:00Z | PROP-059 implemented (v3.5.1 — PATCH) and moved to implemented-proposals/. Registered ROME-MIG-3.5.0-3.5.1. Companions: ontology 1.11 (REL-27), lexicon 1.11, ROME-STD-AGENT-ROLES 1.3, orchestrator.md 5.3, fidelity check 8. |
| 4.27 | 2026-09-21T00:00:00Z | Registered ROME-PROP-059 (current-model alignment — draft for sponsor decision; appraisal against the Claude Opus 5 / Fable 5 / Fable 5.1 prompting guides). |
| 4.26 | 2026-09-17T00:00:00Z | Registered ROME-DEFECT-002 (framework document consistency — seven open defects from the 2026-09-17 read-through; six same-session fixes recorded). |
| 4.25 | 2026-09-17T00:00:00Z | ROME-GUIDE-001 marked Withdrawn (file deleted 2026-07-19, commit fcc53c79; registry still listed it Active). Backticks removed from the path in the v4.15 row so fidelity check 1 does not read it as a live entry. Header table row break repaired. Companions recorded: ontology v1.10, lexicon v1.10 (corrections). |
| 4.24 | 2026-09-11T00:00:00Z | PROP-058 implemented (v3.5.0 "Aurelius" — MINOR) and moved to implemented-proposals/. Registered ROME-REVIEW-PROP-058. Companions: ontology v1.9 (AX-40..42), lexicon v1.7, ROME-STD-TRACE 3.0, ROME-STD-GATE (PROP-058 notes), ROME-STD-AORDL 1.1, MIG-3.4.0→3.5.0. |
| 4.23 | 2026-09-10T00:00:00Z | Registered ROME-PROP-058 (derived traceability — restores PROP-041 §A2 as designed; stored matrix had no writer since v2.3.0). Header version corrected from stale 4.17 to match the log. |
| 4.22 | 2026-07-30T00:00:00Z | Registered ROME-DISC-003 (expedited changes — capture-first sponsor-directed edits with deferred gates; stub-precedent seal-block). |
| 4.21 | 2026-07-30T00:00:00Z | Added DISC type (discussion/review documents — decide nothing, precede proposals). Registered ROME-DISC-001 (OWL, published artifact) and ROME-DISC-002 (rule-bloat review, discussions/). |
| 4.20 | 2026-07-29T00:00:00Z | PROP-057 implemented (v3.4.0 "Hadrian" — MINOR) and moved to implemented-proposals/. Registered ROME-STD-FLOW (Active). Companions: ontology v1.8 (ENT-21, REL-25/26, AX-38/39), lexicon v1.8, MIG-3.3.1→3.4.0. |
| 4.19 | 2026-07-29T00:00:00Z | Registered ROME-PROP-057 (Formal Workflows — FLOW artifacts above AORDL; statechart-disciplined, journey-presented; AX-38/39 reserved). Draft. |
| 4.18 | 2026-07-28T00:00:00Z | PROP-056 implemented (v3.3.1 — PATCH) and registered; ROME-DEFECT-001 (field defect report, frob-admin-Bacon) archived to defect-reports/ and registered Closed. Backfilled missing v3.3.0 registrations: PROP-053 (Draft), PROP-054/055 (Implemented v3.3.0). Companions: ontology v1.7 (AX-36/37), lexicon v1.7 (Carve-Out), MIG-3.3.0→3.3.1. |
| 4.17 | 2026-07-17T00:00:00Z | PROP-051 and PROP-052 implemented (v3.2.0 — MINOR); moved to implemented-proposals/ and registered. Registered ROME-STD-TECHSPEC; ROME-GUIDE-002 promoted Draft → Active. Companion updates: ontology v1.5 (ENT-20, REL-22..24, AX-27..30), lexicon v1.4, GOV-006 v3.0 (per-row enforcement citations), gate-decision-standard v1.4. |
| 4.16 | 2026-07-17T00:00:00Z | Registered ROME-GUIDE-002 (Technical Spec Authoring — portable TDR guide, Draft; companion to ROME-PROP-052, activates with ROME-STD-TECHSPEC). |
| 4.15 | 2026-07-17T00:00:00Z | ROME-GUIDE-001 relocated to repo root (/REQUIREMENTS-AUTHORING-GUIDE.md) — sponsor-facing external document, sits beside GETTING-STARTED.md outside rome-core. |
| 4.14 | 2026-07-17T00:00:00Z | Added GUIDE type code; registered ROME-GUIDE-001 (Requirements Authoring for AORDL — portable, self-contained; quotes ROME-STD-AORDL rule lists verbatim). PROP-050 remains Draft (parked — sponsor prioritised the portable guide over intake conformance machinery). |
| 4.13 | 2026-07-17T00:00:00Z | Registered ROME-PROP-050 (Input Format Standard — zoned module docs, canonical domain lexicon, wireframe sidecars, authority-marker consistency AX-25). Draft; STD-INPUT UID reserved for implementation. |
| 4.12 | 2026-07-17T00:00:00Z | PROP-048 and PROP-049 implemented (v3.0.0 "Antoninus" — MAJOR); moved to implemented-proposals/. Registered ROME-MIG-002 (state v1 → increment model, auto-migrating). Lexicon v1.3 + ontology v1.3 companion changes (ENT-15..19, REL-14..21, AX-19..24). |
| 4.11 | 2026-07-17T00:00:00Z | Registered ROME-PROP-049 (Input Staging & Build-Out Decisions — sponsor-ordered stages, core-subsystem identification, stub ledger). Draft; companion to PROP-048. |
| 4.10 | 2026-07-16T00:00:00Z | Registered ROME-PROP-048 (First-Class Increments — fob-admin D15). Draft. |
| 4.9 | 2026-07-16T00:00:00Z | PROP-047 implemented (v2.8.0 "Hadrian"); moved to implemented-proposals/. Lexicon v1.2 + ontology v1.2 companion changes (Input/Surveyor/ICR terms; ENT-13/14, REL-11/12/13, AX-17/18). |
| 4.8 | 2026-07-16T00:00:00Z | Registered ROME-PROP-047 (Input Characterization & Reliability Gating — fob-admin D3/D4/D16). Draft. |
| 4.7 | 2026-07-16T00:00:00Z | PROP-045 and PROP-046 implemented (v2.7.0 "Trajan"); both moved to implemented-proposals/. |
| 4.6 | 2026-07-16T00:00:00Z | Registered ROME-PROP-045 (Verdict–Dispatch Binding — fob-admin D1) and ROME-PROP-046 (Integration Fact & Payload-Level Contracts — fob-admin D2/D8b). Both Draft. |
| 4.5 | 2026-07-16T00:00:00Z | PROP-008 conflict resolved (unflagged). Both files self-declare their `Document UID` header — no actual conflict; the v4.0 note was over-cautious. PROP-008 = "Framework Processing Speed Optimization" (title corrected to match the file). Registered PROP-018 = "Phase-Based Plugin Architecture" (self-declared UID), marked Superseded by PROP-034. Removed the conflict note. |
| 4.4 | 2026-07-16T00:00:00Z | PROP-044 implemented (v2.5.0 "Titus"); moved to implemented-proposals/. ONT-001's ASSERTED tier emptied (AX-12..16 → CHECKED). |
| 4.3 | 2026-07-16T00:00:00Z | Registered ROME-PROP-044 (Axiom Enforcement & Role-Model Alignment — draft; promotes ONT-001's ASSERTED axioms, deepens ENFORCED provenance to behaviour, aligns the `robot` data field). |
| 4.2 | 2026-07-15T00:00:00Z | PROP-043 implemented (v2.4.0). Added ONT type code; registered ROME-ONT-001 (Ontology & Axiom Set). Noted ROME-ENT/REL/AX as sub-document patterns scoped to ROME-ONT-001, not standalone entries. PROP-043 → Implemented, moved to implemented-proposals/. |
| 4.1 | 2026-07-15T00:00:00Z | v2.x reconciliation — registry had not been maintained since v1.2.1 and did not reflect the v2.0 restructure. Added STD and PLAN type codes. Registered the five standards (ROME-STD-AGENT-ROLES / AORDL / GATE / SECURITY / TRACE), the v2.x proposal line (ROME-PROP-035 through 043), and ROME-PLAN-035. Repointed ROBOT-001..010 from retired `robot-templates/<robot>/CLAUDE.md` to `agents/<agent>/ROBOT.md`; registered ROME-ROBOT-011 (Surveyor, previously unregistered). Marked PHASE-001..006 and PROC-005/006 Deprecated (life-cycle tree archived in v2.0). Marked REV-002/003/004 and PROP-023 Deprecated (files deleted). Corrected PROP-034 location to implemented-proposals/. Corrected the PROP-008 title/path (see the UID conflict note under Proposal Documents). |
