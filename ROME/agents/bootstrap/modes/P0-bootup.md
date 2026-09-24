# Bootstrap P0 Mode: Project Bootup

| Field | Value |
|-------|-------|
| **Mode UID** | bootstrap:P0-bootup |
| **Phase** | P0 (Bootup) |
| **Plugin** | rome-p0-bootup |
| **Version** | 1.2.0 |

---

## Phase-Specific Purpose

Initialize new ROME projects by creating the required folder structure, robot workspaces, ROME symlink, and validating MCP server connectivity.

## Prerequisites

Before starting, confirm:
- [ ] ROME framework location known (e.g., `/path/to/ROME`)
- [ ] Project name defined
- [ ] Project path determined
- [ ] MCP servers running (activity-log-file, Seez)

**Auto-Config:** If launched via `ignite_bootstrap-robot.sh`, check for `.bootstrap-config` file in current directory - it contains PROJECT_NAME, PROJECT_PATH, and ROME_PATH.

## ROME Setup Modes

**Copied Mode (Recommended for Production):**
```bash
# Copy ROME into project first
mkdir my-project
cp -r /path/to/ROME my-project/
cd my-project
# Run bootstrap (will detect existing ROME directory)
```

**Benefits:**
- Version isolated (framework locked at project creation)
- Portable (self-contained project)
- Stable (framework updates won't break project)
- Production-ready (no external dependencies)

**Symlink Mode (Framework Development):**
```bash
# Bootstrap creates symlink to shared ROME
mkdir my-project
cd my-project
# Run bootstrap with ROME_PATH set
```

**Benefits:**
- Single ROME installation
- Framework updates automatically available
- Smaller disk footprint

**Note:** Bootstrap script auto-detects which mode by checking if `ROME/` directory exists.

---

## Bootstrap Procedure

### Step 1: Create Project Structure

Execute the following script (copy and run in terminal, or have Claude execute via Bash):

```bash
#!/bin/bash
# ROME v10 Project Bootstrap
# Usage: Set PROJECT_NAME, PROJECT_PATH, ROME_PATH then run
# Or source .bootstrap-config if it exists

# Check for auto-config from ignite script
if [ -f ".bootstrap-config" ]; then
    source .bootstrap-config
    echo "Loaded config: $PROJECT_NAME at $PROJECT_PATH"
else
    PROJECT_NAME="[your_project_name]"
    PROJECT_PATH="[/absolute/path/to/project]"
    ROME_PATH="[/absolute/path/to/ROME]"
fi

set -e

echo "Creating ROME v10 project: $PROJECT_NAME"

# Validate ROME path
if [ ! -f "$ROME_PATH/rome-core/docs/foundation/lexicon.md" ]; then
    echo "ERROR: Invalid ROME path: $ROME_PATH"
    exit 1
fi

# Create main project directory
mkdir -p "$PROJECT_PATH"

# Setup ROME (copy or symlink)
if [ -d "$PROJECT_PATH/ROME" ]; then
    echo "✓ ROME directory already present (copied mode - version isolated)"
    # Validate it's actually ROME
    if [ ! -f "$PROJECT_PATH/ROME/rome-core/docs/foundation/lexicon.md" ]; then
        echo "ERROR: ROME directory exists but appears invalid"
        exit 1
    fi
else
    ln -s "$ROME_PATH" "$PROJECT_PATH/ROME"
    echo "✓ Created ROME symlink (linked mode - shared framework)"
fi

# Create .rome-project.json
cat > "$PROJECT_PATH/.rome-project.json" << EOF
{
  "projectName": "$PROJECT_NAME",
  "createdAt": "$(date -u +"%Y-%m-%dT%H:%M:%SZ")",
  "romeVersion": "10",
  "currentPhase": "P00-bootup",
  "phaseStatus": {
    "P00-bootup": "IN_PROGRESS",
    "P01-ingest": "NOT_STARTED",
    "P02-analysis": "NOT_STARTED",
    "P03-design": "NOT_STARTED",
    "P04-config": "NOT_STARTED",
    "P05-generation": "NOT_STARTED"
  }
}
EOF
echo "✓ Created .rome-project.json"

# Create robots/ directory (workspaces created on-demand)
mkdir -p "$PROJECT_PATH/robots"
cat > "$PROJECT_PATH/robots/README.md" << 'ROBOTS_README'
# Robot Workspaces

**With plugin architecture, robots create workspaces on-demand when first used.**

## Usage

When you open an agent from a plugin (e.g., `ROME/rome-p1-aordl/agents/talib/AGENT.md`), the robot creates its workspace folder automatically:

```
robots/<robot_name>/
  ├── .claude/            # Claude Code settings
  └── notes/              # Working documents
      ├── current_work.md
      ├── completed.md
      └── blockers.md
```

## Agent Locations

Agents live in agents, referenced by phase plugins:

- **P0:** `ROME/agents/bootstrap/`
- **P1:** `ROME/agents/talib/` (P1 mode)
- **P2:** `ROME/agents/talib/` (P2 mode)
- **P3:** `ROME/agents/pma/`, `ROME/agents/clara/`
- **P4:** `ROME/agents/lucien/`
- **P5:** P5 robots per project capability configuration (default: `ROME/agents/ashok/`, `reena/`, `charlie/`)
- **QA:** `ROME/agents/sarah/`
- **Core:** `ROME/agents/roma/`

## Working Documents

Per ROME-GOV-BASELINE:

- **Working docs** (`robots/*/notes/`): Scratch analysis, drafts
- **Formal artifacts** (`ARTIFACTS/`): Phase deliverables

Draft in `notes/`, promote to `ARTIFACTS/` when validated.
ROBOTS_README
echo "✓ Created robots/ directory (on-demand workspaces)"

# Create SOURCE/ directory
mkdir -p "$PROJECT_PATH/SOURCE/tests"
mkdir -p "$PROJECT_PATH/SOURCE/config"
touch "$PROJECT_PATH/SOURCE/.gitkeep"
echo "✓ Created SOURCE/"

# Create _user_input/ directory
mkdir -p "$PROJECT_PATH/_user_input/raw-requirements"
touch "$PROJECT_PATH/_user_input/.gitkeep"
echo "✓ Created _user_input/"

# Create ARTIFACTS/ directory structure
ARTIFACT_DIRS=(
    "_requirements"
    "_design/architecture"
    "_design/design-assets"
    "_design/data-models"
    "_design/api-contracts"
    "_design/design-decisions"
    "_design/specs"
    "_config/technical-specs"
    "_config/environment-config"
    "_config/scaffolding-plans"
)

for dir in "${ARTIFACT_DIRS[@]}"; do
    mkdir -p "$PROJECT_PATH/ARTIFACTS/$dir"
    touch "$PROJECT_PATH/ARTIFACTS/$dir/.gitkeep"
done
echo "✓ Created ARTIFACTS/"

# Create .gitignore
cat > "$PROJECT_PATH/.gitignore" << 'GITIGNORE'
robots/*/notes/current_work.md
robots/*/notes/blockers.md
robots/*/.claude/settings.local.json
!**/.gitkeep
.DS_Store
Thumbs.db
.idea/
.vscode/
*.swp
GITIGNORE
echo "✓ Created .gitignore"

# Write rome-config.yaml (framework version declaration)
ROME_FW_VERSION=$(grep "^ROME_FRAMEWORK_VERSION=" "$ROME_PATH/rome-core/VERSION" 2>/dev/null | cut -d= -f2 || echo "unknown")
ROME_FW_DATE=$(grep "^ROME_FRAMEWORK_DATE=" "$ROME_PATH/rome-core/VERSION" 2>/dev/null | cut -d= -f2 || echo "")
cat > "$PROJECT_PATH/ARTIFACTS/rome-config.yaml" << EOF
rome_framework_version: "$ROME_FW_VERSION"
rome_framework_date: "$ROME_FW_DATE"
project_name: "$PROJECT_NAME"
created_at: "$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
EOF
echo "✓ Created ARTIFACTS/rome-config.yaml (framework v$ROME_FW_VERSION)"

echo ""
echo "=========================================="
echo "Project '$PROJECT_NAME' created at: $PROJECT_PATH"
echo "=========================================="
```

### Step 2: Validate MCP Server Requirements

**Read plugin requirements:**

Check `ROME/rome-p0-bootup/.claude-plugin/plugin.json` for required MCP servers.

**Test each required server:**

```javascript
// Validate activity-log-file MCP server
try {
  mcp__activity-log__get_statistics()
  console.log("✓ activity-log-file available")
} catch (error) {
  console.error("✗ activity-log-file UNAVAILABLE")
  throw new Error("Required MCP server unavailable")
}

// Validate Seez MCP server
try {
  mcp__Seez__list_tabs()
  console.log("✓ Seez available")
} catch (error) {
  console.error("✗ Seez UNAVAILABLE")
  throw new Error("Required MCP server unavailable")
}

console.log("\n✅ All required MCP servers validated")
```

### Step 3: Confirm State

`state.json` already exists — `rome-start.cjs` creates it before bootstrap runs
(PROP-059 §5 decision 3: the orchestrator, not the producer, writes the phase
record). Confirm it is present and readable; there is nothing for bootstrap to
initialize here.

```bash
test -f "ARTIFACTS/_orchestration/state.json" && echo "✓ state.json present"
```

### Step 4: Notify Sponsor

```bash
terminal-notifier -title "ROME: Bootup Complete" -message "Project $PROJECT_NAME bootstrapped successfully." -sound Ping
```

### Step 5: Complete Phase and Hand Off

**Return to the orchestrator.** Bootstrap's structured return tells Roma the
phase is done; Roma writes the `dispatch[]` entry for P0 with status COMPLETE
in `state.json` (the same mechanism used for every later phase — bootstrap is
not a special case).

**Update `.rome-project.json`:**

Update currentPhase to "P01-ingest" and mark P00-bootup as COMPLETED.

**Hand off:** Notify Roma orchestrator that project is ready for Phase 1.

---

## Exit Criteria

Before marking bootup complete:
- [ ] All folders created per structure specification
- [ ] robots/ directory created with README.md
- [ ] ROME framework present (copied or symlinked)
- [ ] .rome-project.json created with correct metadata
- [ ] ARTIFACTS/rome-config.yaml written with framework version
- [ ] MCP server requirements validated
- [ ] state.json present and readable
- [ ] Sponsor notified

---

## Post-Bootstrap

After bootstrap completes:
1. All robots access ROME via read-only link at `[project]/ROME/`
2. Roma orchestrator takes over coordination
3. Sponsor materials go to `_user_input/raw-requirements/`
4. Phase 1 (Ingest) can begin

---

## Revision History

| Version | Date | Summary of Changes |
|---------|------|-------------------|
| 1.0.0 | 2026-01-28 | Extracted from rome-p0-bootup/agents/bootstrap/AGENT.md for agents architecture |
| 1.1.0 | 2026-02-27 | ROME-PROP-027: add rome-config.yaml write step to capture framework version at project creation |
| 1.2.0 | 2026-09-24 | ROME-PROP-060 §3.5 sweep: removed the activity-log file initialization and PHASE-0 append/query instructions (PROP-059 made the orchestrator, not the producer, write the phase record); bootstrap now confirms state.json exists rather than creating a parallel log. |
