# MIG-3.6.0→3.6.1 — maintainer material leaves the shipped tree (PROP-064)

Document UID: ROME-MIG-3.6.0-3.6.1
Status: Active
Source: ROME-PROP-064 (v3.6.1)

## applies
conventionLevel `3.6.0` → `3.6.1`

## declaration
no-op. No state schema, artifact format or fact meaning changes.

## transforms
None.

## gaps
None.

## semantics
- From v3.6.1 the shipped tree carries only this step. Earlier steps are read
  from the clone's `rome-v*` release tags (`git fetch --tags`). A project more
  than one boundary behind needs a git clone with tags; a zip download is
  refused with the reason (ROME-AX-35).
- A project's `.rome/` vendored from v3.6.1 no longer contains the governance
  documents, the fidelity script or past migration steps. Nothing at runtime
  read them. ROME-PRIN-001 (`core-principles.md`) is now under
  `docs/foundation/`.
