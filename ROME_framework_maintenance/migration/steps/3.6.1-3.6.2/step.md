# MIG-3.6.1→3.6.2 — retired infrastructure leaves the role documents (PROP-065)

Document UID: ROME-MIG-3.6.1-3.6.2
Status: Active
Source: ROME-PROP-065 (v3.6.2)

## applies
conventionLevel `3.6.1` → `3.6.2`

## declaration
no-op. No state schema, artifact format or fact meaning changes.

## transforms
None.

## gaps
None.

## semantics
- The `activity-log-file` MCP server, ROME-GOV-008 and ROME-GOV-009 are
  removed. `state.json#audit` was already the only audit record the engine
  writes; nothing read the log. A project's `.rome/` vendored from an older
  release keeps its copy of the server; nothing calls it.
- Role instances never write `state.json` or a log; blockers and amendments
  go in the structured return (baseline-universal 2.0). This restates what
  the engine already did since PROP-035/059.
- The root `.mcp.json` reads the Seez path from `SEEZ_MCP_PATH`.
