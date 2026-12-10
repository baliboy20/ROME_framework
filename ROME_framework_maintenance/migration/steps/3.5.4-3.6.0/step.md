# MIG-3.5.4→3.6.0 — tandem AORDL validation (PROP-063)

Document UID: ROME-MIG-3.5.4-3.6.0
Status: Active
Source: ROME-PROP-063 (v3.6.0)

## applies
conventionLevel `3.5.4` → `3.6.0`

## transforms
None mechanical. No state field or artifact format changes. The meaning of the
P1 `aordl` fact changes: it is accepted only from a tandem run of the Node and
Go validators (`data.source: "tandem"`, ROME-AX-43).

## gaps
- G1 `aordl-rerun` closes: **orchestrator**
  An `aordl` record written before v3.6.0 has no tandem source. The guard
  refuses it (`guard.js#canAdvance`). Before new P1 work in the active increment,
  Roma re-records it: `guard-cli verify <state> --ts <iso> --phase P1`. Sealed
  increments are untouched (ROME-AX-19).

## prerequisites
- Go 1.22 or later on PATH. `rome-doctor.cjs <project>` reports whether the Go
  validator builds and both validators pass the conformance corpus. Without Go,
  the `aordl` fact records UNAVAILABLE (INCONCLUSIVE) and P1 cannot complete.
- Third-party Go module, vendored in `lib/aordl-parser-go/vendor/`:
  `gopkg.in/yaml.v3` v3.0.1 (MIT and Apache-2.0). No other Go dependency.

## semantics
- Finding codes `AORDL-001`…`AORDL-021` (ROME-STD-AORDL §8.2) replace rule names
  as the identity of a finding; the old names stay on `--json-full` output.
- Re-validated with the v3.6.0 Node validator, 302 requirement files from
  earlier ROME projects gave the same pass/fail and the same rule sets as before.
  Results are expected not to move; a project whose re-run differs has met a
  §8 clarification (field types AORDL-021, non-mapping roots AORDL-020, escape
  sequences inside scanned strings) and should treat the new result as correct.
- A DIVERGENCE blocker is framework maintenance, not project rework.

## postconditions
- State loads clean; `conventionLevel = 3.6.0`.
- The active increment's `aordl` record, if any, carries `data.source: "tandem"`
  before its next P1 advance.

## Revision History
| Rev | Date (ISO 8601) | Summary |
|-----|------------------|---------|
| v1.0 | 2026-12-05 | Shipped with v3.6.0 per ROME-AX-35 (same-release migration step). |
