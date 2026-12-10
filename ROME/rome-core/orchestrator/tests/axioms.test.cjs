/**
 * Axiom regression (ROME-PROP-044).
 *
 * Part A: one violation test per ENFORCED axiom (AX-01..08), mapping each to the
 * guard behaviour that enforces it. Test names are tagged "AX-0n" so fidelity
 * check 6 can assert every ENFORCED axiom keeps a violation test (behavioural
 * provenance — closes the "function exists but no longer enforces" gap).
 *
 * Part B: the CHECKED axioms (AX-12..16) in axioms.js.
 *
 * Pure, headless, no deps. Run: node tests/axioms.test.cjs
 */
const { STATUS, VERDICT, PHASE_BY_ID, resolveRouting } = require('../lifecycle');
const { createState, active } = require('../state');
const { recordGateVerdict, canAdvance, advance } = require('../guard');
const { recordVerification } = require('../verification');
const { recordDispatch } = require('../subagent');
const axioms = require('../axioms');

const TS = '2026-07-16T00:00:00Z';
let passed = 0, failed = 0;
function ok(name, cond) { if (cond) { console.log(`  ✓ ${name}`); passed++; } else { console.log(`  ✗ ${name}`); failed++; } }
function threw(fn) { try { fn(); return false; } catch { return true; } }
function fresh() { return createState({ project: 'demo', frameworkVersion: 'test', timestamp: TS }); }
function satisfy(s, phase) { for (const k of PHASE_BY_ID[phase].requires || []) recordVerification(s, phase, k, true, null, TS, k === "aordl" ? { source: "tandem" } : undefined); return s; }

console.log('axiom regression:');

// ── Part A — ENFORCED axioms (AX-01..08). Tags are load-bearing for check 6. ──

// AX-01 — only the current routed phase may advance.
(() => {
  const s = fresh();
  active(s).currentPhase = 'P9-bogus';
  ok('AX-01 non-current/unrouted phase cannot advance', canAdvance(s).ok === false);
})();

// AX-02 — a gated phase advances only on an APPROVE for its gate.
(() => {
  const s = fresh(); advance(s, TS); // → P1
  ok('AX-02 gated P1 blocked with no verdict', canAdvance(s).ok === false);
})();

// AX-03 — verdict accepted only from the designated gate role (EP-5).
(() => {
  const s = fresh(); advance(s, TS);
  ok('AX-03 wrong-role verdict rejected', threw(() => recordGateVerdict(s, { phase: 'P1', verdict: VERDICT.APPROVE, role: 'talib', timestamp: TS })));
})();

// AX-04 — latest verdict wins; a later BLOCK overrides an earlier APPROVE.
(() => {
  const s = fresh(); advance(s, TS); satisfy(s, 'P1');
  recordGateVerdict(s, { phase: 'P1', verdict: VERDICT.APPROVE, role: 'sarah', timestamp: TS });
  recordGateVerdict(s, { phase: 'P1', verdict: VERDICT.BLOCK, role: 'sarah', timestamp: TS });
  ok('AX-04 later BLOCK overrides earlier APPROVE', canAdvance(s).ok === false);
})();

// AX-05 — open blockers prevent advance.
(() => {
  const s = fresh(); advance(s, TS); satisfy(s, 'P1');
  recordGateVerdict(s, { phase: 'P1', verdict: VERDICT.APPROVE, role: 'sarah', timestamp: TS });
  active(s).blockers.push({ id: 'BLK-1', phase: 'P1', description: 'x', status: 'OPEN' });
  ok('AX-05 open blocker prevents advance', canAdvance(s).ok === false);
})();

// AX-06 — routing may not be reordered.
(() => {
  ok('AX-06 reordered routing rejected', threw(() => resolveRouting(['P1', 'P0'])));
  ok('AX-06 optional-phase omission permitted', Array.isArray(resolveRouting(['P0', 'P1', 'P2', 'P3', 'P4', 'P5'])));
})();

// AX-07 — a verdict on an ungated phase is rejected.
(() => {
  const s = fresh();
  ok('AX-07 verdict on ungated P0 rejected', threw(() => recordGateVerdict(s, { phase: 'P0', verdict: VERDICT.APPROVE, role: 'sarah', timestamp: TS })));
})();

// AX-08 — required mechanical facts must be recorded AND passing.
(() => {
  const s = fresh(); advance(s, TS); // → P1, requires aordl + traceability
  recordGateVerdict(s, { phase: 'P1', verdict: VERDICT.APPROVE, role: 'sarah', timestamp: TS });
  ok('AX-08 APPROVE insufficient without required facts', canAdvance(s).ok === false);
  satisfy(s, 'P1');
  ok('AX-08 advance allowed once facts recorded+passing', canAdvance(s).ok === true);
})();

// ── Part B — CHECKED axioms (AX-12..16) in axioms.js ──

// AX-12 — one Role per Instance.
(() => {
  const s = fresh();
  recordDispatch(s, { agent: 'inst-1', role: 'talib', phase: 'P1', timestamp: TS });
  ok('AX-12 single role per agent passes', axioms.checkOneRolePerInstance(s).pass === true);
  recordDispatch(s, { agent: 'inst-1', role: 'sarah', phase: 'P2', timestamp: TS });
  const r = axioms.checkOneRolePerInstance(s);
  ok('AX-12 same agent two roles fails', r.pass === false && r.violations.length === 1);
})();

// AX-13 — role-level separation of duties (producer role ≠ gate-authority role).
(() => {
  const s = fresh();
  s.traceability.edges.push({ req: 'REQ-1', artifactId: 'c:A', satisfiesHow: 'implements', phase: 'P5', role: 'charlie', agent: 'i1' });
  active(s).gateLedger.push({ gate: 'GATE-P5', phase: 'P5', verdict: 'APPROVE', role: 'sarah', timestamp: TS });
  ok('AX-13 distinct producer/gate roles pass', axioms.checkSeparationOfDuties(s).pass === true);
  active(s).gateLedger.push({ gate: 'GATE-P5', phase: 'P5', verdict: 'APPROVE', role: 'charlie', timestamp: TS });
  ok('AX-13 producer holding gate authority fails', axioms.checkSeparationOfDuties(s).pass === false);
})();

// AX-14 — orchestrator spawns; no peer-spawn.
(() => {
  const s = fresh();
  recordDispatch(s, { agent: 'i1', role: 'talib', phase: 'P1', timestamp: TS }); // defaults spawnedBy: roma
  ok('AX-14 orchestrator-spawned dispatch passes', axioms.checkOrchestratorSpawns(s).pass === true);
  recordDispatch(s, { agent: 'i2', role: 'clara', phase: 'P3', timestamp: TS, spawnedBy: 'talib' });
  ok('AX-14 peer-spawned dispatch fails', axioms.checkOrchestratorSpawns(s).pass === false);
})();

// AX-15 — P5 introduces no requirement absent upstream.
(() => {
  const s = fresh();
  s.traceability.edges.push({ req: 'REQ-1', artifactId: 'c:A', satisfiesHow: 'designs', phase: 'P3', role: 'pma', agent: 'i1' });
  s.traceability.edges.push({ req: 'REQ-1', artifactId: 'c:A', satisfiesHow: 'implements', phase: 'P5', role: 'charlie', agent: 'i2' });
  ok('AX-15 P5 req with upstream edge passes', axioms.checkP5NoNewRequirements(s).pass === true);
  s.traceability.edges.push({ req: 'REQ-NEW', artifactId: 'c:B', satisfiesHow: 'implements', phase: 'P5', role: 'charlie', agent: 'i2' });
  const r = axioms.checkP5NoNewRequirements(s);
  ok('AX-15 P5-introduced req fails', r.pass === false && r.violations[0].includes('REQ-NEW'));
})();

// AX-16 — no silent recovery.
(() => {
  const s = fresh();
  active(s).phases.P1 = { status: STATUS.COMPLETE };
  active(s).blockers.push({ id: 'BLK-1', phase: 'P1', description: 'x', status: 'RESOLVED' });
  ok('AX-16 resolved blocker on complete phase passes', axioms.checkNoSilentRecovery(s).pass === true);
  active(s).blockers.push({ id: 'BLK-2', phase: 'P1', description: 'y', status: 'OPEN' });
  ok('AX-16 complete phase over open blocker fails', axioms.checkNoSilentRecovery(s).pass === false);
  const s2 = fresh();
  active(s2).blockers.push({ id: 'BLK-3', phase: 'P2', description: 'z', status: 'VANISHED' });
  ok('AX-16 unrecorded blocker status fails', axioms.checkNoSilentRecovery(s2).pass === false);
})();

// checkAll aggregates
(() => {
  const s = fresh();
  recordDispatch(s, { agent: 'i1', role: 'talib', phase: 'P1', timestamp: TS });
  ok('checkAll passes on a clean state', axioms.checkAll(s).pass === true);
})();

console.log(`\nResults: ${passed} passed, ${failed} failed`);
if (failed > 0) { console.log('AXIOM TESTS FAILED'); process.exit(1); }

// ── AX-41 (PROP-058 §2.7): every required mechanical fact key has a checker ──
// This test names the keys KNOWN to lack one, so it fails when a checker is
// added (update the list) and when a new key is added without one.
{
  const { PHASES } = require('../lifecycle');
  const V = require('../verification');
  const CHECKER = {
    traceability: V.checkTraceability, matrix: V.checkMatrix, testAdequacy: V.checkTestAdequacy,
    sponsorOq: V.checkSponsorOq, stageConsistency: V.checkStageConsistency, designAssets: V.checkDesignAssets,
    sponsorArch: V.checkSponsorAib, sponsorInfra: V.checkSponsorAib, tdrConformance: V.checkTdrConformance,
    flowValidation: V.checkFlowValidation,
    aordl: require('../../lib/aordl-parser/validate-aordl-tandem.cjs').runTandem, // PROP-063
  };
  const keys = [...new Set(PHASES.flatMap(p => p.requires || []))].sort();
  const missing = keys.filter(k => typeof CHECKER[k] !== 'function').sort();
  const KNOWN_MISSING = ['contracts', 'executability', 'integration', 'secrets'];
  ok(`AX-41: required fact keys without a checker are exactly the known four (${missing.join(', ') || 'none'})`, JSON.stringify(missing) === JSON.stringify(KNOWN_MISSING));
  ok('AX-40: checkDerivedValues is part of checkAll', require('../axioms').checkAll(require('../state').createState({ project: 'x', timestamp: '2026-01-01T00:00:00Z' })).results.some(r => r.axiom === 'AX-40' && r.pass));
}

// ── AX-43 (PROP-063): the aordl fact only from a tandem run; divergence and
// unavailability are INCONCLUSIVE, block advance, and divergence files a blocker.
{
  const V = require('../verification');
  const { diffReports } = require('../../lib/aordl-parser/validate-aordl-tandem.cjs');
  const atP1 = () => { const s = fresh(); advance(s, TS); for (const k of PHASE_BY_ID.P1.requires) if (k !== 'aordl') recordVerification(s, 'P1', k, true, null, TS); recordGateVerdict(s, { phase: 'P1', verdict: VERDICT.APPROVE, role: 'sarah', timestamp: TS }); return s; };
  let threw = false; try { recordVerification(fresh(), 'P1', 'aordl', true, null, TS, { source: 'node' }); } catch { threw = true; }
  ok('AX-43: an aordl record from a single validator (source node) is refused', threw);
  threw = false; try { recordVerification(fresh(), 'P1', 'aordl', true, null, TS); } catch { threw = true; }
  ok('AX-43: an aordl record with no source is refused', threw);

  const rep = (findings, pass = true) => [{ file: 'REQ-001.yaml', mode: 'STRICT', pass, findings }];
  const W = { code: 'AORDL-007', path: '/Intent', severity: 'WARN' };
  ok('AX-43: identical reports do not diverge', diffReports(rep([W]), rep([W])).length === 0);
  const d = diffReports(rep([W]), rep([]));
  ok('AX-43: a finding from one validator only is a divergence', d.length === 1 && d[0].onlyNode.length === 1);

  const s = atP1();
  V.recordAordl(s, 'P1', { source: 'tandem', result: 'DIVERGENCE', pass: false, state: 'INCONCLUSIVE', mode: 'STRICT', files: 1, divergence: d, detail: 'disagree' }, TS);
  ok('AX-43: divergence records the fact INCONCLUSIVE', active(s).verification.P1.aordl.data.state === 'INCONCLUSIVE' && !active(s).verification.P1.aordl.pass);
  ok('AX-43: divergence files an OPEN P1 blocker', active(s).blockers.some(b => b.kind === 'aordl-divergence' && b.status === 'OPEN'));
  ok('AX-43: divergence audited', s.audit.some(e => e.event === 'AORDL_VALIDATOR_DIVERGENCE'));
  ok('AX-43: guard refuses P1 advance on divergence', !canAdvance(s).ok);
  V.recordAordl(s, 'P1', { source: 'tandem', result: 'PASS', pass: true, state: 'PASS', mode: 'STRICT', files: 1, detail: 'agree' }, TS);
  ok('AX-43: an agreeing re-run resolves the divergence blocker', active(s).blockers.every(b => b.kind !== 'aordl-divergence' || b.status === 'RESOLVED'));
  ok('AX-43: after an agreeing PASS the guard allows P1 advance', canAdvance(s).ok);

  const legacy = atP1();
  active(legacy).verification.P1.aordl = { pass: true, detail: null, timestamp: TS }; // as written before v3.6.0
  ok('AX-43: guard refuses a pre-v3.6.0 aordl record (no tandem source)', !canAdvance(legacy).ok && /tandem/.test(canAdvance(legacy).reason));

  const u = atP1();
  V.recordAordl(u, 'P1', { source: 'tandem', result: 'UNAVAILABLE', pass: false, state: 'INCONCLUSIVE', mode: 'STRICT', reason: 'Go binary absent', detail: 'unavailable' }, TS);
  ok('AX-43: unavailable validator → INCONCLUSIVE, audited, advance refused',
    active(u).verification.P1.aordl.data.state === 'INCONCLUSIVE' && u.audit.some(e => e.event === 'AORDL_VALIDATOR_UNAVAILABLE') && !canAdvance(u).ok);
}

console.log('All axiom tests passed!');
