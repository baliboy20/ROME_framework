/**
 * Verification evidence (ROME-PROP-035 §3.5 hardening).
 *
 * Mechanical gate criteria are recorded here as FACTS the guard demands before a
 * gated advance — closing the hole where an LLM gate role could APPROVE without
 * the checks having run. The guard reads state.verification[phase][key].pass.
 *
 * PROP-058 (derived traceability):
 *  - The code/test half of every traceability fact comes from SCANNED edges
 *    (source:'scan', written by applyScan from orchestrator/scan.js), never
 *    from producer declarations. Design links stay declared (`documents`).
 *  - Requirement scope comes from active(state).scope.requirements, set by the
 *    guard at intake or change-begin. A check with no scope is INCONCLUSIVE,
 *    which the guard treats as not passing. No check takes scope from its caller.
 *  - Nothing derived is stored: buildMatrix returns, it does not write.
 * Others (executability/secrets/contracts) are recorded from their modules.
 * aordl: recordAordl, from lib/aordl-parser/validate-aordl-tandem.cjs (ROME-AX-43).
 * Pure with respect to the filesystem: the scan result is passed in.
 */

const { CODE_SATISFIES } = require('./lifecycle');
const { active } = require('./state');

/** Record a mechanical fact for a phase. Mutates + returns state. */
function recordVerification(state, phase, key, pass, detail, timestamp, data) {
  if (!timestamp) throw new Error('recordVerification: timestamp required');
  // ROME-AX-43 (PROP-063): the aordl fact comes only from a tandem run of two
  // independent validators. A record from one validator, or with no source, is refused.
  if (key === 'aordl' && !(data && data.source === 'tandem')) {
    throw new Error('recordVerification: the aordl fact must come from a tandem validator run (source "tandem"; ROME-AX-43) — use guard-cli verify --phase P1');
  }
  const inc = active(state);
  inc.verification[phase] = inc.verification[phase] || {};
  inc.verification[phase][key] = { pass: !!pass, detail: detail || null, timestamp, ...(data !== undefined ? { data } : {}) };
  state.audit.push({ event: 'VERIFY', phase, key, pass: !!pass, timestamp });
  return state;
}

/**
 * Resolve the requirement scope a check runs over (PROP-058 §2.4).
 * Explicit `requirements` (tests, reports) win; otherwise the active increment's
 * recorded scope; otherwise null → the caller returns INCONCLUSIVE.
 */
function scopeOf(state, requirements) {
  if (Array.isArray(requirements)) return { requirements, source: 'argument' };
  const sc = active(state).scope;
  if (sc && Array.isArray(sc.requirements)) return { requirements: sc.requirements, source: sc.source };
  return null;
}
const INCONCLUSIVE = (what) => ({ pass: false, state: 'INCONCLUSIVE', detail: `${what}: no requirement scope recorded for this increment (guard-cli scope) — an absent assessment is not a clean one (PROP-058)` });

/** Edges that count as evidence: unstale, and for code/test only scanned ones. */
function evidenceEdges(state) {
  return (state.traceability.edges || []).filter(e => !e.stale);
}
function isCodeEvidence(e) { return e.source === 'scan' && CODE_SATISFIES.includes(e.satisfiesHow); }
function isTestEvidence(e) { return e.source === 'scan' && e.satisfiesHow === 'validates'; }

/**
 * Traceability completeness for the in-scope requirements.
 * @param requirements [REQ] optional override (tests/reports); default = increment scope
 * @param opts { requireTest:boolean } — P5 also requires scanned code AND test edges
 * Returns { pass, state:'PASS'|'FAIL'|'INCONCLUSIVE', missing:[{requirement, missing:['code'|'test'|'any']}], scope }
 */
function checkTraceability(state, requirements, { requireTest = false } = {}) {
  const sc = scopeOf(state, requirements);
  if (!sc) return { ...INCONCLUSIVE('traceability'), missing: [] };
  const edges = evidenceEdges(state);
  const missing = [];
  for (const req of sc.requirements) {
    const mine = edges.filter(e => e.req === req);
    if (!mine.length) { missing.push({ requirement: req, missing: ['any'] }); continue; }
    if (requireTest) {
      const gap = [];
      if (!mine.some(isCodeEvidence)) gap.push('code');
      if (!mine.some(isTestEvidence)) gap.push('test');
      if (gap.length) missing.push({ requirement: req, missing: gap });
    }
  }
  const pass = missing.length === 0;
  return { pass, state: pass ? 'PASS' : 'FAIL', missing, scope: sc.source,
    detail: pass ? `${sc.requirements.length} in-scope requirement(s) traced (scope: ${sc.source})` : `${missing.length} of ${sc.requirements.length} in-scope requirement(s) untraced: ${missing.map(m => `${m.requirement}[${m.missing.join('+')}]`).join(', ')}` };
}

/**
 * Test adequacy (PROP-058 §2.5). Each in-scope requirement's declared Outcomes
 * and Errors must be covered by tests reported in ANY increment: coverage is the
 * project-level union in state.traceability.testCoverage, merged by processReturn.
 * An increment claiming a mature requirement inherits what earlier increments
 * established and reports only what it adds.
 *
 * Three states. INCONCLUSIVE when the scope is empty or unset, or when no
 * in-scope requirement has any coverage record: an absent assessment is not a
 * clean one, and the guard treats it as not passing.
 *
 * @param aordl [{ ID, Outcomes:[], Errors:[{error,...}] }] — the requirement definitions
 * Returns { pass, state, gaps:[{requirement, reason}] }
 */
function checkTestAdequacy(state, aordl = [], { requirements } = {}) {
  const sc = scopeOf(state, requirements);
  if (!sc || !sc.requirements.length) return { ...INCONCLUSIVE('testAdequacy'), gaps: [] };
  const byId = Object.fromEntries((aordl || []).map(r => [r.ID || r.id, r]));
  const coverage = (state.traceability && state.traceability.testCoverage) || {};
  const gaps = [];
  let anyCovered = false;
  for (const req of sc.requirements) {
    const def = byId[req];
    if (!def) { gaps.push({ requirement: req, reason: 'no AORDL definition supplied for in-scope requirement' }); continue; }
    const c = coverage[req];
    if (!c) { gaps.push({ requirement: req, reason: 'no tests reported' }); continue; }
    anyCovered = true;
    if ((def.Outcomes || []).length && !c.outcomesTested) gaps.push({ requirement: req, reason: 'happy-path outcome(s) not tested' });
    const declared = (def.Errors || []).length;
    const tested = (c.errorsTested || []).length;
    if (declared > 0 && tested < declared) gaps.push({ requirement: req, reason: `${tested}/${declared} declared error conditions tested` });
  }
  if (!anyCovered) return { pass: false, state: 'INCONCLUSIVE', gaps, detail: `testAdequacy: none of the ${sc.requirements.length} in-scope requirement(s) has any coverage record — nothing was assessed (PROP-058)` };
  const pass = gaps.length === 0;
  return { pass, state: pass ? 'PASS' : 'FAIL', gaps, detail: pass ? `all ${sc.requirements.length} in-scope requirement(s) adequately tested (accumulated coverage)` : `${gaps.length} gap(s): ${gaps.map(g => `${g.requirement} — ${g.reason}`).join('; ')}` };
}

/**
 * Build the link-level traceability matrix (PROP-041 A2 as restored by PROP-058).
 *   design — declared `documents` edges with a location (section anchor, P3)
 *   code   — SCANNED implements/enforces edges (path:line, from source comments)
 *   tests  — SCANNED validates edges
 * Declared code/test edges are not evidence and are ignored here.
 *
 * Returns { REQ-ID: { design:[loc], code:[loc], tests:[loc], status } }
 * where status = 'linked' | 'partial' | 'unlinked'.
 *
 * Returns only. Nothing stores this: the field state.traceability.matrix that
 * an earlier comment here promised was never written by any version (PROP-058 P1).
 */
function buildMatrix(state, requirements = []) {
  const edges = evidenceEdges(state).filter(e => e.location);
  const matrix = {};
  for (const req of requirements) {
    const mine = edges.filter(e => e.req === req);
    const design = mine.filter(e => e.satisfiesHow === 'documents').map(e => e.location);
    const code   = mine.filter(isCodeEvidence).map(e => e.location);
    const tests  = mine.filter(isTestEvidence).map(e => e.location);
    const hasCode = code.length > 0;
    const hasTest = tests.length > 0;
    const status = (hasCode && hasTest) ? 'linked' : (hasCode || hasTest || design.length > 0) ? 'partial' : 'unlinked';
    matrix[req] = { design, code, tests, status };
  }
  return matrix;
}

/**
 * Check matrix completeness for a phase (PROP-041 A3).
 *
 * P3 (design): WARN-only — always pass:true. Warns on requirements lacking a
 *   design-stage link (no `documents` anchor). A requirement that already has a
 *   design anchor is covered for design purposes even before code/tests exist,
 *   so it is NOT warned at P3.
 * P5 (generation): STRICT — pass:false if any req is unlinked or partial
 *   (missing code or test location links).
 *
 * Returns { pass, warnings:[REQ-ID], failures:[REQ-ID], detail }
 */
function checkMatrix(state, requirements, { phase = 'P5' } = {}) {
  const sc = scopeOf(state, requirements);
  if (!sc) return { ...INCONCLUSIVE('matrix'), warnings: [], failures: [], linked: [] };
  requirements = sc.requirements;
  const matrix = buildMatrix(state, requirements);

  if (phase === 'P3' || phase === 'P3.5') {
    // Design-stage concern: which requirements have no design link yet?
    const noDesign = requirements.filter(r => matrix[r] && matrix[r].design.length === 0);
    return {
      pass: true,
      warnings: noDesign,
      failures: [],
      detail: noDesign.length
        ? `WARN: ${noDesign.length} req(s) have no design-stage link yet: ${noDesign.join(', ')}`
        : 'all reqs have a design link',
    };
  }

  // P5: STRICT — both unlinked (nothing) and partial (code xor test) fail.
  const unlinked = requirements.filter(r => matrix[r] && matrix[r].status === 'unlinked');
  const partial  = requirements.filter(r => matrix[r] && matrix[r].status === 'partial');
  const failures = [...unlinked, ...partial];
  const linked = requirements.filter(r => matrix[r] && matrix[r].status === 'linked');
  // PROP-058 §2.4 regression (sponsor decision 3): a requirement linked at the
  // previous sealed increment must still be linked now, whatever this
  // increment's scope. Previous statuses come from that increment's recorded
  // matrix fact (data.linked), not from a stored table.
  const regressed = [];
  const prev = [...(state.increments || [])].reverse().find(i => i.sealed && i.verification && i.verification.P5 && i.verification.P5.matrix && i.verification.P5.matrix.data);
  if (prev) {
    const wasLinked = prev.verification.P5.matrix.data.linked || [];
    const now = buildMatrix(state, wasLinked);
    for (const r of wasLinked) if (!now[r] || now[r].status !== 'linked') regressed.push(r);
  }
  const pass = failures.length === 0 && regressed.length === 0;
  return {
    pass,
    state: pass ? 'PASS' : 'FAIL',
    warnings: [],
    failures,
    regressed,
    linked,
    detail: [
      failures.length ? `${failures.length} req(s) missing code or test location links: ${failures.join(', ')}` : `all ${requirements.length} in-scope req(s) linked to code and tests`,
      regressed.length ? `${regressed.length} previously linked req(s) regressed since increment ${prev.id}: ${regressed.join(', ')}` : '',
    ].filter(Boolean).join('; '),
  };
}

/**
 * Check sponsor-OQ gate (PROP-041 B3).
 * GATE-P2 requires all sponsor-owned OQs either answered (awaitingSponsor === 0)
 * or explicitly deferred WITH sponsor authorization. An unauthorized deferral is
 * an invalid escape hatch and blocks the gate even when the count is zeroed.
 * Returns { pass, awaitingSponsor, resolvedByTalib, unauthorizedDeferrals, detail }
 */
function checkSponsorOq(state) {
  const oq = active(state).oq || { resolvedByTalib: 0, awaitingSponsor: 0, deferrals: [] };
  const deferrals = oq.deferrals || [];

  // PROP-041 B3: a deferral is valid ONLY with explicit sponsor authorization
  // (sponsorAuthorized === true). An unauthorized provisional deferral is a
  // silent escape hatch — it BLOCKS the gate even when Talib has zeroed
  // awaitingSponsor. A resolved deferral (sponsor later answered) no longer gates.
  const unauthorized = deferrals.filter(d => !d.resolved && d.provisional && d.sponsorAuthorized !== true);
  const authorized = deferrals.filter(d => d.sponsorAuthorized === true);

  const pass = oq.awaitingSponsor === 0 && unauthorized.length === 0;
  let detail;
  if (pass) {
    detail = `all sponsor OQs answered or authorized-deferred (${oq.resolvedByTalib} resolved by Talib, ${authorized.length} sponsor-authorized deferral(s))`;
  } else if (oq.awaitingSponsor > 0) {
    detail = `${oq.awaitingSponsor} sponsor-owned OQ(s) unanswered — GATE-P2 blocked until sponsor responds`;
  } else {
    detail = `${unauthorized.length} deferral(s) lack explicit sponsor authorization (sponsorAuthorized:true) — invalid per PROP-041 B3`;
  }

  return {
    pass,
    awaitingSponsor: oq.awaitingSponsor,
    resolvedByTalib: oq.resolvedByTalib,
    unauthorizedDeferrals: unauthorized.length,
    detail,
  };
}


/**
 * Stage dependency-consistency (ROME-PROP-049 / ROME-AX-22, STRICT at P2).
 * A requirement may depend only on requirements in the SAME or an EARLIER stage.
 * At intake this is WARN-only (judgement); here at P2 the requirement graph is
 * mechanical, so it is a recorded P2 fact (`stageConsistency` in PHASES.requires).
 *
 * Unstaged projects (no stagePlan) pass trivially.
 * @param requirements [{ id, stage, dependsOn:[reqId] }] — stage per requirement
 * Returns { pass, violations:[{requirement, dependsOn, reqStage, depStage}], detail }
 */
function checkStageConsistency(state, requirements) {
  if (!state.stagePlan) return { pass: true, violations: [], detail: 'unstaged project — trivially consistent' };
  if (!Array.isArray(requirements)) return { ...INCONCLUSIVE('stageConsistency'), violations: [] };
  const stageOf = Object.fromEntries(requirements.map(r => [r.id, r.stage]));
  const violations = [];
  for (const r of requirements) {
    for (const dep of r.dependsOn || []) {
      const rs = r.stage, ds = stageOf[dep];
      if (rs != null && ds != null && ds > rs) {
        violations.push({ requirement: r.id, dependsOn: dep, reqStage: rs, depStage: ds });
      }
    }
  }
  return {
    pass: violations.length === 0,
    violations,
    detail: violations.length
      ? `${violations.length} forward stage dependency(ies): ${violations.map(v => `${v.requirement}(s${v.reqStage})→${v.dependsOn}(s${v.depStage})`).join(', ')} (ROME-AX-22)`
      : 'no forward stage dependencies',
  };
}

/**
 * Stub ledger status (ROME-PROP-049 / ROME-AX-24). Reports ACTIVE stubs due by
 * the given increment. The guard enforces expiry at the P5 delivery edge; this
 * gives the orchestrator/CLI the same fact for reporting.
 * Returns { pass, expired:[stub], active:[stub] }
 */
function checkStubs(state, incrementId) {
  const stubs = state.stubs || [];
  const activeStubs = stubs.filter(st => st.status === 'ACTIVE');
  const expired = activeStubs.filter(st => st.implementBy <= incrementId);
  return { pass: expired.length === 0, expired, active: activeStubs };
}


/**
 * Design-assets presence (D5 fix / ROME-AX-26). For a project WITH a ui
 * capability, P3 must produce design assets (design-system + user-flows in
 * ARTIFACTS/_design/design-assets/) — Clara's output. Projects with no ui
 * capability pass trivially (the stageConsistency pattern). Pure: the caller
 * supplies the capability flag and the asset list (orchestrator reads the dir).
 * Returns { pass, detail }.
 */
function checkDesignAssets(hasUiCapability, assets = []) {
  if (!hasUiCapability) return { pass: true, detail: 'no ui capability — design assets not required' };
  const pass = assets.length > 0;
  return {
    pass,
    detail: pass
      ? `${assets.length} design asset(s) present`
      : 'ui capability declared but ARTIFACTS/_design/design-assets/ is empty — Clara must produce design-system + user-flows (ROME-AX-26)',
  };
}

/**
 * Sponsor Architecture/Infrastructure Brief consent (ROME-PROP-051 / ROME-AX-27).
 * One check serves both facts: `sponsorArch` (P3, AIB-P3) and `sponsorInfra`
 * (P4, AIB-P4) — the record shape is identical; only the phase differs.
 *
 * The AIB record lives at active(state).aib[phase]:
 *   { revision, omitted?, sponsorAuthorized?,
 *     response?: { type:'CONFIRM'|'DELEGATE'|'REDIRECT', revision, timestamp } }
 *
 * Rules (all sponsor-side; Sarah cannot approve past this fact):
 *  - No record / no response → fail (awaiting sponsor).
 *  - Response bound to a stale AIB revision → fail (reconfirm the current brief).
 *  - CONFIRM or DELEGATE on the current revision → pass. DELEGATE is a
 *    first-class recorded answer and never auto-extends across phases (OQ-2:
 *    P3 delegation does not satisfy P4 — each phase has its own record).
 *  - REDIRECT → fail until the brief is revised and reconfirmed.
 *  - Checkpoint omitted from this project → pass ONLY with recorded sponsor
 *    authorization (the AX-18 pattern: only the sponsor routes away their
 *    own checkpoint).
 * Returns { pass, detail }.
 */
function checkSponsorAib(state, phase) {
  const aib = (active(state).aib || {})[phase];
  if (!aib) return { pass: false, detail: `${phase}: no AIB record — produce the brief and obtain a sponsor response (ROME-AX-27)` };
  if (aib.omitted) {
    return aib.sponsorAuthorized === true
      ? { pass: true, detail: `${phase} sponsor checkpoint omitted with recorded sponsor authorization` }
      : { pass: false, detail: `${phase} sponsor checkpoint omitted WITHOUT sponsor authorization (ROME-AX-27)` };
  }
  const r = aib.response;
  if (!r) return { pass: false, detail: `AIB-${phase} rev ${aib.revision}: awaiting sponsor response (ROME-AX-27)` };
  if (r.revision !== aib.revision) {
    return { pass: false, detail: `sponsor response bound to stale AIB-${phase} rev ${r.revision} (current: ${aib.revision}) — reconfirm the current brief (ROME-AX-27)` };
  }
  if (r.type === 'CONFIRM' || r.type === 'DELEGATE') {
    return { pass: true, detail: `sponsor ${r.type} on AIB-${phase} rev ${aib.revision}` };
  }
  if (r.type === 'REDIRECT') {
    return { pass: false, detail: `sponsor REDIRECT open on AIB-${phase} — revise the brief and obtain confirmation (ROME-AX-27)` };
  }
  return { pass: false, detail: `unknown sponsor response type "${r.type}" on AIB-${phase}` };
}

/**
 * Dev/prod environment divergence declaration (ROME-PROP-051 / ROME-AX-28,
 * CHECKED tier). `configManifest.devRuntimeDiffers` is a REQUIRED boolean
 * (OQ-3 resolution): absent = fail; true requires a divergenceNote; an
 * observed divergence (`runtime.devRuntimeDiffers`, computed by the
 * orchestrator from the delivered runtime's defaults) with a false
 * declaration = fail. A failing check is filed as a P5 blocker (AX-05 path).
 * Returns { pass, detail }.
 */
function checkEnvDivergence(configManifest = {}, runtime = {}) {
  const declared = configManifest.devRuntimeDiffers;
  if (declared === undefined || declared === null) {
    return { pass: false, detail: 'config-manifest missing required devRuntimeDiffers declaration (ROME-AX-28)' };
  }
  if (declared === true && !(configManifest.divergenceNote || '').trim()) {
    return { pass: false, detail: 'devRuntimeDiffers:true requires a divergenceNote stating what diverges and why (ROME-AX-28)' };
  }
  if (runtime.devRuntimeDiffers && declared !== true) {
    return { pass: false, detail: 'delivered runtime diverges from the configured environment but the manifest declares devRuntimeDiffers:false — undeclared divergence (ROME-AX-28)' };
  }
  return {
    pass: true,
    detail: declared ? `declared divergence: ${configManifest.divergenceNote}` : 'no dev/prod divergence declared or observed',
  };
}

/**
 * TDR conformance (ROME-PROP-052 / ROME-AX-29). Citation-level, not semantic:
 * every APPROVED TDR in state.tdrs whose `binds` includes this phase must be
 * either cited by the phase's producers (`satisfies: TDR-##` → `citations`) or
 * covered by a SPONSOR_APPROVED deviation (guard.js#resolveTdrDeviation). An
 * OPEN deviation fails the check (pending sponsor); a SPONSOR_REJECTED one
 * leaves the TDR binding. Projects with no spec input pass trivially.
 * @param citations [ 'TDR-##' | { tdr, artifact } ]
 * Returns { pass, unaddressed:[id], pendingDeviations:[id], detail }.
 */
function checkTdrConformance(state, phase, citations) {
  // Default source: citations accumulated from producer returns
  // (subagent.js#processReturn → state.tdrCitations[phase]).
  if (citations === undefined) citations = (state.tdrCitations || {})[phase] || [];
  // PROP-056 (AX-36): a register that was populated and is now empty is a
  // failure, not conformance — "nothing to check" only holds for projects
  // that never had a spec input.
  if (!(state.tdrs || []).length && state.tdrsEverPopulated) {
    return { pass: false, unaddressed: [], pendingDeviations: [], detail: `TDR register is empty but was previously populated — register lost, nothing to check is a failure (ROME-AX-36)` };
  }
  const binding = (state.tdrs || []).filter(t => t.status === 'APPROVED' && (t.binds || []).includes(phase));
  if (!binding.length) return { pass: true, unaddressed: [], pendingDeviations: [], detail: `no APPROVED TDRs bind ${phase} — trivially conformant` };
  const cited = new Set(citations.map(c => (typeof c === 'string' ? c : c.tdr)));
  const deviations = state.tdrDeviations || [];
  // AX-37: only a whole-TDR (unscoped) approved deviation exempts the TDR; a
  // scoped carve-out exempts just its scope — every other scope still binds,
  // so the TDR must still be cited.
  const approvedDeviation = id => deviations.some(d => d.tdr === id && d.status === 'SPONSOR_APPROVED' && !d.scope);
  const openDeviation = id => deviations.some(d => d.tdr === id && d.status === 'OPEN');
  const pendingDeviations = binding.filter(t => openDeviation(t.id)).map(t => t.id);
  const unaddressed = binding.filter(t => !cited.has(t.id) && !approvedDeviation(t.id) && !openDeviation(t.id)).map(t => t.id);
  const pass = unaddressed.length === 0 && pendingDeviations.length === 0;
  return {
    pass,
    unaddressed,
    pendingDeviations,
    detail: pass
      ? `${binding.length} binding TDR(s) satisfied or sponsor-deviated at ${phase}`
      : [
          unaddressed.length ? `${unaddressed.length} binding TDR(s) unaddressed at ${phase}: ${unaddressed.join(', ')}` : null,
          pendingDeviations.length ? `${pendingDeviations.length} deviation(s) awaiting sponsor: ${pendingDeviations.join(', ')}` : null,
        ].filter(Boolean).join('; ') + ' (ROME-AX-29)',
  };
}

/**
 * Flow validation (ROME-PROP-057 / ROME-AX-38/39): backs GATE-P1 required
 * fact `flowValidation`. Pass requires ONE of:
 *  - a recorded sponsor flows-omission on the increment (AX-27 pattern —
 *    absence of journeys is a decision, never a default), or
 *  - ≥1 FLOW artifact, every one validator-clean AND SPONSOR_CONFIRMED
 *    (a DRAFT at the gate is unfinished sponsor work, not a pass).
 * Returns { pass, detail }.
 */
function checkFlowValidation(state, { flowsDir, reqDir } = {}) {
  const decision = active(state).flows;
  if (decision && decision.omitted) {
    return decision.sponsorAuthorized === true
      ? { pass: true, detail: 'flows omitted with recorded sponsor authorization (AX-38)' }
      : { pass: false, detail: 'flows omitted WITHOUT sponsor authorization (ROME-AX-38)' };
  }
  if (!flowsDir || !reqDir) return { pass: false, detail: 'flowValidation: flowsDir and reqDir required (or record a sponsor omission)' };
  const { loadReqs, loadFlows, validateFlow } = require('../lib/flow/flow-lib.cjs');
  const flows = loadFlows(flowsDir);
  if (!flows.length) return { pass: false, detail: 'no FLOW artifacts and no recorded sponsor omission — the sponsor decides journeys or their absence (ROME-AX-38)' };
  const { byId } = loadReqs(reqDir);
  const bad = [];
  for (const { doc, file } of flows) {
    const { errors } = validateFlow(doc, byId);
    if (errors.length) bad.push(`${file}: ${errors[0]}${errors.length > 1 ? ` (+${errors.length - 1} more)` : ''}`);
    else if (doc.Status !== 'SPONSOR_CONFIRMED') bad.push(`${file}: ${doc.ID} is ${doc.Status} — sponsor must confirm or remove (ROME-AX-38)`);
  }
  return bad.length
    ? { pass: false, detail: `flow validation failed: ${bad.join('; ')}` }
    : { pass: true, detail: `${flows.length} flow(s) validator-clean and sponsor-confirmed (AX-38/39)` };
}

/**
 * Write a scan result into the edge store (PROP-058 §2.2/§3). Scanned edges
 * carry source:'scan' and are REPLACED wholesale on every scan, never merged:
 * the source tree is the truth and the store is its projection. Declared
 * (design) edges are untouched. Rebuilds byReq/byArtifact.
 */
function applyScan(state, scan, timestamp) {
  if (!timestamp) throw new Error('applyScan: timestamp required');
  const { rebuildIndexes, upsertArtifact } = require('./subagent');
  const t = state.traceability;
  const inc = active(state);
  t.edges = (t.edges || []).filter(e => e.source !== 'scan');
  for (const e of scan.edges || []) {
    const existing = t.artifacts[e.artifactId];
    upsertArtifact(t, e.artifactId, {
      logicalName: (existing && existing.logicalName) || e.artifactPath || e.artifactId,
      kind: (existing && existing.kind && existing.kind !== 'unknown') ? existing.kind : (e.satisfiesHow === 'validates' ? 'test' : 'code'),
      path: e.artifactPath || (existing && existing.path) || null,
      component: e.component || (existing && existing.component) || null,
    });
    t.edges.push({ req: e.req, artifactId: e.artifactId, satisfiesHow: e.satisfiesHow, location: e.location, phase: 'P5', role: 'scanner', agent: 'scan', increment: inc.id, stale: false, source: 'scan' });
  }
  rebuildIndexes(t);
  state.audit.push({ event: 'TRACEABILITY_SCANNED', increment: inc.id, files: scan.files, edges: (scan.edges || []).length, unattributed: (scan.unattributed || []).length, unknownIds: (scan.unknownIds || []).length, timestamp });
  state.updatedAt = timestamp;
  return state;
}

/**
 * Record the aordl fact from a tandem run (PROP-063, ROME-AX-43). `t` is the
 * object validate-aordl-tandem.cjs#runTandem returns. DIVERGENCE files an OPEN
 * blocker on the phase; an agreeing run (PASS or FAIL) resolves earlier
 * divergence blockers, because the disagreement they recorded is gone.
 * Mutates + returns state.
 */
function recordAordl(state, phase, t, timestamp) {
  if (!t || t.source !== 'tandem') throw new Error('recordAordl: not a tandem result (ROME-AX-43)');
  const inc = active(state);
  recordVerification(state, phase, 'aordl', t.result === 'PASS', t.detail, timestamp,
    { source: 'tandem', state: t.state, result: t.result, mode: t.mode, files: t.files ?? null, failed: t.failed ?? null });
  const open = (inc.blockers || []).filter(b => b.phase === phase && b.kind === 'aordl-divergence' && b.status !== 'RESOLVED');
  if (t.result === 'DIVERGENCE') {
    const id = `BLK-aordl-divergence-${(inc.blockers || []).filter(b => b.kind === 'aordl-divergence').length + 1}`;
    const lines = t.divergence.map(d => `${d.file}: ${d.issue || ''}${(d.onlyNode || []).length ? ' only node [' + d.onlyNode.join('; ') + ']' : ''}${(d.onlyGo || []).length ? ' only go [' + d.onlyGo.join('; ') + ']' : ''}`);
    inc.blockers.push({ id, kind: 'aordl-divergence', phase, owner: 'framework-maintenance', status: 'OPEN', openedAt: timestamp,
      description: `AORDL validator divergence (ROME-AX-43): the two validators disagree. Framework maintenance adds a corpus case, fixes the wrong implementation, then the project re-runs guard-cli verify. ${lines.join(' | ')}`,
      divergence: t.divergence });
    state.audit.push({ event: 'AORDL_VALIDATOR_DIVERGENCE', phase, blocker: id, files: t.divergence.length, timestamp });
  } else if (t.result === 'UNAVAILABLE') {
    state.audit.push({ event: 'AORDL_VALIDATOR_UNAVAILABLE', phase, reason: t.reason, timestamp });
  } else {
    for (const b of open) {
      b.status = 'RESOLVED'; b.resolvedAt = timestamp;
      state.audit.push({ event: 'BLOCKER_RESOLVED', phase, blocker: b.id, reason: 'tandem validators agree', timestamp });
    }
  }
  return state;
}

module.exports = { applyScan, scopeOf, recordVerification, recordAordl, checkTraceability, checkTestAdequacy, buildMatrix, checkMatrix, checkSponsorOq, checkStageConsistency, checkStubs, checkDesignAssets, checkSponsorAib, checkEnvDivergence, checkTdrConformance, checkFlowValidation };
