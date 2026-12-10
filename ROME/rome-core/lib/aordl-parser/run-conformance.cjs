#!/usr/bin/env node
/**
 * AORDL conformance runner (ROME-PROP-063, aordl-standard §8).
 * Runs one or both validator implementations over every case in conformance/
 * and compares each canonical report with the case's expected.json
 * (mode, pass and the (code, path, severity) sequence; messages ignored).
 *
 * usage: run-conformance.cjs [--impl node|go|both] [--go-bin <path>] [--quiet]
 * Exit: 0 every case matches for every implementation run; 1 otherwise;
 *       2 an implementation could not be run (e.g. Go binary missing).
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { resolveGoBinary } = require('./go-binary.cjs');

const arg = f => { const i = process.argv.indexOf(f); return i >= 0 ? process.argv[i + 1] : undefined; };
const impl = arg('--impl') || 'both';
const quiet = process.argv.includes('--quiet');
const DIR = path.join(__dirname, 'conformance');
const NODE_CLI = path.join(__dirname, 'validate-aordl.js');
const RULES = path.join(__dirname, '..', 'registry', 'validate-aordl.yaml');

const impls = [];
if (impl === 'node' || impl === 'both') impls.push({ name: 'node', cmd: process.execPath, pre: [NODE_CLI] });
if (impl === 'go' || impl === 'both') {
  const bin = arg('--go-bin') || resolveGoBinary({ build: true }).bin;
  if (!bin) { console.error('run-conformance: Go validator unavailable (binary absent and could not be built)'); process.exit(2); }
  impls.push({ name: 'go', cmd: bin, pre: [] });
}

function run(im, file, mode) {
  let out;
  try { out = execFileSync(im.cmd, [...im.pre, file, '--mode', mode, '--json', '--rules', RULES], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { if (e.status === 1) out = e.stdout; else throw new Error(`${im.name} exited ${e.status}: ${(e.stderr || '').trim()}`); }
  const arr = JSON.parse(out);
  if (!Array.isArray(arr) || arr.length !== 1) throw new Error(`${im.name}: expected a one-element JSON array`);
  return arr[0];
}
const keyOf = r => JSON.stringify({ mode: r.mode, pass: r.pass, findings: (r.findings || []).map(f => [f.code, f.path, f.severity]) });

let bad = 0, total = 0;
const cases = fs.readdirSync(DIR).filter(d => fs.existsSync(path.join(DIR, d, 'expected.json'))).sort();
for (const im of impls) {
  let ok = 0;
  for (const c of cases) {
    total++;
    const exp = JSON.parse(fs.readFileSync(path.join(DIR, c, 'expected.json'), 'utf8'));
    let got;
    try { got = run(im, path.join(DIR, c, 'REQ.yaml'), exp.mode); }
    catch (e) { console.error(`run-conformance: ${e.message}`); process.exit(2); }
    if (keyOf(got) === keyOf(exp)) { ok++; continue; }
    bad++;
    console.log(`MISMATCH [${im.name}] ${c}\n  expected ${keyOf(exp)}\n  got      ${keyOf(got)}`);
  }
  if (!quiet) console.log(`${im.name}: ${ok}/${cases.length} cases match`);
}
process.exit(bad ? 1 : 0);
