# MIG-3.5.1→3.5.2 — role-doc cutover fix (PROP-060)

Document UID: ROME-MIG-3.5.1-3.5.2
Status: Active
Source: ROME-PROP-060 (v3.5.2)

## applies
conventionLevel `3.5.1` → `3.5.2`

## transforms
None. v3.5.2 changes no state schema and no artifact format. It corrects
role-document prose (Sarah, Talib) to match behaviour the runtime already had
under PROP-058/059; no `state.json` field changes shape.

## gaps
None.

## semantics
- Sarah's GATE-P5 entry criteria and P5 matrix remedy now read as PROP-059/058
  intended from the start. A project gated under the pre-3.5.2 wording was
  gated correctly if its GATE-P5 in fact used the dispatch-record and scanned
  matrix (the runtime behaviour, unaffected by this release) — this release
  fixes the document, not a prior gate decision. Nothing is re-gated (AX-19).
- `TRACEABILITY.md` is retired as a GATE-P5 requirement in Sarah's document.
  A project with existing `TRACEABILITY.md` files is not required to remove
  them; they are simply no longer checked.
