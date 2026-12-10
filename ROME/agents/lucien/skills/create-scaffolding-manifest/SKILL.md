# create-scaffolding-manifest

## Metadata
- **Skill ID**: create-scaffolding-manifest
- **Version**: 1.1.0
- **Tier**: 1
- **Phase**: P4 (Config)
- **Category**: Documentation
- **Plugin**: rome-p4-config@1.0.0

## Description

Creates scaffolding manifest documenting all created artifacts. Records, per workspace, the technical details P5 robots need: type, technology stack, owner robot, directory structure, build commands and environment variables. Lists workspaces, configuration files, CI/CD pipelines, environment files, environment setup instructions and pipeline overview, and provides verification checklist for GATE-P4 review.

The manifest does not carry implementation guidelines for P5. P5 reads P3 design, TDRs and expert packs for those.

## Parameters

### Required
- `actionlist_file` (string): Path to actionlist.md from P3 (workspace definitions)
- `tech_stack_file` (string): Path to tech-stack.yaml from P3 (stack per workspace)

### Optional
- `output_file` (string): Path to write scaffolding manifest
  - Default: ARTIFACTS/_config/scaffolding-plans/scaffolding-manifest.md

## Output

Returns scaffolding manifest document with these sections:

| Section | Content |
|---------|---------|
| Workspace details | Per workspace: type (application / api / data / shared), technology and framework, owner robot, directory structure, build commands, environment variables |
| Created artifacts | Workspaces, configuration files, CI/CD pipeline files, environment files, data workspace prepared for Ashok |
| Environment and pipeline | Environment setup instructions; pipeline overview, required secrets, pipeline file locations |
| Divergence | `devRuntimeDiffers: true\|false`, with `divergenceNote` when true (ROME-AX-28) |
| Verification checklist | Pass/fail per item, for GATE-P4 review |

## Related Skills

- scaffold-workspace, configure-environment, setup-cicd-pipeline, validate-workspace-structure

## Revision History

| Version | Date | Summary |
|---------|------|---------|
| 1.0.0 | 2026-01-07 | Skill definition created for rome-p4-config plugin |
| 1.1.0 | 2026-12-05 | ROME-PROP-062: absorbed the workspace-level content of the deleted `generate-technical-specs` skill (per-workspace type, stack, owner, directory structure, build commands, environment variables); added required `actionlist_file` and `tech_stack_file` inputs and an Output section table; "implementation guidelines for P5" dropped. Related Skills: `generate-technical-specs` removed. |
