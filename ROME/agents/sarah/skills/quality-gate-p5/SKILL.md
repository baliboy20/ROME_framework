# Quality Gate P5

**ID**: quality-gate-p5
**Category**: Quality Gate
**Phase**: GATE-P5 (Generation → Delivery transition)
**Robot**: Sarah

## Purpose

Decide GATE-P5: confirm the mechanical facts P5 requires are recorded and passing,
then judge what no checker can.

## Inputs

- `state.json` — active increment: `dispatch[]`, `verification.P5`, `stubs[]`, audit
- `ARTIFACTS/_design/` — topology, SPEC-### files, phase3-handover.md, actionlist.md
- `SOURCE/` — generated code and tests

## Outputs

- Verdict APPROVE or BLOCK in the structured return
- Blockers (BLOCK only), each naming the responsible role

## A. Required facts

P5 requires `executability`, `integration`, `testAdequacy`, `secrets`,
`contracts`, `traceability`, `matrix`, `tdrConformance` (`lifecycle.js`
`PHASES[].requires`; ROME-AX-08). The guard also refuses advance over an expired
stub (ROME-AX-24).

1. For each key, confirm `state.verification.P5[key]` is recorded AND passing.
   `matrix` is STRICT: every in-scope requirement `linked` by scanned source
   comments (ROME-AX-42). Use `/verify-traceability` to read the matrix.
2. Do not re-run the checks.
3. Any fact missing, failing or INCONCLUSIVE → BLOCK, quoting the guard's wording.

## B. Judgement checklist

| Check | BLOCK when |
|-------|------------|
| Dispatch records | A capability in tech-stack.yaml has no COMPLETE dispatch for its owning role, or a P5 role's implementation proposal has no recorded sponsor approval |
| Topology | The generated structure does not match the P3 topology (components, seams, dependencies) |
| Feature coverage | A feature in phase3-handover.md has no implementation, or a FUNC-### has no SPEC-### |
| Test adequacy, meaning | Tests pass but do not assert the requirement's outcomes and errors (a test that only calls the code is nominal) |
| Specs | A spec's Change Register holds an unresolved invalidation |
| Documentation | API documentation or setup instructions are missing |

## C. Verdict

Return APPROVE only when A and B pass. Otherwise return BLOCK with one blocker per
failure, assigned to the role owning the failing component. The remedy for an
unlinked requirement is a requirement-id comment at the implementing or testing
location, never a declared edge (PROP-058). Cite the files and records read. Put the
verdict in the return's `verdict` field (`{gate: "GATE-P5", decision, reasons}`); the harness records the verdict from your return, bound to this dispatch (ROME-AX-03, PROP-067). Sarah
does not write `state.json`.

---

## Revision History

| Rev | Date (ISO 8601) | Summary |
|-----|------------------|---------|
| 1.1 | 2026-12-11T00:00:00Z | ROME-PROP-067: verdict goes in the return's `verdict` field; the harness records it bound to the dispatch (PROP-067). |
