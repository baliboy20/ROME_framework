#!/usr/bin/env node
/**
 * Tandem AORDL validation (ROME-PROP-063, ROME-AX-43, aordl-standard §9).
 * Runs the Node and Go validators over the same input, mode and manifest and
 * compares their canonical reports (§8.4: file, mode, pass, (code,path,severity)).
 *
 *   PASS         both agree, every file passes
 *   FAIL         both agree, some file fails
 *   DIVERGENCE   they disagree          → `aordl` fact INCONCLUSIVE + P1 blocker
 *   UNAVAILABLE  Go absent/unbuildable, or a validator crashed → INCONCLUSIVE
 *
 * usage: validate-aordl-tandem.cjs <file-or-dir> [...] [--mode M] [--rules F] [--json] [--single node|go]
 *   --single runs one validator for authoring loops; its result is never a
 *   tandem result and cannot be recorded as the `aordl` fact.
 * Exit: 0 PASS, 1 FAIL, 3 DIVERGENCE, 4 UNAVAILABLE, 2 usage error.
 */
const path = require('path');
const { spawnSync } = require('child_process');
const { resolveGoBinary } = require('./go-binary.cjs');

const NODE_CLI = path.join(__dirname, 'validate-aordl.js');
// Both validators always get the same manifest explicitly (aordl-standard §9).
const DEFAULT_RULES = path.join(__dirname, '..', 'registry', 'validate-aordl.yaml');

function runOne(name, cmd, pre, targets, mode, rules) {
  const args = [...pre, ...targets, '--mode', mode, '--json', ...(rules ? ['--rules', rules] : [])];
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.error) return { error: `${name}: ${r.error.message}` };
  if (r.status !== 0 && r.status !== 1) return { error: `${name} exited ${r.status}: ${(r.stderr || '').trim().split('\n')[0]}` };
  try {
    const reports = JSON.parse(r.stdout);
    if (!Array.isArray(reports)) throw new Error('not an array');
    return { reports };
  } catch (e) { return { error: `${name} printed no canonical JSON report (${e.message})` }; }
}

const fkey = f => `${f.code} ${f.path || '(file)'} ${f.severity}`;
/** Differences between two report arrays; [] when they agree (§8.4). */
function diffReports(a, b) {
  const out = [];
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const x = a[i], y = b[i];
    if (!x || !y) { out.push({ file: (x || y).file, issue: `report present only from ${x ? 'node' : 'go'}` }); continue; }
    if (x.file !== y.file) { out.push({ file: x.file, issue: `file order differs (go: ${y.file})` }); continue; }
    if (x.mode !== y.mode) out.push({ file: x.file, issue: `mode node=${x.mode} go=${y.mode}` });
    if (x.pass !== y.pass) out.push({ file: x.file, issue: `pass node=${x.pass} go=${y.pass}` });
    const xs = (x.findings || []).map(fkey), ys = (y.findings || []).map(fkey);
    const onlyNode = xs.filter(k => !ys.includes(k)), onlyGo = ys.filter(k => !xs.includes(k));
    if (onlyNode.length || onlyGo.length) out.push({ file: x.file, onlyNode, onlyGo });
    else if (xs.join('|') !== ys.join('|')) out.push({ file: x.file, issue: 'same findings in a different order (§8.4 requires byte-order sort)' });
  }
  return out;
}

/**
 * Run the tandem. Returns
 *   { source:'tandem', result, pass, state, detail, files, failed, divergence?, reason?, reports? }
 * `state` uses the fact vocabulary: PASS | FAIL | INCONCLUSIVE.
 */
function runTandem(targets, { mode = 'STRICT', rules = DEFAULT_RULES, goBin } = {}) {
  const base = { source: 'tandem', mode };
  const go = goBin ? { bin: goBin } : resolveGoBinary({ build: true });
  if (!go.bin) {
    return { ...base, result: 'UNAVAILABLE', pass: false, state: 'INCONCLUSIVE', reason: go.reason,
      detail: `aordl: Go validator unavailable — ${go.reason} (ROME-AX-43; no single-validator fallback)` };
  }
  const n = runOne('node', process.execPath, [NODE_CLI], targets, mode, rules);
  const g = runOne('go', go.bin, [], targets, mode, rules);
  if (n.error || g.error) {
    const reason = [n.error, g.error].filter(Boolean).join('; ');
    return { ...base, result: 'UNAVAILABLE', pass: false, state: 'INCONCLUSIVE', reason, detail: `aordl: validator could not run — ${reason} (ROME-AX-43)` };
  }
  const divergence = diffReports(n.reports, g.reports);
  const files = n.reports.length;
  if (divergence.length) {
    return { ...base, result: 'DIVERGENCE', pass: false, state: 'INCONCLUSIVE', files, divergence,
      detail: `aordl: Node and Go validators disagree on ${divergence.length} file(s) — a framework defect, not a requirement defect (ROME-AX-43)` };
  }
  const failed = n.reports.filter(r => !r.pass);
  const pass = failed.length === 0;
  return { ...base, result: pass ? 'PASS' : 'FAIL', pass, state: pass ? 'PASS' : 'FAIL', files, failed: failed.length,
    reports: n.reports,
    detail: pass ? `aordl: ${files} file(s) pass ${mode} (Node and Go agree)` : `aordl: ${failed.length}/${files} file(s) fail ${mode}: ${failed.slice(0, 10).map(r => path.basename(r.file)).join(', ')}${failed.length > 10 ? ', …' : ''}` };
}

module.exports = { runTandem, diffReports };

if (require.main === module) {
  const argv = process.argv.slice(2);
  let mode = 'STRICT', rules, json = false, single;
  const targets = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--mode') mode = argv[++i];
    else if (a === '--rules') rules = argv[++i];
    else if (a === '--json') json = true;
    else if (a === '--single') single = argv[++i];
    else if (a.startsWith('--')) { console.error(`unknown flag ${a}`); process.exit(2); }
    else targets.push(a);
  }
  if (!targets.length || (single && !['node', 'go'].includes(single))) {
    console.error('usage: validate-aordl-tandem.cjs <file-or-dir> [...] [--mode M] [--rules F] [--json] [--single node|go]');
    process.exit(2);
  }
  if (single) {
    const cmd = single === 'node' ? [process.execPath, [NODE_CLI]] : [resolveGoBinary({ build: true }).bin, []];
    if (!cmd[0]) { console.error('Go validator unavailable'); process.exit(4); }
    const r = spawnSync(cmd[0], [...cmd[1], ...targets, '--mode', mode, ...(json ? ['--json'] : []), ...(rules ? ['--rules', rules] : [])], { stdio: 'inherit' });
    console.error(`(single validator: ${single} — not a tandem result; cannot be recorded as the aordl fact)`);
    process.exit(r.status === null ? 4 : r.status);
  }
  const t = runTandem(targets, { mode, rules });
  if (json) console.log(JSON.stringify(t, null, 2));
  else {
    console.log(`${t.result}  ${t.detail}`);
    for (const d of t.divergence || []) {
      console.log(`  ${d.file}${d.issue ? ': ' + d.issue : ''}`);
      for (const k of d.onlyNode || []) console.log(`    only node: ${k}`);
      for (const k of d.onlyGo || []) console.log(`    only go:   ${k}`);
    }
    for (const r of (t.reports || []).filter(r => !r.pass)) {
      console.log(`  FAIL ${r.file}`);
      for (const f of r.findings) console.log(`    ${f.severity.padEnd(5)} ${f.code} ${f.path || '(file)'} ${f.message || ''}`);
    }
  }
  process.exit({ PASS: 0, FAIL: 1, DIVERGENCE: 3, UNAVAILABLE: 4 }[t.result]);
}
