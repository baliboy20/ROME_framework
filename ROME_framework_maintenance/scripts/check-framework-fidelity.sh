#!/bin/bash
# ROME Framework Fidelity Check Script
# ROME-PROP-026 §G10 — Automates fidelity checks from ROME-GOV-007
#
# Usage:
#   ./check-framework-fidelity.sh           # Full check (checks 1-10)
#   ./check-framework-fidelity.sh --quick   # Quick check (skips checks 3 and 4)
#
# Output:
#   Prints results to stdout.
#   Exits 0 if all checks pass.
#   Exits 1 if any check fails.

# Note: NOT using set -euo pipefail — many subcommands (grep, find+exec) legitimately
# return non-zero when nothing matches. Errors handled explicitly per check.

QUICK=false
if [[ "${1:-}" == "--quick" ]]; then
  QUICK=true
fi

# Resolve the repo root (two levels up: ROME_framework_maintenance/scripts/ — PROP-064)
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROME_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
ROME_CORE="$ROME_ROOT/ROME/rome-core"
GOV_DIR="$ROME_ROOT/ROME_framework_maintenance/governance"
UID_REGISTRY="$GOV_DIR/uid-registry.md"
LEXICON="$ROME_CORE/docs/foundation/lexicon.md"
DOCS_DIR="$ROME_CORE/docs"
PROPOSALS_DIR="$ROME_ROOT/ROME_framework_maintenance/proposals"
IMPL_PROPOSALS_DIR="$ROME_ROOT/ROME_framework_maintenance/implemented-proposals"
VERSION_FILE="$ROME_CORE/VERSION"
ONTOLOGY="$ROME_CORE/docs/foundation/ontology.md"

FAIL_COUNT=0
WARN_COUNT=0

red()    { printf "\033[0;31m%s\033[0m\n" "$*"; }
green()  { printf "\033[0;32m%s\033[0m\n" "$*"; }
yellow() { printf "\033[0;33m%s\033[0m\n" "$*"; }
bold()   { printf "\033[1m%s\033[0m\n" "$*"; }

fail() { red "  FAIL: $*"; FAIL_COUNT=$((FAIL_COUNT + 1)); }
warn() { yellow "  WARN: $*"; WARN_COUNT=$((WARN_COUNT + 1)); }
pass() { green "  PASS: $*"; }

echo ""
bold "═══════════════════════════════════════════════════════"
bold " ROME Framework Fidelity Check"
bold " Date: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
if $QUICK; then
  bold " Mode: --quick (checks 1 and 2 only)"
else
  bold " Mode: full (all 4 checks)"
fi
bold "═══════════════════════════════════════════════════════"
echo ""

# ─────────────────────────────────────────────────────────
# CHECK 1: UID Registry Accuracy
# Find all docs with "Document UID" header; verify each is in uid-registry.md
# ─────────────────────────────────────────────────────────
bold "Check 1: UID Registry Accuracy"

if [ ! -f "$UID_REGISTRY" ]; then
  fail "uid-registry.md not found at expected path"
else
  MISSING_FROM_REGISTRY=0
  WRONG_PATH=0

  while IFS= read -r -d '' FILE; do
    # Use extended regex to capture full multi-segment UIDs (e.g. ROME-SPEC-SKILL-FRAMEWORK)
    DOC_UID=$(grep -m1 "Document UID.*ROME-" "$FILE" 2>/dev/null | grep -oE "ROME-[A-Z]+-[A-Z0-9][A-Z0-9-]*" | head -1)
    if [ -z "$DOC_UID" ]; then
      continue
    fi
    # Check UID is in registry
    if ! grep -q "$DOC_UID" "$UID_REGISTRY" 2>/dev/null; then
      fail "$DOC_UID found in $FILE but NOT in uid-registry.md"
      MISSING_FROM_REGISTRY=$((MISSING_FROM_REGISTRY + 1))
    fi
  done < <(find "$DOCS_DIR" "$GOV_DIR" -name "*.md" -print0 2>/dev/null)

  # Check registry entries point to existing files
  while IFS= read -r LINE; do
    REG_PATH=$(echo "$LINE" | grep -oE '`/[^`]+`' | tr -d '`' | head -1 || true)
    if [ -z "$REG_PATH" ]; then continue; fi
    FULL_PATH="$ROME_ROOT$REG_PATH"
    if [[ "$REG_PATH" == *"/"* ]] && [ ! -f "$FULL_PATH" ]; then
      # Only warn for non-deprecated entries
      if ! echo "$LINE" | grep -qi "deprecated\|superseded\|reserved"; then
        warn "Registry path does not exist: $REG_PATH"
        WRONG_PATH=$((WRONG_PATH + 1))
      fi
    fi
  done < <(grep "| ROME-" "$UID_REGISTRY" 2>/dev/null || true)

  if [ "$MISSING_FROM_REGISTRY" -eq 0 ] && [ "$WRONG_PATH" -eq 0 ]; then
    pass "All document UIDs registered; checked file paths"
  fi
fi
echo ""

# ─────────────────────────────────────────────────────────
# CHECK 2: Cross-Reference Validity
# Extract all ROME-*-### patterns from docs; verify each is in uid-registry.md
# ─────────────────────────────────────────────────────────
bold "Check 2: Cross-Reference Validity"

if [ ! -f "$UID_REGISTRY" ]; then
  fail "uid-registry.md not found — skipping"
else
  BROKEN_REFS=0
  # Extract all UID references from all docs (excluding registry itself)
  REFS=$(find "$DOCS_DIR" "$GOV_DIR" -name "*.md" ! -path "*uid-registry*" -exec grep -ohE "ROME-[A-Z]+-[A-Z0-9][A-Z0-9-]*" {} \; 2>/dev/null | sort -u || true)

  while IFS= read -r REF; do
    if [ -z "$REF" ]; then continue; fi
    # Skip general patterns like ROME-GOV-### (placeholders)
    if [[ "$REF" == *"###"* ]]; then continue; fi
    # Skip sub-document IDs scoped to ROME-ONT-001 (ROME-ENT/REL/AX-##). These
    # deliberately take no UID of their own — standards are meant to cite
    # ROME-AX-### freely (PROP-043 §4), so they must not warn here.
    if [[ "$REF" =~ ^ROME-(ENT|REL|AX)-[0-9]+$ ]]; then continue; fi
    if ! grep -q "$REF" "$UID_REGISTRY" 2>/dev/null; then
      warn "Referenced UID $REF not found in uid-registry.md"
      BROKEN_REFS=$((BROKEN_REFS + 1))
    fi
  done <<< "$REFS"

  if [ "$BROKEN_REFS" -eq 0 ]; then
    pass "All cross-references resolve in uid-registry.md"
  else
    warn "$BROKEN_REFS unregistered UID references found"
  fi
fi
echo ""

if $QUICK; then
  echo ""
  bold "Quick mode: skipping checks 3 and 4. Running check 5."
  echo ""
else

# ─────────────────────────────────────────────────────────
# CHECK 3: Terminology Drift
# Search for deprecated terms from lexicon
# ─────────────────────────────────────────────────────────
bold "Check 3: Terminology Drift"

# Match the deprecated Layer CONCEPT precisely, not the English word "layer".
# Fingerprint = the value syntax `layer:database|backend|frontend`. Bare "Layer"
# is intentionally NOT matched: it is ordinary architectural English ("system
# layers") and appears in every legitimate deprecation note ("formerly Layer").
DEPRECATED_PATTERNS=("layer:database" "layer:backend" "layer:frontend")
DRIFT_FOUND=0

for PAT in "${DEPRECATED_PATTERNS[@]}"; do
  # Search in docs (excluding lexicon, which owns the deprecation record)
  FILES=$(find "$DOCS_DIR" "$GOV_DIR" -name "*.md" ! -path "*lexicon*" -exec grep -l "$PAT" {} \; 2>/dev/null | tr '\n' ' ')
  if [ -n "$FILES" ]; then
    warn "Deprecated term '$PAT' still used in: $FILES"
    ((DRIFT_FOUND++)) || true
  fi
done

if [ "$DRIFT_FOUND" -eq 0 ]; then
  pass "No deprecated terminology drift detected in docs"
fi
echo ""

# ─────────────────────────────────────────────────────────
# CHECK 4: PROP-026 Consistency
# Verify PROP-015 is in proposals/, PROP-026 in registry,
# (4c, CHANGE_REQUEST type in activity-log-format.md, removed by PROP-065:
#  ROME-GOV-008 is withdrawn with the activity-log server)
# ─────────────────────────────────────────────────────────
bold "Check 4: ROME-PROP-026 Consistency"

# 4a: PROP-015 should be in proposals/, NOT implemented-proposals/
PROP015_PROPOSALS="$PROPOSALS_DIR/ROME-PROP-015-change-management.md"
PROP015_IMPL="$IMPL_PROPOSALS_DIR/ROME-PROP-015-change-management.md"

if [ -f "$PROP015_IMPL" ]; then
  fail "ROME-PROP-015 found in implemented-proposals/ — should be in proposals/ (it is not implemented)"
elif [ ! -f "$PROP015_PROPOSALS" ]; then
  warn "ROME-PROP-015 not found in proposals/ — may be missing"
else
  pass "ROME-PROP-015 correctly located in proposals/"
fi

# 4b: ROME-PROP-026 in uid-registry.md
if grep -q "ROME-PROP-026" "$UID_REGISTRY" 2>/dev/null; then
  pass "ROME-PROP-026 registered in uid-registry.md"
else
  fail "ROME-PROP-026 NOT registered in uid-registry.md"
fi

echo ""

fi  # end of non-quick checks

# ─────────────────────────────────────────────────────────
# CHECK 5: Framework Version File (ROME-PROP-027)
# Runs in both quick and full mode — fast structural check
# ─────────────────────────────────────────────────────────
bold "Check 5: Framework Version File"

if [ ! -f "$VERSION_FILE" ]; then
  fail "rome-core/VERSION not found — framework version undeclared (see ROME-PROP-027)"
else
  # Check required fields present
  for FIELD in ROME_FRAMEWORK_VERSION ROME_FRAMEWORK_DATE ROME_FRAMEWORK_STATUS; do
    if ! grep -q "^${FIELD}=" "$VERSION_FILE" 2>/dev/null; then
      fail "VERSION file missing required field: $FIELD"
    fi
  done

  # Validate SemVer format
  VER=$(grep "^ROME_FRAMEWORK_VERSION=" "$VERSION_FILE" | cut -d= -f2 | tr -d '[:space:]')
  if [[ ! "$VER" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    fail "ROME_FRAMEWORK_VERSION '$VER' is not valid SemVer (expected MAJOR.MINOR.PATCH)"
  else
    pass "Framework version: $VER"
  fi

  # Validate STATUS value
  STATUS=$(grep "^ROME_FRAMEWORK_STATUS=" "$VERSION_FILE" | cut -d= -f2 | tr -d '[:space:]')
  case "$STATUS" in
    stable|rc|dev) pass "Framework status: $STATUS" ;;
    *) fail "ROME_FRAMEWORK_STATUS '$STATUS' must be one of: stable, rc, dev" ;;
  esac
fi
echo ""

# ─────────────────────────────────────────────────────────
# CHECK 6: Axiom Enforcement Provenance (ROME-PROP-043 / ROME-AX-11)
# 6a: every module.js#function cited by an axiom must still exist (catches
#     renames and deletions).
# 6b: every ENFORCED axiom (AX-01..08) must retain a violation test tagged with
#     its ID in tests/axioms.test.cjs (PROP-044 Part A — behavioural provenance:
#     an axiom cannot silently lose its enforcement without a test failing).
# Neither proves the code is correct — but together they close the "exists but
# no longer enforces" gap. Runs in both quick and full mode.
# ─────────────────────────────────────────────────────────
bold "Check 6: Axiom Enforcement Provenance"

if [ ! -f "$ONTOLOGY" ]; then
  fail "ontology.md not found at expected path (ROME-ONT-001)"
else
  BAD_PROV=0
  CITATIONS=$(grep -oE '`[a-z0-9-]+\.js#[A-Za-z_][A-Za-z0-9_]*`' "$ONTOLOGY" 2>/dev/null | tr -d '`' | sort -u || true)

  if [ -z "$CITATIONS" ]; then
    warn "No module#function citations found in ontology.md — provenance unverifiable"
  else
    while IFS= read -r CITE; do
      [ -z "$CITE" ] && continue
      MODULE="${CITE%%#*}"
      FN="${CITE##*#}"

      MODULE_PATH=$(find "$ROME_CORE" -name "$MODULE" -not -path "*/node_modules/*" -print -quit 2>/dev/null)
      if [ -z "$MODULE_PATH" ]; then
        fail "Axiom cites $CITE but module '$MODULE' does not exist"
        BAD_PROV=$((BAD_PROV + 1))
        continue
      fi

      # Accept: function decl, arrow/expression assignment, or object-literal method
      if ! grep -qE "(function[[:space:]]+${FN}[[:space:]]*\()|(${FN}[[:space:]]*[:=][[:space:]]*(async[[:space:]]+)?(function|\())" "$MODULE_PATH" 2>/dev/null; then
        fail "Axiom cites $CITE but function '$FN' not found in $MODULE"
        BAD_PROV=$((BAD_PROV + 1))
      fi
    done <<< "$CITATIONS"

    if [ "$BAD_PROV" -eq 0 ]; then
      CITE_COUNT=$(echo "$CITATIONS" | grep -c . || true)
      pass "6a: all $CITE_COUNT axiom provenance citations resolve"
    fi
  fi

  # 6b: every ENFORCED axiom must retain a tagged violation test somewhere under
  # orchestrator/tests/ (gate-time AX-01..08 in axioms.test.cjs; routing-time
  # AX-17..18 in routing-budget.test.cjs; increment/staging AX-19..24 in
  # increments.test.cjs — AX-20 is CHECKED, its tagged test exists but is not
  # demanded here).
  TESTS_DIR="$ROME_CORE/orchestrator/tests"
  ENFORCED_AXIOMS="AX-01 AX-02 AX-03 AX-04 AX-05 AX-06 AX-07 AX-08 AX-14 AX-17 AX-18 AX-19 AX-21 AX-22 AX-23 AX-24 AX-26 AX-27 AX-29 AX-30 AX-31 AX-32 AX-34 AX-35 AX-36 AX-37 AX-38 AX-39 AX-43 AX-44 AX-45"
  if [ ! -d "$TESTS_DIR" ]; then
    fail "6b: orchestrator/tests not found — ENFORCED axioms have no behavioural provenance"
  else
    MISSING_TEST=0
    for AX in $ENFORCED_AXIOMS; do
      if ! grep -rq "$AX" "$TESTS_DIR" 2>/dev/null; then
        fail "6b: ENFORCED axiom $AX has no tagged violation test under orchestrator/tests/"
        MISSING_TEST=$((MISSING_TEST + 1))
      fi
    done
    if [ "$MISSING_TEST" -eq 0 ]; then
      NAX=$(echo "$ENFORCED_AXIOMS" | wc -w | tr -d ' ')
      pass "6b: all $NAX ENFORCED axioms retain a tagged violation test"
    fi
  fi
fi
echo ""

# ─────────────────────────────────────────────────────────
# Check 7: PROP-054/055 configuration provenance
# 7a: every agent ROBOT.md declares the consolidated MCP set (Seez inheritance
#     — PROP-054 Part C; AX-33 fidelity hook).
# 7b: migration boundary coverage (AX-35; rewritten by PROP-064) — see the block below.
# (was:) steps under rome-core/migrations/
#     form a contiguous chain from their lowest `from` to the current framework
#     version — no unreachable version.
# ─────────────────────────────────────────────────────────
bold "Check 7: Sub-Agent MCP Set & Migration Coverage"

AGENTS_DIR="$ROME_CORE/../agents"
MISSING_MCP=0
for ROBOT in "$AGENTS_DIR"/*/ROBOT.md; do
  [ -f "$ROBOT" ] || continue
  if ! grep -q "Seez" "$ROBOT"; then
    fail "7a: $(basename "$(dirname "$ROBOT")")/ROBOT.md does not declare the consolidated MCP set (Seez missing — PROP-054 Part C)"
    MISSING_MCP=$((MISSING_MCP + 1))
  fi
done
if [ "$MISSING_MCP" -eq 0 ]; then
  pass "7a: every ROBOT.md declares the consolidated MCP set (Seez inheritance)"
fi

MIG_DIR="$ROME_CORE/migrations"
ARCHIVE_DIR="$ROME_ROOT/ROME_framework_maintenance/migration/steps"
FW_VERSION=$(grep -E '^ROME_FRAMEWORK_VERSION=' "$ROME_CORE/VERSION" | cut -d= -f2)
# 7b (PROP-064): (i) the shipped tree holds exactly one step, ending at this
# version; (ii) the whole ladder from 3.0.0 composes from that step plus
# release tags, through rome-upgrade's own code; (iii) the maintenance archive
# holds a reading copy of every step.
SHIPPED=$(ls "$MIG_DIR" 2>/dev/null)
if [ "$(echo "$SHIPPED" | grep -c .)" -ne 1 ] || [ "${SHIPPED#*-}" != "$FW_VERSION" ]; then
  fail "7b: rome-core/migrations/ must hold exactly one step ending at v${FW_VERSION}; holds: $(echo $SHIPPED) (AX-35, PROP-064)"
else
  pass "7b(i): shipped tree holds one step, ${SHIPPED} (AX-35)"
fi
LADDER_TMP=$(mktemp -d)
node -e "const {createState,save}=require('$ROME_CORE/orchestrator/state');save('$LADDER_TMP/ARTIFACTS/_orchestration/state.json',createState({project:'fidelity-7b',frameworkVersion:'3.0.0',timestamp:'2026-01-01T00:00:00Z'}),'2026-01-01T00:00:00Z')"
LADDER_OUT=$(node "$ROME_CORE/orchestrator/rome-upgrade.cjs" "$LADDER_TMP" --ts 2026-01-01T00:00:00Z --to "$FW_VERSION" 2>&1)
if [ $? -eq 0 ]; then
  pass "7b(ii): ladder 3.0.0 → v${FW_VERSION} composes from the shipped step and release tags ($(echo "$LADDER_OUT" | grep -c ' from ') steps)"
else
  fail "7b(ii): ladder 3.0.0 → v${FW_VERSION} does not compose — $(echo "$LADDER_OUT" | grep -m1 'AX-35' | cut -c1-200)"
fi
rm -rf "$LADDER_TMP"
MISSING_ARCH=""
for B in $(echo "$LADDER_OUT" | grep -oE '[0-9]+\.[0-9]+\.[0-9]+→[0-9]+\.[0-9]+\.[0-9]+ from' | sed 's/→/-/; s/ from//'); do
  [ -f "$ARCHIVE_DIR/$B/step.md" ] || MISSING_ARCH="$MISSING_ARCH $B"
done
if [ -z "$MISSING_ARCH" ]; then
  pass "7b(iii): maintenance archive holds every ladder step"
else
  fail "7b(iii): ROME_framework_maintenance/migration/steps/ lacks:$MISSING_ARCH"
fi
echo ""

# ─────────────────────────────────────────────────────────
# Check 8: PROP-059 prompt hygiene. Runs in both quick and full mode.
# 8a: no role doc reintroduces the pre-cutover logging instructions removed by
#     PROP-059 (they contradicted the return contract).
# 8b: the agent-roles standard names model tiers by alias, never by version.
# 8c: every role directory resolves to a tier in model-tiers.json, and every
#     key in model-tiers.json is a real role directory.
# 8d: every skill a role doc cites exists under agents/<role>/skills/ (PROP-062).
# ─────────────────────────────────────────────────────────
bold "Check 8: Prompt Hygiene, Model Tiers, Skill Citations & MCP Servers (PROP-059/062/065)"

AGENTS_DIR="$ROME_CORE/../agents"
HYG=$(grep -rlE "MANDATORY FIRST ACTION|/log-phase-|mcp__activity_log__append" "$AGENTS_DIR" --include='*.md' 2>/dev/null || true)
if [ -z "$HYG" ]; then
  pass "8a: no role doc carries pre-cutover logging instructions"
else
  for H in $HYG; do fail "8a: ${H#$AGENTS_DIR/} carries a pre-cutover logging instruction (PROP-059 §2.4)"; done
fi

STD="$ROME_CORE/docs/standards/agent-roles-standard.md"
if awk '/^## 3\. Role catalog/,/^## 3b/' "$STD" | grep -qE "(Opus|Sonnet|Haiku|Fable) [0-9]"; then
  fail "8b: agent-roles-standard.md §3 names a model version; tiers are aliases (PROP-059 §2.1)"
else
  pass "8b: agent-roles-standard.md §3 names tiers by alias only"
fi

TIERS="$ROME_CORE/orchestrator/model-tiers.json"
if [ ! -f "$TIERS" ]; then
  fail "8c: model-tiers.json missing"
else
  TIER_FAIL=0
  for D in "$AGENTS_DIR"/*/; do
    R=$(basename "$D")
    if ! node -e "const t=require('$TIERS');process.exit((t.roles['$R']||t.default)?0:1)"; then
      fail "8c: role $R resolves to no tier"; TIER_FAIL=1
    fi
  done
  for K in $(node -e "console.log(Object.keys(require('$TIERS').roles).join(' '))"); do
    if [ ! -d "$AGENTS_DIR/$K" ]; then fail "8c: model-tiers.json names role '$K' with no agents/$K/"; TIER_FAIL=1; fi
  done
  [ "$TIER_FAIL" -eq 0 ] && pass "8c: every role resolves to a tier; every tier key is a role"
fi

SKILL_MISS=$(node "$SCRIPT_DIR/check-skill-citations.cjs" "$AGENTS_DIR" 2>&1)
if [ $? -eq 0 ]; then
  pass "8d: every skill a role doc cites exists under that role's skills/"
else
  fail "8d: role doc cites a skill with no skills/ directory — $SKILL_MISS (PROP-062)"
fi

MCP_MISS=$(node "$SCRIPT_DIR/check-mcp-servers.cjs" "$ROME_CORE/.." 2>&1)
if [ $? -eq 0 ]; then
  pass "8e: every MCP server named in role docs, shipped docs and manifests is allowed (Seez, Mermaid, context7)"
else
  fail "8e: retired or unknown MCP server named — $MCP_MISS (PROP-065)"
fi
echo ""

# ─────────────────────────────────────────────────────────
# Check 9: PROP-063 tandem AORDL validators. Runs in both quick and full mode.
# 9a: the Node validator matches every conformance case.
# 9b: the Go validator builds and matches every conformance case.
# 9c: every finding code in aordl-standard §8.2 has a positive corpus case.
# ─────────────────────────────────────────────────────────
bold "Check 9: Tandem AORDL Validators (PROP-063, AX-43)"

AORDL_LIB="$ROME_CORE/lib/aordl-parser"
for IMPL in node go; do
  OUT=$(node "$AORDL_LIB/run-conformance.cjs" --impl "$IMPL" 2>&1)
  RC=$?
  if [ $RC -eq 0 ]; then
    pass "9$([ $IMPL = node ] && echo a || echo b): $(echo "$OUT" | tail -1)"
  elif [ $RC -eq 2 ]; then
    fail "9$([ $IMPL = node ] && echo a || echo b): $IMPL validator could not run — $(echo "$OUT" | tail -1)"
  else
    fail "9$([ $IMPL = node ] && echo a || echo b): $IMPL validator disagrees with the conformance corpus — $(echo "$OUT" | grep -c MISMATCH) case(s)"
  fi
done

CODES=$(grep -oE '^\| AORDL-[0-9]{3} ' "$ROME_CORE/docs/standards/aordl-standard.md" | grep -oE 'AORDL-[0-9]{3}' | sort -u)
UNCOVERED=""
for C in $CODES; do
  if ! grep -lq "\"$C\"" "$AORDL_LIB"/conformance/*-pos-*/expected.json "$AORDL_LIB"/conformance/legacy-bad/expected.json 2>/dev/null; then UNCOVERED="$UNCOVERED $C"; fi
done
if [ -z "$UNCOVERED" ]; then
  pass "9c: every finding code ($(echo $CODES | wc -w | tr -d ' ')) has a positive conformance case"
else
  fail "9c: finding code(s) with no positive conformance case:$UNCOVERED"
fi
echo ""

# ─────────────────────────────────────────────────────────
# Check 10: PROP-067 Role Agent Files. Runs in both quick and full mode.
# 10a: the committed .claude/agents/rome-*.md match a fresh build from ROME/agents/,
#      and the gate profile holds no file-writing tool (AX-46).
# 10b: the root settings wire the harness hooks (AX-45).
# ─────────────────────────────────────────────────────────
bold "Check 10: Role Agent Files & Harness Hooks (PROP-067, AX-45/46)"
AGENTS_OUT=$(node "$ROME_CORE/orchestrator/agents-build.cjs" --check 2>&1)
if [ $? -eq 0 ]; then
  pass "10a: $AGENTS_OUT; gate profile cannot write files"
else
  fail "10a: Role Agent Files out of date or gate can write — $(echo "$AGENTS_OUT" | head -3 | tr '\n' ' ') (run node ROME/rome-core/orchestrator/agents-build.cjs)"
fi
HOOK_OUT=$(node -e '
const s = require(process.argv[1]); const h = s.hooks || {};
const need = [["PreToolUse","pre-agent"],["PreToolUse","pre-tool"],["SubagentStart","start"],["SubagentStop","stop"]];
const miss = need.filter(([ev, a]) => !(h[ev] || []).some(g => (g.hooks || []).some(x => /rome-hook\.cjs/.test(x.command) && new RegExp(" " + a + "$").test(x.command))));
if (miss.length) { console.log(miss.map(m => m.join(" ")).join(", ")); process.exit(1); }' "$ROME_ROOT/.claude/settings.json" 2>&1)
if [ $? -eq 0 ]; then
  pass "10b: root .claude/settings.json wires the four harness hooks"
else
  fail "10b: harness hook missing from root .claude/settings.json — $HOOK_OUT (PROP-067)"
fi
echo ""

# ─────────────────────────────────────────────────────────
# Summary
# ─────────────────────────────────────────────────────────
bold "═══════════════════════════════════════════════════════"
if [ "$FAIL_COUNT" -eq 0 ] && [ "$WARN_COUNT" -eq 0 ]; then
  green " RESULT: ALL CHECKS PASSED"
elif [ "$FAIL_COUNT" -eq 0 ]; then
  yellow " RESULT: PASSED WITH $WARN_COUNT WARNING(S)"
else
  red " RESULT: $FAIL_COUNT FAILURE(S), $WARN_COUNT WARNING(S)"
fi
bold "═══════════════════════════════════════════════════════"
echo ""

if [ "$FAIL_COUNT" -gt 0 ]; then
  exit 1
fi
exit 0
