# MIG-3.5.3→3.5.4 — skill catalogue reconciliation (PROP-062)

Document UID: ROME-MIG-3.5.3-3.5.4
Status: Active
Source: ROME-PROP-062 (v3.5.4)

## applies
conventionLevel `3.5.3` → `3.5.4`

## transforms
None. No state schema or artifact format changes.

## gaps
None.

## semantics
- Role documents now cite only skills that exist. Earlier runs that followed
  instructions to call nonexistent skills produced whatever the instance did
  instead; their artifacts are not re-checked (AX-19).
- `technical-specs.md` (P4) is retired. A project with an existing
  `ARTIFACTS/_config/technical-specs/technical-specs.md` keeps it; it is no
  longer produced or checked. Its content now lives in the scaffolding manifest.
- `CR-###.yaml` files and their skills are retired; PROP-054's change queue
  (v3.3.0) replaced them. Existing CR files are history.
- Parse Server is no longer a technology ROME targets. Projects built on it keep
  their code; no expert pack or skill supports it from this release.
