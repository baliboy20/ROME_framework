# MIG-3.5.2→3.5.3 — Clara role kind and dispatch (PROP-061)

Document UID: ROME-MIG-3.5.2-3.5.3
Status: Active
Source: ROME-PROP-061 (v3.5.3)

## applies
conventionLevel `3.5.2` → `3.5.3`

## transforms
None. v3.5.3 changes no state schema and no artifact format. It corrects
standards and role-document prose to match `lifecycle.js` and
`verification.js#checkDesignAssets`, which already treated Clara as a P3
producer.

## gaps
None.

## semantics
- Clara is a P3 producer dispatched by Roma, not a validator spawned by PMA.
  A project whose P3 had PMA start Clara with `Task(...)` has a Clara return
  with no dispatch record (`RETURN_UNMATCHED` audit). That record is left as
  it is; nothing is re-gated (AX-19).
