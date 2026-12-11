# Quality Gate P1

**ID**: quality-gate-p1
**Category**: Quality Gate
**Phase**: GATE-P1 (Requirements → Analysis transition)
**Robot**: Sarah

## Purpose

Decide GATE-P1: confirm the mechanical facts P1 requires are recorded and passing,
then judge what no checker can.

## Inputs

- `state.json` — active increment: `dispatch[]`, `verification.P1`
- `ARTIFACTS/_requirements/` — REQ-*.yaml, FLOW-### files, phase1-handover.md

## Outputs

- Verdict APPROVE or BLOCK in the structured return
- Blockers (BLOCK only), each naming the responsible role

## A. Required facts

P1 requires `aordl`, `traceability`, `flowValidation` (`lifecycle.js`
`PHASES[].requires`; ROME-AX-08).

1. For each key, confirm `state.verification.P1[key]` is recorded AND passing.
2. Do not re-run the checks. `aordl` comes from the tandem run of the Node and
   Go validators (ROME-AX-43); its record carries `data.source: "tandem"` and
   `data.result` PASS, FAIL, DIVERGENCE or UNAVAILABLE. Sarah does not
   re-validate AORDL structure.
3. Any fact missing, failing or INCONCLUSIVE → BLOCK, quoting the guard's wording
   (`guard-cli check` output).
4. An `aordl` record with result DIVERGENCE or UNAVAILABLE is INCONCLUSIVE →
   BLOCK, and say plainly that it is a framework problem (validators disagree or
   one could not run), not a fault in Talib's requirements.

## B. Judgement checklist

| Check | BLOCK when |
|-------|------------|
| Dispatch record | No COMPLETE `dispatch[]` entry for P1 |
| Requirement clarity | An intent is ambiguous to a reader who did not write it, or an actor is generic ("User", "System") |
| Anti-patterns | UI language ("click", "dropdown") or implementation language ("POST /api", "JOIN") in a requirement |
| Open questions | Any OpenQuestion not RESOLVED, or a decision without decisionDate/decisionBy |
| Flows | A Flow is not sponsor-confirmed, or flows were omitted without a recorded sponsor omission (ROME-AX-38) |
| Handover | phase1-handover.md absent or missing a required section |

## C. Verdict

Return APPROVE only when A and B pass. Otherwise return BLOCK with one blocker per
failure, assigned to Talib. Cite the files and records read (Core Principle,
QA-validator.md). Put the verdict in the return's `verdict` field
(`{gate: "GATE-P1", decision, reasons}`); the harness records the verdict from your return, bound to this dispatch (ROME-AX-03, PROP-067). Sarah does not write `state.json`.

---

## Revision History

| Rev | Date (ISO 8601) | Summary |
|-----|------------------|---------|
| 1.1 | 2026-12-11T00:00:00Z | ROME-PROP-067: verdict goes in the return's `verdict` field; the harness records it bound to the dispatch (PROP-067). |
