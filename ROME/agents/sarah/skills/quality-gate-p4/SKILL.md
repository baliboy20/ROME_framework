# Quality Gate P4

**ID**: quality-gate-p4
**Category**: Quality Gate
**Phase**: GATE-P4 (Configuration → Generation transition)
**Robot**: Sarah

## Purpose

Decide GATE-P4: confirm the mechanical facts P4 requires are recorded and passing,
then judge what no checker can.

## Inputs

- `state.json` — active increment: `dispatch[]`, `verification.P4`, AIB-P4 response
- `ARTIFACTS/_config/scaffolding-plans/scaffolding-manifest.md`
- `ARTIFACTS/_config/` — environment, CI/CD and build configuration; phase4-handover.md
- `ARTIFACTS/_design/design-decisions/actionlist.md`

## Outputs

- Verdict APPROVE or BLOCK in the structured return
- Blockers (BLOCK only), each naming the responsible role

## A. Required facts

P4 requires `secrets`, `traceability`, `sponsorInfra`, `tdrConformance`
(`lifecycle.js` `PHASES[].requires`; ROME-AX-08).

1. For each key, confirm `state.verification.P4[key]` is recorded AND passing.
2. Do not re-run the checks.
3. Any fact missing, failing or INCONCLUSIVE → BLOCK, quoting the guard's wording.

## B. Judgement checklist

| Check | BLOCK when |
|-------|------------|
| Dispatch record | No COMPLETE `dispatch[]` entry for P4 |
| Workspaces | A workspace in actionlist.md is not scaffolded, or the manifest omits its stack, structure, build commands or environment variables |
| Environment parity | The manifest's `devRuntimeDiffers` field is absent, or a dev/prod difference is not declared (ROME-AX-28) |
| Secrets by design | A secret is read from a file committed to the repo, or the design depends on one; a clean scan alone does not pass this |
| Dependencies | A dependency is unversioned or has an unresolved conflict |
| Handover | phase4-handover.md absent or lacks getting-started instructions |

## C. Verdict

Return APPROVE only when A and B pass. Otherwise return BLOCK with one blocker per
failure, assigned to Lucien. Cite the files and records read. Roma records the
verdict through the guard, bound to this dispatch (ROME-AX-03); Sarah does not
write `state.json`.
