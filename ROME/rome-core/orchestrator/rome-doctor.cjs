#!/usr/bin/env node
/**
 * rome-doctor.cjs — project health check (ROME-PROP-056).
 * Read-only: reports TDR-register damage, never repairs it (restoration is a
 * sponsor action, recorded via the sanctioned APIs).
 *
 * usage: rome-doctor.cjs <projectDir>
 *
 * Checks:
 *   1. Register loss: ARTIFACTS cite TDR-## but state.tdrs is empty (AX-36).
 *   2. Duplicate deviation ids in state.tdrDeviations.
 *   3. Over-supersession advisory: whole-TDR SUPERSEDED entries listed for
 *      sponsor review — a legacy unscoped deviation may have closed a
 *      multi-component TDR that should be APPROVED with a carve-out (AX-37).
 *   4. AORDL tandem readiness (ROME-PROP-063, AX-43): Go toolchain present,
 *      Go validator builds, and both validators pass the conformance corpus.
 *      Without this the P1 `aordl` fact can only be INCONCLUSIVE.
 * Exit: 0 clean, 1 findings, 2 usage/load error.
 */
const fs = require('fs');
const path = require('path');
const { load } = require('./state.js');

const projectDir = process.argv[2];
if (!projectDir) { console.error('usage: rome-doctor.cjs <projectDir>'); process.exit(2); }
const stateFile = path.join(projectDir, 'ARTIFACTS', '_orchestration', 'state.json');
if (!fs.existsSync(stateFile)) { console.error(`rome-doctor: no state.json at ${stateFile}`); process.exit(2); }
const state = load(stateFile);

function* walkFiles(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== '.git') yield* walkFiles(p); }
    else if (/\.(md|ya?ml|json|txt)$/i.test(e.name)) yield p;
  }
}

const findings = [];

// 1. Register loss (AX-36)
if (!(state.tdrs || []).length) {
  const artifactsDir = path.join(projectDir, 'ARTIFACTS');
  const citing = [];
  if (fs.existsSync(artifactsDir)) {
    for (const f of walkFiles(artifactsDir)) {
      if (f === stateFile) continue;
      if (/\bTDR-\d+\b/.test(fs.readFileSync(f, 'utf8'))) citing.push(path.relative(projectDir, f));
    }
  }
  const everPopulated = state.tdrsEverPopulated ||
    (state.audit || []).some(a => a.event === 'INTAKE_FINALIZED' && a.tdrs > 0);
  if (citing.length || everPopulated) {
    findings.push(`REGISTER LOST (AX-36): state.tdrs is empty but ${everPopulated ? 'the audit trail shows it was populated' : 'artifacts cite TDRs'}${citing.length ? `; ${citing.length} artifact(s) cite TDR ids (e.g. ${citing.slice(0, 3).join(', ')})` : ''}. Restore via a sponsor-confirmed re-intake from decisions.tdr.yaml (git history is the source).`);
  }
}

// 2. Duplicate deviation ids
const seen = new Map();
for (const d of state.tdrDeviations || []) {
  if (seen.has(d.id)) findings.push(`DUPLICATE DEVIATION ID: ${d.id} appears more than once (targets ${seen.get(d.id)} and ${d.tdr}). Ids are minted from tdrDeviationSeq as of PROP-056 — re-id the later entry via sponsor decision.`);
  else seen.set(d.id, d.tdr);
}

// 3. Over-supersession advisory (AX-37)
for (const t of state.tdrs || []) {
  if (t.status === 'SUPERSEDED') {
    const dev = (state.tdrDeviations || []).find(d => d.id === t.supersededBy);
    findings.push(`ADVISORY over-supersession review: ${t.id} is SUPERSEDED in full by ${t.supersededBy || '(unknown)'}${dev && dev.scope ? '' : ' (unscoped legacy deviation)'}. If that deviation changed only one component, sponsor may reinstate ${t.id} as APPROVED with a carve-out (AX-37).`);
  }
}

// 4. AORDL tandem readiness (PROP-063, AX-43)
{
  const lib = path.join(__dirname, '..', 'lib', 'aordl-parser');
  const { goVersion, resolveGoBinary } = require(path.join(lib, 'go-binary.cjs'));
  const v = goVersion();
  if (!v) {
    findings.push('AORDL TANDEM UNAVAILABLE (AX-43): the Go toolchain is not on PATH (`go version` failed). Install Go 1.22 or later; until then the P1 `aordl` fact records INCONCLUSIVE and P1 cannot complete.');
  } else {
    const b = resolveGoBinary({ build: true, rebuild: true });
    if (!b.bin) findings.push(`AORDL TANDEM UNAVAILABLE (AX-43): ${v} found, but the Go validator did not build — ${b.reason}.`);
    else {
      const r = require('child_process').spawnSync(process.execPath, [path.join(lib, 'run-conformance.cjs'), '--impl', 'both', '--quiet'], { encoding: 'utf8' });
      if (r.status !== 0) findings.push(`AORDL CONFORMANCE FAILED (AX-43): a validator disagrees with the conformance corpus — a framework defect; report it to framework maintenance. ${(r.stdout + r.stderr).trim().split('\n').slice(0, 3).join(' | ')}`);
      else console.log(`rome-doctor: AORDL tandem ready (${v}; both validators pass the conformance corpus).`);
    }
  }
}

if (!findings.length) { console.log('rome-doctor: no findings — TDR register healthy; AORDL tandem ready.'); process.exit(0); }
console.log(`rome-doctor: ${findings.length} finding(s)\n`);
for (const f of findings) console.log(`- ${f}`);
process.exit(1);
