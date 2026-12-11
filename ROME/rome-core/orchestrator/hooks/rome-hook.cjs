#!/usr/bin/env node
/**
 * ROME harness hooks (ROME-PROP-067 option A, PROP-066 §3.3). Wired in the repo
 * root `.claude/settings.json`; Claude Code passes the event as JSON on stdin.
 *
 *   rome-hook.cjs pre-agent   PreToolUse  (Agent)       check the dispatch, queue its project
 *   rome-hook.cjs start       SubagentStart              record the dispatch (source: hook)
 *   rome-hook.cjs stop        SubagentStop               validate + record the return, the gate
 *                                                         verdict and the measured spend
 *   rome-hook.cjs pre-tool    PreToolUse  (Write|Edit|NotebookEdit|Bash)   deny record forgery
 *
 * Harness mode is per project (`state.harness.mode`): in `shadow` a rule that
 * would deny is logged as HARNESS_WOULD_DENY and the call proceeds; in
 * `enforce` it is denied (exit 2) and logged as HARNESS_DENIED. A malformed
 * return is sent back to the sub-agent once in both modes; a second malformed
 * return closes the dispatch FAILED.
 *
 * The project comes from the first line of the dispatch prompt,
 * `ROME-PROJECT: <dir>` (relative to the framework root). SubagentStart does
 * not carry the prompt, so `pre-agent` queues the project per session and
 * `start` takes it from the queue (spike, PROP-067 §3.1.1).
 *
 * Only sessions rooted at the framework root are governed: an event whose
 * `cwd` is elsewhere (Archie's maintenance session, other projects) passes.
 * Environment: ROME_HOOK_ROOT overrides the framework root (tests).
 *
 * Honest limit (AX-45): the orchestrator's own shell is not sandboxed. The
 * Bash rules catch the direct ways to write a record, not every way.
 */
const fs = require('fs');
const path = require('path');
const { load, save, lock, active, harnessMode, HARNESS_MODE } = require('../state');
const { recordDispatch, processReturn, validateReturn, extractReturn, modelTier, GATE_ROLES } = require('../subagent');
const { recordGateVerdict } = require('../guard');
const budget = require('../budget');
const { agentEntry } = require('../agents-build.cjs');

const ROOT = path.resolve(process.env.ROME_HOOK_ROOT || path.join(__dirname, '..', '..', '..', '..'));
const SESSION_DIR = path.join(ROOT, '.claude', 'rome-hooks');
const STATE_REL = path.join('ARTIFACTS', '_orchestration', 'state.json');
const SOURCE_PHASES = ['P3.5', 'P4', 'P5'];
const SUBAGENT_DENIED_GUARD = ['verdict', 'advance', 'intake', 'aib', 'scope', 'scan', 'verify', 'harness'];

const now = () => new Date().toISOString();
const isRome = t => typeof t === 'string' && t.startsWith('rome-');
const statePathOf = project => path.join(ROOT, project, STATE_REL);

// ── session file: project queue for SubagentStart, agent → project map ──────
function sessionFile(id) { return path.join(SESSION_DIR, `${String(id || 'unknown').replace(/[^A-Za-z0-9_-]/g, '_')}.json`); }
function withSession(id, fn) {
  const f = sessionFile(id);
  fs.mkdirSync(SESSION_DIR, { recursive: true });
  const release = lock(f);
  try {
    const s = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { project: null, pending: [], agents: {} };
    const out = fn(s);
    fs.writeFileSync(f, JSON.stringify(s, null, 2));
    return out;
  } finally { release(); }
}
function readSession(id) {
  const f = sessionFile(id);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { project: null, pending: [], agents: {} };
}

/** Load-modify-save one project's state under its lock. */
function withState(project, fn) {
  const file = statePathOf(project);
  const release = lock(file);
  try {
    const state = load(file);
    const out = fn(state);
    save(file, state, now());
    return out;
  } finally { release(); }
}
function modeOf(project) {
  try { return project && fs.existsSync(statePathOf(project)) ? harnessMode(load(statePathOf(project))) : null; } catch { return null; }
}

/**
 * Apply a rule's denial. enforce → audit HARNESS_DENIED, exit 2 (Claude Code
 * shows stderr to the caller). shadow → audit HARNESS_WOULD_DENY, allow.
 * No project → log to the session folder, allow.
 */
function deny(project, rule, reason, detail) {
  const mode = modeOf(project);
  const entry = { rule, reason, ...detail, timestamp: now() };
  if (!mode) {
    fs.mkdirSync(SESSION_DIR, { recursive: true });
    fs.appendFileSync(path.join(SESSION_DIR, 'unattributed.log'), JSON.stringify({ event: 'HARNESS_WOULD_DENY', ...entry }) + '\n');
    return;
  }
  withState(project, st => { st.audit.push({ event: mode === HARNESS_MODE.ENFORCE ? 'HARNESS_DENIED' : 'HARNESS_WOULD_DENY', ...entry }); });
  if (mode === HARNESS_MODE.ENFORCE) {
    process.stderr.write(`ROME harness: ${reason} (rule ${rule}, PROP-067)\n`);
    process.exit(2);
  }
}

function projectFromPrompt(prompt) {
  const m = /^\s*ROME-PROJECT:\s*(\S+)/.exec(String(prompt || ''));
  return m ? m[1].replace(/\/+$/, '') : null;
}

/** First user message of a sub-agent transcript (its dispatch prompt). */
function transcriptPrompt(file) {
  if (!file || !fs.existsSync(file)) return null;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try {
      const d = JSON.parse(line);
      if (d.type === 'user' && d.message) {
        const c = d.message.content;
        return typeof c === 'string' ? c : Array.isArray(c) ? c.map(x => x.text || '').join('') : null;
      }
    } catch { /* skip */ }
  }
  return null;
}

/**
 * Measured spend of one sub-agent: the transcript's assistant messages, each
 * message id counted once (streaming repeats entries; the last one wins).
 */
function transcriptUsage(file) {
  const byId = new Map();
  const models = new Set();
  if (!file || !fs.existsSync(file)) return null;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    let d; try { d = JSON.parse(line); } catch { continue; }
    const m = d.message;
    if (m && m.usage && (m.id || d.uuid)) byId.set(m.id || d.uuid, m.usage);
    if (m && typeof m.model === 'string' && !m.model.startsWith('<')) models.add(m.model);
  }
  const t = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, models: [...models] };
  for (const u of byId.values()) {
    t.input += u.input_tokens || 0;
    t.output += u.output_tokens || 0;
    t.cacheRead += u.cache_read_input_tokens || 0;
    t.cacheWrite += u.cache_creation_input_tokens || 0;
  }
  return t;
}

// ── events ───────────────────────────────────────────────────────────────────
function preAgent(ev) {
  const ti = ev.tool_input || {};
  const type = ti.subagent_type;
  const sess = readSession(ev.session_id);
  if (!isRome(type)) {
    // AX-14: while a ROME project is active, a role's work runs only in a ROME agent.
    if (sess.project) deny(sess.project, 'unregistered-agent', `dispatch of "${type || 'general-purpose'}" is not a ROME role agent; dispatch a rome-* agent`, { tool: 'Agent', subagentType: type || null });
    return;
  }
  const entry = agentEntry(type);
  const project = projectFromPrompt(ti.prompt);
  const target = project || sess.project;
  if (!entry) return deny(target, 'unknown-agent', `"${type}" is not in agent-files.json`, { tool: 'Agent', subagentType: type });
  if (!project) return deny(target, 'no-project-line', `the first line of a ROME dispatch prompt must be "ROME-PROJECT: <dir>"`, { tool: 'Agent', subagentType: type });
  if (!fs.existsSync(statePathOf(project))) return deny(sess.project, 'no-state', `no state.json for project "${project}"`, { tool: 'Agent', subagentType: type });
  withSession(ev.session_id, s => { s.project = project; s.pending.push({ agentType: type, project, toolUseId: ev.tool_use_id || null, timestamp: now() }); });
}

function start(ev) {
  if (!isRome(ev.agent_type)) return;
  const entry = agentEntry(ev.agent_type);
  if (!entry) return;
  const project = withSession(ev.session_id, s => {
    const i = s.pending.findIndex(p => p.agentType === ev.agent_type);
    const p = i >= 0 ? s.pending.splice(i, 1)[0].project : s.project;
    if (p) s.agents[ev.agent_id] = p;
    return p;
  });
  if (!project || !fs.existsSync(statePathOf(project))) {
    process.stderr.write(`ROME harness: no project for ${ev.agent_type} ${ev.agent_id}; dispatch not recorded\n`);
    return;
  }
  withState(project, st => {
    if (active(st).dispatch.some(d => d.agent === ev.agent_id)) return;
    recordDispatch(st, {
      agent: ev.agent_id, role: entry.role, phase: entry.phase || active(st).currentPhase,
      model: modelTier(entry.role), agentFile: entry.name, source: 'hook', timestamp: now(),
    });
  });
}

function stop(ev) {
  if (!isRome(ev.agent_type)) return;
  const entry = agentEntry(ev.agent_type);
  if (!entry) return;
  const sess = readSession(ev.session_id);
  const project = sess.agents[ev.agent_id] || projectFromPrompt(transcriptPrompt(ev.agent_transcript_path));
  if (!project || !fs.existsSync(statePathOf(project))) {
    process.stderr.write(`ROME harness: no project for ${ev.agent_type} ${ev.agent_id}; return not recorded\n`);
    return;
  }
  const ts = now();
  const outcome = withState(project, st => {
    const inc = active(st);
    let d = [...inc.dispatch].reverse().find(x => x.agent === ev.agent_id);
    if (d && d.status !== 'RUNNING') return { done: true };
    if (!d) {
      // SubagentStart did not record it (no queue entry): record it now, visibly.
      recordDispatch(st, { agent: ev.agent_id, role: entry.role, phase: entry.phase || inc.currentPhase, model: modelTier(entry.role), agentFile: entry.name, source: 'hook', timestamp: ts });
      st.audit.push({ event: 'DISPATCH_LATE', agent: ev.agent_id, agentFile: entry.name, timestamp: ts });
      d = inc.dispatch[inc.dispatch.length - 1];
    }
    const raw = extractReturn(ev.last_assistant_message);
    const ret = raw ? { ...raw, agent: d.agent, role: d.role, phase: d.phase } : null;
    const errs = ret ? validateReturn(ret) : ['no JSON object with a "status" field at the end of the final message'];
    if (errs.length) {
      if (!ev.stop_hook_active) {
        st.audit.push({ event: 'RETURN_REJECTED', agent: d.agent, role: d.role, phase: d.phase, errors: errs, timestamp: ts });
        return { block: `ROME: your structured result was not accepted: ${errs.join('; ')}. End your final message with one corrected JSON object.` };
      }
      d.status = 'FAILED';
      d.returnSource = 'hook';
      st.audit.push({ event: 'RETURN_INVALID', agent: d.agent, role: d.role, phase: d.phase, errors: errs, timestamp: ts });
    } else {
      processReturn(st, ret, ts, { source: 'hook' });
      if (GATE_ROLES.includes(d.role) && ret.verdict) {
        try {
          recordGateVerdict(st, { phase: d.phase, verdict: ret.verdict.decision, dispatchId: d.agent, source: 'hook', timestamp: ts, note: ret.verdict.reasons.join(' | ') });
        } catch (e) {
          st.audit.push({ event: 'VERDICT_REFUSED', agent: d.agent, phase: d.phase, error: e.message, timestamp: ts });
        }
      }
    }
    // PROP-066 §3.3: measured spend from the sub-agent's own transcript.
    const u = transcriptUsage(ev.agent_transcript_path);
    const total = u ? u.input + u.output + u.cacheRead + u.cacheWrite : 0;
    if (!total) {
      st.audit.push({ event: 'SPEND_UNMEASURED', agent: d.agent, transcript: ev.agent_transcript_path || null, timestamp: ts });
      return { warn: `ROME harness: no token usage found for ${d.agent} (${ev.agent_transcript_path || 'no transcript'}); spend not recorded. The transcript format may have changed.` };
    }
    // The tier is recorded at start; the model that actually ran is read here (an Agent call may override it).
    if (u.models.length) d.modelUsed = u.models.join(',');
    budget.record(st, { input: u.input, output: u.output, cacheRead: u.cacheRead, cacheWrite: u.cacheWrite, source: 'hook', agent: d.agent }, ts);
    return {};
  });
  if (outcome.warn) process.stderr.write(outcome.warn + '\n');
  if (outcome.block) process.stdout.write(JSON.stringify({ decision: 'block', reason: outcome.block }));
}

// ── PreToolUse: record forgery and tool limits ──────────────────────────────
function projectOfFile(file) {
  let dir = path.dirname(path.resolve(ROOT, file));
  while (dir.startsWith(ROOT) && dir !== ROOT) {
    if (fs.existsSync(path.join(dir, STATE_REL))) return path.relative(ROOT, dir);
    dir = path.dirname(dir);
  }
  return null;
}
function projectOfCommand(cmd, sess) {
  const m = /([^\s'"=]+)\/ARTIFACTS\/_orchestration\/state\.json/.exec(cmd);
  if (m) { const p = path.relative(ROOT, path.resolve(ROOT, m[1])); if (fs.existsSync(statePathOf(p))) return p; }
  return sess.project;
}


function shellWritesState(cmd) {
  if (!/state\.json/.test(cmd)) return false;
  return /(>|\btee\b|\bsed\s+-i|\bmv\s|\bcp\s|\brm\s|\btruncate\b|writeFileSync|\bperl\s+-[a-z]*i)/.test(cmd.replace(/2>&1|[12]?>\s*\/dev\/null/g, ''));
}
function guardCommand(cmd) {
  const m = /guard-cli(?:\.cjs)?\s+([a-z]+)/.exec(cmd);
  return m ? m[1] : null;
}
function evalWritesRecords(cmd) {
  return /\bnode\b[^|;&]*(\s-e\b|\s-p\b|--eval|--print|\s-\s|<<)/.test(cmd) &&
    /\b(recordDispatch|processReturn|recordGateVerdict)\b|budget[^;]*\.record\s*\(|\.harness\s*=|harness\.mode/.test(cmd);
}

const GATE_ALLOW = [
  /^cd\s+\S+$/, /^pwd$/, /^echo\b[^>]*$/, /^(true|false)$/, /^test\s/, /^\[\s/,
  /^(cat|head|tail|wc|ls|tree|stat|file|diff|grep|rg|egrep|jq|yq|sort|uniq|cut|tr|column|basename|dirname|realpath)\b/,
  /^sed\s+-n\b/, /^awk\s/, /^find\s/,
  /^git\s+(log|diff|status|show|ls-files|grep|blame|rev-parse)\b/,
  /^node\s+\S*guard-cli(\.cjs)?\s+(check|trace|axioms|budget)\b/,
  /^node\s+\S*guard-cli(\.cjs)?\s+scan\s+(?!.*--ts\b).*$/,
  /^node\s+\S*guard-cli(\.cjs)?\s+harness\s+\S+\s*$/,
  /^node\s+\S*validate-[a-z-]+\.c?js\b/,
  /^(npm\s+(test|run\s+test\S*)|npx\s+(jest|vitest|tsc\s+--noEmit|eslint|playwright\s+test)|flutter\s+(test|analyze)|dart\s+(test|analyze)|go\s+(test|vet|build)|pytest|python3?\s+-m\s+pytest|cargo\s+(test|check)|mvn\s+test|gradle\s+test|\.\/gradlew\s+test)\b/,
];
function gateBashProblem(cmd) {
  const clean = cmd.replace(/2>&1|[12]?>\s*\/dev\/null/g, '');
  if (/[>]|\$\(|`/.test(clean)) return 'redirection or command substitution';
  for (const seg of clean.split(/&&|\|\||;|\||\n/).map(x => x.trim()).filter(Boolean)) {
    if (/^find\s/.test(seg) && /\s-(delete|exec|execdir|ok|fprint)/.test(seg)) return `"${seg}" (find may not modify)`;
    if (/^awk\s/.test(seg) && /system\(|print\s*>|>\s*"/.test(seg)) return `"${seg}" (awk may not write)`;
    if (!GATE_ALLOW.some(r => r.test(seg))) return `"${seg}" is not on the gate role's allow-list`;
  }
  return null;
}

/** Remember the project a session works on, from the first call that names one (AX-14 rule needs it). */
function noteProject(ev, sess, project) {
  if (project && !sess.project && fs.existsSync(statePathOf(project))) {
    withSession(ev.session_id, s => { if (!s.project) s.project = project; });
    sess.project = project;
  }
}

function preTool(ev) {
  const tool = ev.tool_name;
  const ti = ev.tool_input || {};
  const agentType = ev.agent_type || null;
  const sess = readSession(ev.session_id);
  const who = agentType || 'orchestrator';
  if (['Write', 'Edit', 'NotebookEdit', 'MultiEdit'].includes(tool)) {
    const file = ti.file_path || ti.notebook_path || '';
    const project = projectOfFile(file) || sess.project;
    noteProject(ev, sess, project);
    if (/(^|\/)_orchestration\/state\.json(\.lock)?$/.test(file)) {
      return deny(project, 'state-write', `${who} may not write state.json; records are written by the harness and guard-cli`, { tool, file, agentType });
    }
    if (/(^|\/)SOURCE\//.test(path.relative(ROOT, path.resolve(ROOT, file))) && project && fs.existsSync(statePathOf(project))) {
      const phase = active(load(statePathOf(project))).currentPhase;
      if (!SOURCE_PHASES.includes(phase)) return deny(project, 'source-phase', `writing SOURCE/ is allowed only in ${SOURCE_PHASES.join(', ')}; current phase is ${phase}`, { tool, file, agentType });
    }
    return;
  }
  if (tool !== 'Bash') return;
  const cmd = String(ti.command || '');
  const project = projectOfCommand(cmd, sess);
  noteProject(ev, sess, project);
  if (shellWritesState(cmd)) return deny(project, 'state-write', `${who} may not write state.json from the shell`, { tool, command: cmd.slice(0, 300), agentType });
  const g = guardCommand(cmd);
  if (!agentType) {
    if (g === 'verdict') return deny(project, 'orchestrator-verdict', 'the orchestrator may not record a verdict; it is taken from the gate role\'s return', { tool, command: cmd.slice(0, 300) });
    if (g === 'harness' && /--mode\s+shadow/.test(cmd) && modeOf(project) === HARNESS_MODE.ENFORCE) return deny(project, 'harness-downgrade', 'only the sponsor may return a project from enforce to shadow mode', { tool, command: cmd.slice(0, 300) });
    if (evalWritesRecords(cmd)) return deny(project, 'orchestrator-record', 'the orchestrator may not write dispatch, return, verdict, spend or harness records with node scripts', { tool, command: cmd.slice(0, 300) });
    return;
  }
  if (!isRome(agentType)) return;
  // `scan` without --ts only reads (it records nothing), so sub-agents may run it.
  if (g && SUBAGENT_DENIED_GUARD.includes(g) && !(g === 'scan' && !/--ts\b/.test(cmd))) return deny(project, 'subagent-guard', `${agentType} may not run guard-cli ${g}; the orchestrator does`, { tool, command: cmd.slice(0, 300), agentType });
  const entry = agentEntry(agentType);
  if (entry && entry.profile === 'gate') {
    const problem = gateBashProblem(cmd);
    if (problem) return deny(project, 'gate-bash', `${agentType} may only read and run checks: ${problem}`, { tool, command: cmd.slice(0, 300), agentType });
  }
}

const HANDLERS = { 'pre-agent': preAgent, start, stop, 'pre-tool': preTool };

if (require.main === module) {
  const handler = HANDLERS[process.argv[2]];
  if (!handler) { process.stderr.write(`usage: rome-hook.cjs <${Object.keys(HANDLERS).join('|')}>\n`); process.exit(0); }
  let input = '';
  process.stdin.on('data', c => { input += c; });
  process.stdin.on('end', () => {
    let ev;
    try { ev = JSON.parse(input || '{}'); } catch { process.exit(0); }
    if (!ev.cwd || path.resolve(ev.cwd) !== ROOT) process.exit(0); // not a ROME orchestrator session
    try { handler(ev); } catch (e) {
      // Fail open: a hook defect must not stop the sponsor's session. It is visible on stderr.
      process.stderr.write(`ROME harness hook error (${process.argv[2]}): ${e.message}\n`);
    }
    process.exit(0);
  });
}

module.exports = { ROOT, transcriptUsage, transcriptPrompt, projectFromPrompt, gateBashProblem, shellWritesState, evalWritesRecords, guardCommand };
