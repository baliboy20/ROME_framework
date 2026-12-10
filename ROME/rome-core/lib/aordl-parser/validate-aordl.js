/**
 * AORDL validator (Node) — one of the two implementations run in tandem to
 * record the `aordl` fact (ROME-AX-08, ROME-AX-43). Not a role skill: PROP-062
 * deleted the skill copies. The Go implementation is lib/aordl-parser-go/.
 *
 * Contract: docs/standards/aordl-standard.md §8 (finding codes AORDL-001…021,
 * canonical report, CLI). Rule values: lib/registry/validate-aordl.yaml.
 * Conformance: lib/aordl-parser/conformance/ (both implementations must pass).
 *
 * Version: 2.0.0 (ROME-PROP-063)
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const DEFAULT_RULES = path.join(__dirname, '../registry/validate-aordl.yaml');

// YAML 1.2 core schema (aordl-standard §8.1). js-yaml's CORE_SCHEMA also reads
// 0b… as a binary integer, which YAML 1.2 core does not define; such a scalar is
// a string. Found by the first tandem divergence (corpus case 021-neg-binary-like).
const CORE_INT = yaml.CORE_SCHEMA.compiledImplicit.find(t => t.tag === 'tag:yaml.org,2002:int');
const INT_12 = new yaml.Type('tag:yaml.org,2002:int', {
  kind: 'scalar',
  resolve: d => d !== null && !/^[-+]?0b/.test(d) && CORE_INT.resolve(d),
  construct: CORE_INT.construct, predicate: CORE_INT.predicate,
});
const YAML_SCHEMA = yaml.CORE_SCHEMA.extend({ implicit: [INT_12] });

function loadRules(file = DEFAULT_RULES) {
  const m = yaml.load(fs.readFileSync(file, 'utf8'));
  return {
    idPattern: new RegExp(m.id_pattern),
    required: m.required_fields,
    verbs: m.approved_verbs,
    ui: m.anti_patterns.ui_keywords,
    tech: m.anti_patterns.technical_keywords,
    generic: m.anti_patterns.generic_actors,
    ambiguous: m.anti_patterns.ambiguous_verbs,
    copilotModes: m.copilot_modes,
    apFields: m.anti_pattern_fields,
    whitelist: m.business_whitelist,
    invTerms: m.implementation_invariant_terms,
    vagueTerms: m.vague_outcome_terms,
  };
}

// §8.6 legacy rule names, kept on every finding for older readers.
const RULE = {
  'AORDL-001': 'REQUIRED_FIELDS', 'AORDL-002': 'ID_FORMAT', 'AORDL-003': 'GENERIC_ACTOR',
  'AORDL-004': 'ACTOR_CAPITALIZATION', 'AORDL-005': 'INTENT_FORMAT', 'AORDL-006': 'AMBIGUOUS_VERB',
  'AORDL-007': 'UNAPPROVED_VERB', 'AORDL-008': 'COMPOUND_INTENT', 'AORDL-009': 'UI_LANGUAGE_IN_INTENT',
  'AORDL-010': 'UI_LANGUAGE', 'AORDL-011': 'TECHNICAL_JARGON', 'AORDL-012': 'EMPTY_INVARIANTS',
  'AORDL-013': 'IMPLEMENTATION_INVARIANT', 'AORDL-014': 'NO_ERRORS', 'AORDL-015': 'ERROR_MISSING_CONDITION',
  'AORDL-016': 'ERROR_MISSING_MESSAGE', 'AORDL-017': 'EMPTY_OUTCOMES', 'AORDL-018': 'VAGUE_OUTCOME',
  'AORDL-019': 'INVALID_COPILOT_MODE', 'AORDL-020': 'UNPARSEABLE', 'AORDL-021': 'FIELD_TYPE',
};
const SEVERITY = { 'AORDL-004': 'WARN', 'AORDL-007': 'WARN', 'AORDL-012': 'WARN', 'AORDL-013': 'WARN', 'AORDL-014': 'WARN', 'AORDL-018': 'WARN' };

const isMap = v => v !== null && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date);
const usable = v => typeof v === 'string' && v.length > 0;
const truthy = v => v !== undefined && v !== null && v !== false && v !== 0 && v !== '';
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const lower = s => s.toLowerCase();
const substr = (t, k) => lower(t).includes(lower(k));
const WORD = /[A-Za-z0-9_]/;
function wordMatch(t, k) {
  const T = lower(t), K = lower(k);
  for (let i = T.indexOf(K); i !== -1; i = T.indexOf(K, i + 1)) {
    const before = i > 0 ? T[i - 1] : '';
    const after = T[i + K.length] || '';
    if (!WORD.test(before) && !WORD.test(after)) return true;
  }
  return false;
}
/** §8.1 "strings of a field": string scalars and string mapping keys at any depth. */
function stringsOf(v, out = []) {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach(x => stringsOf(x, out));
  else if (isMap(v)) for (const k of Object.keys(v)) { out.push(k); stringsOf(v[k], out); }
  return out;
}

/** §8.1: an alias that refers to its own ancestor makes the file unparseable. */
function hasCycle(v, stack = new Set()) {
  if (v === null || typeof v !== 'object') return false;
  if (stack.has(v)) return true;
  stack.add(v);
  const kids = Array.isArray(v) ? v : Object.values(v);
  for (const k of kids) if (hasCycle(k, stack)) return true;
  stack.delete(v);
  return false;
}

/** Parse a file per §8.1. Returns { doc } or { error }. */
function parseFile(file) {
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return { error: `cannot read: ${e.message}` }; }
  let doc;
  try { doc = yaml.load(text, { schema: YAML_SCHEMA }); } catch (e) { return { error: `not valid YAML: ${e.message.split('\n')[0]}` }; }
  if (!isMap(doc)) return { error: 'root is not a mapping' };
  if (hasCycle(doc)) return { error: 'recursive alias (a node contains itself)' };
  return { doc };
}

/** Apply every §8.2 rule to a parsed document. Returns raw findings (unsorted). */
function validateDoc(doc, R) {
  const f = [];
  const add = (code, p, message) => f.push({ code, path: p, severity: SEVERITY[code] || 'ERROR', message });

  for (const field of R.required) if (!has(doc, field)) add('AORDL-001', `/${field}`, `Missing required field: ${field}`);

  const scalarOk = field => {
    if (!has(doc, field) || doc[field] === null) return false;
    if (typeof doc[field] !== 'string') { add('AORDL-021', `/${field}`, `${field} must be a string`); return false; }
    return doc[field].length > 0;
  };

  if (scalarOk('ID') && !R.idPattern.test(doc.ID))
    add('AORDL-002', '/ID', `ID must be REQ- plus an optional subject prefix and a number (e.g. REQ-001, REQ-NOTIF11). Got: ${doc.ID}`);

  if (scalarOk('Actor')) {
    const a = doc.Actor;
    if (R.generic.includes(lower(a))) add('AORDL-003', '/Actor', `Actor cannot be generic "${a}"; name a specific role`);
    const first = String.fromCodePoint(a.codePointAt(0));
    if (first !== first.toUpperCase()) add('AORDL-004', '/Actor', 'Actor should be capitalized (e.g. ProjectManager)');
  }

  if (scalarOk('Intent')) {
    const intent = lower(doc.Intent).trim();
    const words = intent.split(/\s+/).filter(Boolean);
    if (words.length < 2) {
      add('AORDL-005', '/Intent', 'Intent must be "<verb> <business-object>"');
    } else {
      const verb = words[0];
      if (!R.verbs.includes(verb)) {
        if (R.ambiguous.includes(verb)) add('AORDL-006', '/Intent', `Ambiguous verb "${verb}"`);
        else add('AORDL-007', '/Intent', `Verb "${verb}" not in approved list`);
      }
      if (words.filter(w => R.verbs.includes(w)).length > 1) add('AORDL-008', '/Intent', 'Compound intent: more than one approved verb');
      for (const k of R.ui) if (intent.includes(lower(k))) add('AORDL-009', '/Intent', `Intent contains UI language "${k}"`);
    }
  }

  for (const field of R.apFields) {
    if (!has(doc, field)) continue;
    const strs = stringsOf(doc[field]);
    for (const k of R.ui) if (strs.some(t => wordMatch(t, k))) add('AORDL-010', `/${field}`, `UI language "${k}"`);
    const white = strs.some(t => R.whitelist.some(w => substr(t, w)));
    if (!white) for (const k of R.tech) if (strs.some(t => wordMatch(t, k))) add('AORDL-011', `/${field}`, `Technical jargon "${k}"`);
  }

  if (Array.isArray(doc.Invariants)) {
    if (doc.Invariants.length === 0) add('AORDL-012', '/Invariants', 'Invariants list is empty');
    doc.Invariants.forEach((x, i) => {
      if (typeof x === 'string' && R.invTerms.some(t => substr(x, t))) add('AORDL-013', `/Invariants/${i}`, 'Invariant may be implementation-specific');
    });
  }

  if (Array.isArray(doc.Errors)) {
    if (doc.Errors.length === 0) add('AORDL-014', '/Errors', 'No error conditions defined');
    doc.Errors.forEach((x, i) => {
      const m = isMap(x);
      if (!m || !(truthy(x.error) || truthy(x.condition))) add('AORDL-015', `/Errors/${i}`, `Error #${i + 1} has no "error" or "condition"`);
      if (!m || !truthy(x.message)) add('AORDL-016', `/Errors/${i}`, `Error #${i + 1} has no "message"`);
    });
  }

  if (Array.isArray(doc.Outcomes)) {
    if (doc.Outcomes.length === 0) add('AORDL-017', '/Outcomes', 'Outcomes list is empty');
    doc.Outcomes.forEach((x, i) => {
      if (typeof x === 'string' && R.vagueTerms.some(t => substr(x, t))) add('AORDL-018', `/Outcomes/${i}`, 'Outcome may be vague');
    });
  }

  if (scalarOk('CopilotMode') && !R.copilotModes.includes(doc.CopilotMode))
    add('AORDL-019', '/CopilotMode', `CopilotMode must be one of ${R.copilotModes.join(', ')}`);

  return f;
}

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
/** §8.4: dedupe by (code, path, severity) and sort by path, code, severity (bytes). */
function canonicalFindings(raw) {
  const seen = new Map();
  for (const x of raw) { const k = `${x.path}\u0000${x.code}\u0000${x.severity}`; if (!seen.has(k)) seen.set(k, x); }
  return [...seen.values()].sort((a, b) =>
    cmpBytes(a.path, b.path) || cmp(a.code, b.code) || cmp(a.severity, b.severity));
}
// Buffer comparison for byte order.
function cmpBytes(a, b) { return Buffer.compare(Buffer.from(a), Buffer.from(b)); }

/** Validate one file → canonical report (§8.4). */
function validateFile(file, mode = 'STRICT', rules = loadRules()) {
  const parsed = parseFile(file);
  const raw = parsed.error
    ? [{ code: 'AORDL-020', path: '', severity: 'ERROR', message: parsed.error }]
    : validateDoc(parsed.doc, rules);
  const findings = canonicalFindings(raw).map(x => ({ code: x.code, path: x.path, severity: x.severity, message: x.message }));
  const pass = mode === 'PERMISSIVE' || !findings.some(x => x.severity === 'ERROR');
  return { file, mode, pass, findings, _doc: parsed.doc };
}

class ValidateAORDL {
  /**
   * In-process API kept from v1 (aordl-standard §6). Returns the v1 shape plus
   * `findings` (canonical). Unparseable files return status FAIL (no throw).
   */
  static async execute(params, executionId) {
    const { requirement_file, mode = 'STRICT', output_report = null, rules_file } = params;
    const r = validateFile(requirement_file, mode, loadRules(rules_file));
    const legacy = x => ({ field: x.path.split('/')[1] || 'FILE', path: x.path, code: x.code, violation: x.message,
      severity: x.severity === 'WARN' ? 'WARNING' : 'ERROR', rule: RULE[x.code] });
    const violations = r.findings.filter(x => x.severity === 'ERROR').map(legacy);
    const warnings = r.findings.filter(x => x.severity === 'WARN').map(legacy);
    const status = r.pass ? 'PASS' : 'FAIL';
    const requirement_id = (r._doc && typeof r._doc.ID === 'string') ? r._doc.ID : 'UNKNOWN';
    const report = { requirement_id, requirement_file, mode, status, violations, warnings, findings: r.findings,
      execution_id: executionId, timestamp: new Date().toISOString() };
    let report_path = null;
    if (output_report) { report_path = output_report; fs.writeFileSync(report_path, JSON.stringify(report, null, 2)); }
    return { status, violations, warnings, findings: r.findings, report_path, requirement_id, requirement_file, mode };
  }
}
ValidateAORDL.loadRules = loadRules;
ValidateAORDL.validateFile = validateFile;
ValidateAORDL.validateDoc = validateDoc;
ValidateAORDL.canonicalFindings = canonicalFindings;
ValidateAORDL.RULE = RULE;

module.exports = ValidateAORDL;

// ---------------------------------------------------------------------------
// CLI — aordl-standard §8.5. Added 2026-09-08 (CHG-067); canonical --json
// added by PROP-063 (the older report is under --json-full).
// ---------------------------------------------------------------------------
if (require.main === module) {
  const argv = process.argv.slice(2);
  const usage = () => { console.error('usage: validate-aordl.js <file-or-directory> [...] [--mode STRICT|GUIDED|PERMISSIVE] [--json|--json-full] [--rules <manifest.yaml>]'); process.exit(2); };
  let mode = 'STRICT', out = 'text', rulesFile;
  const targets = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--mode') mode = argv[++i];
    else if (a === '--rules') rulesFile = argv[++i];
    else if (a === '--json') out = 'json';
    else if (a === '--json-full') out = 'full';
    else if (a.startsWith('--')) { console.error(`unknown flag ${a}`); usage(); }
    else targets.push(a);
  }
  if (!targets.length) usage();
  if (!['STRICT', 'GUIDED', 'PERMISSIVE'].includes(mode)) { console.error(`unknown mode "${mode}"`); process.exit(2); }
  let rules;
  try { rules = loadRules(rulesFile); } catch (e) { console.error(`cannot load rules: ${e.message}`); process.exit(2); }

  const files = [];
  for (const t of targets) {
    let st;
    try { st = fs.statSync(t); } catch { console.error(`cannot read ${t}`); process.exit(2); }
    if (st.isDirectory()) {
      files.push(...fs.readdirSync(t).filter(f => /^REQ-.*\.ya?ml$/.test(f)).sort(cmpBytes).map(f => path.join(t, f)));
    } else files.push(t);
  }
  if (!files.length) { console.error('no REQ-*.yaml files found in the given paths'); process.exit(2); }

  const reports = files.map(f => validateFile(f, mode, rules));
  const failed = reports.filter(r => !r.pass).length;
  if (out === 'json') {
    console.log(JSON.stringify(reports.map(({ _doc, ...r }) => r), null, 2));
  } else if (out === 'full') {
    (async () => {
      const full = [];
      for (const f of files) full.push(await ValidateAORDL.execute({ requirement_file: f, mode, rules_file: rulesFile }, 'cli'));
      console.log(JSON.stringify({ mode, total: full.length, passed: full.length - failed, failed, reports: full }, null, 2));
    })();
  } else {
    for (const r of reports) {
      if (r.pass && !r.findings.length) continue;
      console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.file}  findings=${r.findings.length}`);
      for (const x of r.findings) console.log(`   ${x.severity.padEnd(5)} ${x.code} ${RULE[x.code]} ${x.path || '(file)'} ${x.message || ''}`);
    }
    console.log(`\n${mode}: ${reports.length - failed}/${reports.length} passed, ${failed} failed`);
  }
  process.exitCode = failed === 0 ? 0 : 1;
}
