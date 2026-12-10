# MIG-3.6.2→3.6.3 — the budget reports INACTIVE when spend is not measured (PROP-066 §3.2)

Document UID: ROME-MIG-3.6.2-3.6.3
Status: Active
Source: ROME-PROP-066 §3.2 (v3.6.3)

## applies
conventionLevel `3.6.2` → `3.6.3`

## declaration
no-op. No state schema or artifact format change: `budget.measured` is
optional and absent means `false`.

## transforms
None.

## gaps
None.

## semantics
- A project with a spend limit (`--budget`) and no measured spend now gets
  INACTIVE from the budget policy, where it got PROCEED. Nothing in the
  framework measured spend before this release either; only the report changes.
- Roma calls `guard-cli budget` and tells the sponsor once that the limit is
  not enforced.
