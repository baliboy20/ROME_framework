/**
 * Sub-agent definitions + structured-return processing (ROME-PROP-035 §3.2, §6b).
 *
 * Two jobs:
 *  1. loadRoleSpec(): turn a robot-plugin folder (ROBOT.md + modes/ + skills/)
 *     into a sub-agent spec — system prompt + scoped skill list. This is how
 *     "robots become sub-agent types" without rewriting their content.
 *  2. The structured-return contract: a sub-agent FINISHES by returning a
 *     validated result; processReturn() records it into state. "Completion =
 *     return = record" — there is no silent-finish path (§6b).
 *
 * PROP-042: accepts traceabilityEdges (new) alongside traceabilityDeltas (legacy).
 * Edges use a bipartite graph model — artifact nodes keyed component:logicalName,
 * edges upserted on natural key (req, artifactId, satisfiesHow), two derived indexes
 * (byReq, byArtifact) rebuilt after every merge.
 *
 * Pure + fs reads only. No external deps.
 */

const fs = require('fs');
const path = require('path');
const { active, checkRecordSource } = require('./state');
const { PHASES, PHASE_BY_ID, VERDICT } = require('./lifecycle');

// PROP-067 §2.2: a gate role's return carries its verdict. Gate roles come from lifecycle.js.
const GATE_ROLES = Object.freeze([...new Set(PHASES.filter(p => p.gate).map(p => p.gate.role))]);

// Repo-relative default location of role definitions.
const DEFAULT_ROLES_DIR = path.join(__dirname, '..', '..', 'agents');
// PROP-059: model tier per role (Claude Code alias) and the shared operating rules
// appended to every sub-agent prompt. One source each; no copy in any ROBOT.md.
const MODEL_TIERS_FILE = path.join(__dirname, 'model-tiers.json');
const OPERATING_RULES_FILE = path.join(__dirname, 'prompts', 'operating-rules.md');

const RETURN_STATUS = Object.freeze({ COMPLETE: 'COMPLETE', FAILED: 'FAILED', BLOCKED: 'BLOCKED' });

/** Find the mode doc for a phase: prefix match on phase id, else exact, else first. */
function findModeFile(modesDir, phaseOrMode) {
  if (!fs.existsSync(modesDir)) return null;
  const files = fs.readdirSync(modesDir).filter(f => f.endsWith('.md'));
  if (!files.length) return null;
  const exact = files.find(f => f === `${phaseOrMode}.md` || f === phaseOrMode);
  if (exact) return path.join(modesDir, exact);
  const prefixed = files.find(f => f.toUpperCase().startsWith(String(phaseOrMode).toUpperCase()));
  if (prefixed) return path.join(modesDir, prefixed);
  return path.join(modesDir, files[0]);
}

/** Resolve a role's model tier from model-tiers.json (explicit, else default). */
function modelTier(role, tiersFile = MODEL_TIERS_FILE) {
  const tiers = JSON.parse(fs.readFileSync(tiersFile, 'utf8'));
  return (tiers.roles && tiers.roles[role]) || tiers.default;
}

/**
 * Load a role's sub-agent spec.
 * @returns { role, model, systemPrompt, skills:[name], modeFile, sourceDir }
 */
function loadRoleSpec(role, phaseOrMode, rolesDir = DEFAULT_ROLES_DIR) {
  const dir = path.join(rolesDir, role);
  const robotMd = path.join(dir, 'ROBOT.md');
  if (!fs.existsSync(robotMd)) throw new Error(`Role "${role}" has no ROBOT.md at ${robotMd}`);

  const identity = fs.readFileSync(robotMd, 'utf8');
  const modeFile = findModeFile(path.join(dir, 'modes'), phaseOrMode);
  const mode = modeFile && fs.existsSync(modeFile) ? fs.readFileSync(modeFile, 'utf8') : '';

  const skillsDir = path.join(dir, 'skills');
  const skills = fs.existsSync(skillsDir)
    ? fs.readdirSync(skillsDir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name)
    : [];

  const rules = fs.readFileSync(OPERATING_RULES_FILE, 'utf8');
  const systemPrompt = [
    identity,
    mode ? `\n---\n# Active Mode\n\n${mode}` : '',
    `\n---\n# Operating Rules\n\n${rules}`,
    `\n---\n# Return Contract\n${returnContract(role)}`,
  ].join('');

  return { role, model: modelTier(role), systemPrompt, skills, modeFile: modeFile || null, sourceDir: dir };
}

/** The return contract appended to every role prompt (PROP-067: harness-read). */
function returnContract(role) {
  return (
    `You FINISH by ending your final message with ONE JSON object, your structured ` +
    `result: {agent, role, phase, status, summary, artifacts, traceabilityEdges, blockers}. ` +
    `The harness reads the last JSON object in your final message, fills \`agent\`, ` +
    `\`role\` and \`phase\` from your dispatch record, validates it and records it. ` +
    `An invalid result is sent back to you with the errors; correct it and finish again. ` +
    `Returning IS your progress record — there is no separate logging step and no ` +
    `silent-finish path. You never write state.json. ` +
    `If APPROVED TDRs bind your phase (state.tdrs), include tdrCitations: ` +
    `[{tdr:"TDR-##", artifact:"<element>"}] — one per TDR you satisfied (ROME-AX-29); ` +
    `to depart from one, file a deviation via the orchestrator instead (never deviate silently).` +
    (GATE_ROLES.includes(role)
      ? ` As the gate role, your result MUST include verdict: {gate:"GATE-<phase>", ` +
        `decision:"APPROVE"|"BLOCK", reasons:["<what you read and found>"]}, with status ` +
        `COMPLETE. The verdict is recorded from this result only; no other channel exists ` +
        `(PROP-067, ROME-AX-03).`
      : '')
  );
}

/**
 * Extract the structured return from a sub-agent's final message (PROP-067):
 * the last top-level JSON object in the text that parses and has a `status`.
 * Returns null when there is none.
 */
function extractReturn(text) {
  if (typeof text !== 'string') return null;
  const found = [];
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '{') continue;
    let depth = 0, inStr = false, esc = false, end = -1;
    for (let j = i; j < text.length; j++) {
      const c = text[j];
      if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true;
      else if (c === '{') depth++;
      else if (c === '}') { depth--; if (depth === 0) { end = j; break; } }
    }
    if (end < 0) continue;
    try {
      const obj = JSON.parse(text.slice(i, end + 1));
      if (obj && typeof obj === 'object' && !Array.isArray(obj) && 'status' in obj) found.push(obj);
      i = end;
    } catch { /* not JSON here; keep scanning */ }
  }
  return found.length ? found[found.length - 1] : null;
}

/**
 * Validate a sub-agent's structured return. Returns an array of problems
 * (empty = valid). Used by the orchestrator to reject garbage returns
 * (failure policy, PROP-039 Part B).
 *
 * Accepts traceabilityEdges (PROP-042) or traceabilityDeltas (legacy) — at least
 * one must be present as an array. Both may be present during the transition.
 */
function validateReturn(ret) {
  const errs = [];
  if (!ret || typeof ret !== 'object') return ['return is not an object'];
  // `agent` (instance id) is required: processReturn closes the matching RUNNING
  // dispatch by ret.agent. Without it a schema-valid return cannot close its own
  // dispatch and the audit trail silently keeps it RUNNING (fob-admin defect D6).
  if (!ret.agent) errs.push('missing agent');
  if (!ret.role) errs.push('missing role');
  if (!ret.phase) errs.push('missing phase');
  if (!Object.values(RETURN_STATUS).includes(ret.status)) {
    errs.push(`invalid status "${ret.status}" (COMPLETE|FAILED|BLOCKED)`);
  }
  if (typeof ret.summary !== 'string' || !ret.summary.trim()) errs.push('missing summary');
  if (!Array.isArray(ret.artifacts)) errs.push('artifacts must be an array');

  const hasDeltas = Array.isArray(ret.traceabilityDeltas);
  const hasEdges = Array.isArray(ret.traceabilityEdges);
  if (!hasDeltas && !hasEdges) errs.push('traceabilityDeltas or traceabilityEdges must be an array');

  for (const d of ret.traceabilityDeltas || []) {
    if (!d.requirement || !d.produces) { errs.push('traceability delta needs {requirement, produces}'); break; }
  }
  for (const e of ret.traceabilityEdges || []) {
    if (!e.req || !e.artifactId || !e.satisfiesHow) {
      errs.push('traceability edge needs {req, artifactId, satisfiesHow}'); break;
    }
    if (!['implements', 'enforces', 'validates', 'documents'].includes(e.satisfiesHow)) {
      errs.push(`edge satisfiesHow "${e.satisfiesHow}" must be implements|enforces|validates|documents`); break;
    }
    // PROP-058 §2.1: code and test links are SCANNED from source comments, never
    // declared. Two sources for one fact is the defect being removed.
    if (e.satisfiesHow !== 'documents') {
      errs.push(`edge ${e.req}→${e.artifactId} (${e.satisfiesHow}): code/test links are not declared — write the requirement id in a comment in the file and run guard-cli scan (PROP-058)`); break;
    }
    // PROP-058 §2.6: a design link must reach a different artifact than the one
    // that declares it. Self-citation is not coverage.
    if (e.location) {
      const locPath = String(e.location).split('#')[0].split(':')[0];
      const own = (ret.artifacts || []).map(a => (typeof a === 'string' ? a : a && a.path)).filter(Boolean);
      if (own.some(p => p === locPath || p.endsWith('/' + locPath) || locPath.endsWith('/' + p))) {
        errs.push(`edge ${e.req}→${e.artifactId} cites ${locPath}, an artifact of this same return — a design link may not cite its own document (PROP-058 §2.6)`); break;
      }
    }
  }
  // PROP-067 §2.2: the gate role's verdict travels in its return.
  if (GATE_ROLES.includes(ret.role)) {
    const v = ret.verdict;
    if (!v || typeof v !== 'object') errs.push('gate-role return must include verdict {gate, decision, reasons[]}');
    else {
      if (![VERDICT.APPROVE, VERDICT.BLOCK].includes(v.decision)) errs.push(`verdict.decision "${v.decision}" must be APPROVE|BLOCK`);
      if (!/^GATE-P[0-9.]+$/.test(v.gate || '')) errs.push('verdict.gate must name the gate (GATE-<phase>)');
      else if (ret.phase && PHASE_BY_ID[ret.phase] && PHASE_BY_ID[ret.phase].gate && v.gate !== PHASE_BY_ID[ret.phase].gate.id) errs.push(`verdict.gate ${v.gate} is not the gate of ${ret.phase} (${PHASE_BY_ID[ret.phase].gate.id})`);
      if (!Array.isArray(v.reasons) || !v.reasons.length) errs.push('verdict.reasons must list what was read and found');
      if (ret.status !== RETURN_STATUS.COMPLETE) errs.push('a gate-role return with a verdict must have status COMPLETE');
    }
  }
  if (ret.status === RETURN_STATUS.BLOCKED && !(Array.isArray(ret.blockers) && ret.blockers.length)) {
    errs.push('BLOCKED return must include blockers[]');
  }
  // testManifest is optional, but if present each entry must carry a requirement
  // key. Canonical key is `req` (matches traceabilityEdges); `requirement` is
  // accepted as a legacy alias (fob-admin defect D7 — key was inconsistent).
  if (ret.testManifest !== undefined) {
    if (!Array.isArray(ret.testManifest)) errs.push('testManifest must be an array');
    else for (const m of ret.testManifest) {
      if (!m.req && !m.requirement) { errs.push('testManifest entry needs {req}'); break; }
    }
  }
  // PROP-052 (ROME-AX-29): optional TDR citations — 'TDR-##' or {tdr, artifact}.
  if (ret.tdrCitations !== undefined) {
    if (!Array.isArray(ret.tdrCitations)) errs.push('tdrCitations must be an array');
    else for (const c of ret.tdrCitations) {
      const id = typeof c === 'string' ? c : c && c.tdr;
      if (!/^TDR-\d+$/.test(id || '')) { errs.push('tdrCitations entry needs a TDR-<n> id (string or {tdr, artifact})'); break; }
    }
  }
  return errs;
}

/**
 * Record a dispatch (sub-agent launched). Mutates + returns state.
 * `spawnedBy` defaults to the orchestrator role — the orchestrator's Agent call
 * is the spawn (ROME-AX-14). Pass it explicitly only to record a
 * non-orchestrator spawner, which the AX-14 check will then flag.
 * PROP-067 (AX-45): `source` is 'hook' or 'runner' when the harness writes the
 * record; anything else is refused in enforce mode, flagged in shadow mode.
 */
function recordDispatch(state, { agent, role, phase, timestamp, spawnedBy = 'roma', model, agentFile, source }) {
  if (!agent || !role || !phase || !timestamp) throw new Error('recordDispatch: agent, role, phase, timestamp required');
  const src = checkRecordSource(state, 'dispatch', source, { agent, role, phase }, timestamp);
  const inc = active(state);
  // PROP-059: `model` (tier alias) is recorded when passed so the audit shows which tier ran.
  const rec = { agent, role, phase, status: 'RUNNING', timestamp, spawnedBy, source: src };
  if (model) rec.model = model;
  if (agentFile) rec.agentFile = agentFile;
  inc.dispatch.push(rec);
  state.audit.push({ event: 'DISPATCH', agent, role, phase, timestamp, spawnedBy, source: src, ...(model ? { model } : {}), ...(agentFile ? { agentFile } : {}) });
  return state;
}

// ---------------------------------------------------------------------------
// PROP-042: artifact graph helpers
// ---------------------------------------------------------------------------

/** Canonical artifact id: component:logicalName, or just logicalName if no component. */
function canonicalId(logicalName, component) {
  return component ? `${component}:${logicalName}` : logicalName;
}

/** Rebuild byReq and byArtifact indexes from the edge list. Mutates traceability. */
function rebuildIndexes(traceability) {
  const byReq = {};
  const byArtifact = {};
  for (const edge of traceability.edges) {
    if (!byReq[edge.req]) byReq[edge.req] = [];
    if (!byReq[edge.req].includes(edge.artifactId)) byReq[edge.req].push(edge.artifactId);
    if (!byArtifact[edge.artifactId]) byArtifact[edge.artifactId] = [];
    if (!byArtifact[edge.artifactId].includes(edge.req)) byArtifact[edge.artifactId].push(edge.req);
  }
  traceability.byReq = byReq;
  traceability.byArtifact = byArtifact;
}

/** Upsert an artifact node. Mutates traceability.artifacts. */
function upsertArtifact(traceability, artifactId, { logicalName, kind, path, component }) {
  traceability.artifacts[artifactId] = {
    logicalName: logicalName || artifactId,
    kind: kind || 'unknown',
    path: path || null,
    component: component || null,
  };
}

/**
 * Upsert an edge on natural key (req, artifactId, satisfiesHow) — latest assertion wins.
 * Mutates traceability.edges.
 */
function upsertEdge(traceability, edge) {
  const idx = traceability.edges.findIndex(
    e => e.req === edge.req && e.artifactId === edge.artifactId && e.satisfiesHow === edge.satisfiesHow
  );
  if (idx >= 0) {
    traceability.edges[idx] = { ...traceability.edges[idx], ...edge };
  } else {
    traceability.edges.push(edge);
  }
}

// ---------------------------------------------------------------------------

/**
 * Process a sub-agent's structured return into state (§6b "completion = record").
 * Validates, updates the dispatch record, merges traceability deltas/edges, records
 * blockers, appends an audit entry. Throws on invalid return.
 * Mutates + returns state.
 */
function processReturn(state, ret, timestamp, { source } = {}) {
  const errs = validateReturn(ret);
  if (errs.length) throw new Error(`Invalid sub-agent return: ${errs.join('; ')}`);
  if (!timestamp) throw new Error('processReturn: timestamp required');
  const src = checkRecordSource(state, 'return', source, { agent: ret.agent, role: ret.role, phase: ret.phase }, timestamp);

  const inc = active(state);
  const d = [...inc.dispatch].reverse().find(x => x.agent === ret.agent && x.status === 'RUNNING');
  if (d) { d.status = ret.status; d.returnSource = src; if (ret.verdict) d.verdict = { gate: ret.verdict.gate, decision: ret.verdict.decision }; }
  else {
    // No matching RUNNING dispatch — the return can't be reconciled to a launch.
    // Surface it rather than silently no-op (fob-admin defect D6): a return whose
    // dispatch was never recorded, or already closed, is an audit inconsistency.
    state.audit.push({ event: 'RETURN_UNMATCHED', agent: ret.agent, role: ret.role, phase: ret.phase, timestamp });
  }

  // Legacy delta format (backward compat)
  for (const delta of ret.traceabilityDeltas || []) {
    state.traceability.deltas.push({
      requirement: delta.requirement,
      produces: delta.produces,
      ...(delta.component ? { component: delta.component } : {}),
      phase: ret.phase, role: ret.role, agent: ret.agent,
    });
  }

  // PROP-042 edge format
  for (const e of ret.traceabilityEdges || []) {
    const aid = canonicalId(e.artifactId, e.component);
    upsertArtifact(state.traceability, aid, {
      logicalName: e.artifactId,
      kind: e.artifactKind,
      path: e.artifactPath || null,
      component: e.component || null,
    });
    upsertEdge(state.traceability, {
      req: e.req,
      ...(e.reqField ? { reqField: e.reqField } : {}),
      artifactId: aid,
      satisfiesHow: e.satisfiesHow,
      ...(e.location ? { location: e.location } : {}),
      phase: ret.phase, role: ret.role, agent: ret.agent,
      increment: inc.id, // PROP-048: shared store, edges tagged by producing increment (ROME-AX-20)
      ...(e.reqVersion ? { reqVersion: e.reqVersion } : {}),
      stale: false,
    });
  }
  if ((ret.traceabilityEdges || []).length) rebuildIndexes(state.traceability);

  // D7: merge the test manifest into state so checkTestAdequacy has a source.
  // Upsert by `req` (canonical, matching edges); latest assertion wins.
  if (Array.isArray(ret.testManifest) && ret.testManifest.length) {
    inc.testManifest = inc.testManifest || [];
    state.traceability.testCoverage = state.traceability.testCoverage || {};
    for (const m of ret.testManifest) {
      const req = m.req || m.requirement;
      const entry = { req, outcomesTested: !!m.outcomesTested, errorsTested: m.errorsTested || [] };
      const existing = inc.testManifest.find(x => x.req === req);
      if (existing) Object.assign(existing, entry); else inc.testManifest.push(entry);
      // PROP-058 §2.5: project-level coverage is the UNION across increments, so
      // a later increment claiming a mature requirement inherits earlier tests.
      const cov = state.traceability.testCoverage[req] || { outcomesTested: false, errorsTested: [] };
      cov.outcomesTested = cov.outcomesTested || entry.outcomesTested;
      cov.errorsTested = [...new Set([...cov.errorsTested, ...entry.errorsTested])];
      cov.lastIncrement = inc.id;
      state.traceability.testCoverage[req] = cov;
    }
  }

  // PROP-052 (ROME-AX-29): accumulate TDR citations per phase — the source
  // checkTdrConformance reads (state.tdrCitations[phase]). Dedup by TDR id;
  // a later citation for the same TDR updates its artifact.
  if (Array.isArray(ret.tdrCitations) && ret.tdrCitations.length) {
    state.tdrCitations = state.tdrCitations || {};
    const bucket = (state.tdrCitations[ret.phase] = state.tdrCitations[ret.phase] || []);
    for (const c of ret.tdrCitations) {
      const entry = typeof c === 'string' ? { tdr: c, artifact: null } : { tdr: c.tdr, artifact: c.artifact || null };
      const existing = bucket.find(x => x.tdr === entry.tdr);
      if (existing) Object.assign(existing, entry); else bucket.push(entry);
    }
  }

  // PROP-041: OQ counts from Talib P2 (latest return wins for awaitingSponsor)
  if (ret.openQuestions && typeof ret.openQuestions === 'object') {
    inc.oq.resolvedByTalib += (ret.openQuestions.resolvedByTalib || 0);
    inc.oq.awaitingSponsor = (ret.openQuestions.awaitingSponsor || 0);
    for (const d of ret.openQuestions.deferrals || []) inc.oq.deferrals.push(d);
  }

  if (Array.isArray(ret.blockers)) {
    ret.blockers.forEach((b, i) => inc.blockers.push({
      id: `BLK-${ret.agent}-${i}`, phase: ret.phase,
      description: typeof b === 'string' ? b : (b.description || JSON.stringify(b)),
      owner: ret.role, status: 'OPEN',
    }));
  }

  const deltaCount = (ret.traceabilityDeltas || []).length;
  const edgeCount = (ret.traceabilityEdges || []).length;
  state.audit.push({
    event: 'RETURN', agent: ret.agent, role: ret.role, phase: ret.phase,
    status: ret.status, artifacts: ret.artifacts.length,
    deltas: deltaCount, edges: edgeCount, source: src, timestamp,
  });
  return state;
}

/**
 * Three-level coverage metric (PROP-042).
 *
 * Linked     — req has ≥1 non-stale edge (any satisfiesHow).
 * Implemented — req has ≥1 non-stale 'implements' edge.
 * Verified   — req has ≥1 'implements' AND ≥1 'validates' edge, both non-stale.
 *
 * requirementsCovered is kept for backward compat (= linked count + legacy delta reqs).
 */
function coverage(state) {
  const edges = state.traceability.edges || [];
  const deltas = state.traceability.deltas || [];

  const linked = new Set();
  const implemented = new Set();
  const verified = new Set();

  const allReqs = new Set(edges.map(e => e.req));
  for (const req of allReqs) {
    const active = edges.filter(e => e.req === req && !e.stale);
    if (!active.length) continue;
    linked.add(req);
    if (active.some(e => e.satisfiesHow === 'implements')) implemented.add(req);
    if (active.some(e => e.satisfiesHow === 'implements') && active.some(e => e.satisfiesHow === 'validates')) {
      verified.add(req);
    }
  }

  // legacy delta reqs not already in the edge store count toward requirementsCovered
  const legacyOnly = new Set(deltas.map(d => d.requirement).filter(r => !allReqs.has(r)));

  return {
    linked: linked.size,
    implemented: implemented.size,
    verified: verified.size,
    requirementsCovered: linked.size + legacyOnly.size,
    deltas: deltas.length,
    edges: edges.length,
  };
}

module.exports = {
  RETURN_STATUS, DEFAULT_ROLES_DIR, MODEL_TIERS_FILE, OPERATING_RULES_FILE, GATE_ROLES,
  modelTier, loadRoleSpec, returnContract, extractReturn, validateReturn, recordDispatch, processReturn, coverage,
  canonicalId, rebuildIndexes, upsertArtifact, upsertEdge,
};
