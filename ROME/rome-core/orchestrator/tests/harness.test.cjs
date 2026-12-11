/**
 * Harness-written records (ROME-PROP-067 option A) and measured spend
 * (PROP-066 §3.3). Drives hooks/rome-hook.cjs with the event payloads Claude
 * Code sends (shapes from the PROP-067 §3.1.1 spike), against a temporary
 * framework root. Run: node tests/harness.test.cjs
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync, spawn } = require('child_process');
const { createState, save, load, active, lock, HARNESS_MODE } = require('../state');
const { recordDispatch, processReturn, extractReturn, validateReturn } = require('../subagent');
const { recordGateVerdict } = require('../guard');
const build = require('../agents-build.cjs');

let passed = 0, failed = 0;
function ok(n, c) { if (c) { console.log(`  ✓ ${n}`); passed++; } else { console.log(`  ✗ ${n}`); failed++; } }
function threw(fn, re) { try { fn(); return false; } catch (e) { return re ? re.test(e.message) : true; } }

const HOOK = path.join(__dirname, '..', 'hooks', 'rome-hook.cjs');
const GUARD = path.join(__dirname, '..', 'guard-cli.cjs');
const TS = '2026-12-11T00:00:00Z';
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rome-harness-'));
const proj = 'app';
const stateFile = path.join(root, proj, 'ARTIFACTS', '_orchestration', 'state.json');
const SID = 'sess-1';

function fresh(mode, phase = 'P1') {
  const s = createState({ project: proj, timestamp: TS });
  active(s).currentPhase = phase;
  s.harness.mode = mode;
  save(stateFile, s);
}
function hook(event, payload) {
  return spawnSync(process.execPath, [HOOK, event], {
    input: JSON.stringify({ cwd: root, session_id: SID, ...payload }),
    env: { ...process.env, ROME_HOOK_ROOT: root }, encoding: 'utf8',
  });
}
function transcript(name, prompt, usages) {
  const f = path.join(root, `${name}.jsonl`);
  const lines = [JSON.stringify({ type: 'user', message: { role: 'user', content: prompt } })];
  for (const [id, u] of usages) lines.push(JSON.stringify({ type: 'assistant', message: { id, model: 'claude-test-model', usage: u } }));
  fs.writeFileSync(f, lines.join('\n') + '\n');
  return f;
}
const st = () => load(stateFile);
const audit = ev => st().audit.filter(a => a.event === ev);

console.log('harness (PROP-067 / PROP-066 §3.3):');

// ── dispatch, return, spend through the hooks (shadow mode) ─────────────────
fresh(HARNESS_MODE.SHADOW);
const prompt = `ROME-PROJECT: ${proj}\nProduce the P1 requirements.`;
let r = hook('pre-agent', { hook_event_name: 'PreToolUse', tool_name: 'Agent', tool_use_id: 't1', tool_input: { subagent_type: 'rome-talib-p1', prompt } });
ok('pre-agent: ROME dispatch with a project line passes', r.status === 0);
r = hook('start', { hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: 'rome-talib-p1' });
let d = active(st()).dispatch.find(x => x.agent === 'a1');
ok('AX-14/45 start: dispatch recorded by the hook (source hook, role, phase, model, agent file)',
  d && d.source === 'hook' && d.role === 'talib' && d.phase === 'P1' && d.model === 'sonnet' && d.agentFile === 'rome-talib-p1' && d.status === 'RUNNING');

const tr = transcript('a1', prompt, [['m1', { input_tokens: 10, output_tokens: 50, cache_read_input_tokens: 100, cache_creation_input_tokens: 20 }],
  ['m1', { input_tokens: 10, output_tokens: 80, cache_read_input_tokens: 100, cache_creation_input_tokens: 20 }],
  ['m2', { input_tokens: 5, output_tokens: 15, cache_read_input_tokens: 200, cache_creation_input_tokens: 0 }]]);
r = hook('stop', { hook_event_name: 'SubagentStop', agent_id: 'a1', agent_type: 'rome-talib-p1', stop_hook_active: false, agent_transcript_path: tr, last_assistant_message: 'Done, no JSON here.' });
let out = r.stdout ? JSON.parse(r.stdout) : {};
ok('stop: a return with no JSON is sent back (decision block, with the errors)', out.decision === 'block' && /not accepted/.test(out.reason));
ok('stop: the rejected return leaves the dispatch RUNNING and is audited', active(st()).dispatch.find(x => x.agent === 'a1').status === 'RUNNING' && audit('RETURN_REJECTED').length === 1);

const good = { status: 'COMPLETE', summary: 'two requirements', artifacts: [{ path: 'REQ-001.yaml' }], traceabilityEdges: [], blockers: [] };
r = hook('stop', { hook_event_name: 'SubagentStop', agent_id: 'a1', agent_type: 'rome-talib-p1', stop_hook_active: true, agent_transcript_path: tr, last_assistant_message: `Here it is.\n\`\`\`json\n${JSON.stringify(good)}\n\`\`\`` });
d = active(st()).dispatch.find(x => x.agent === 'a1');
ok('stop: corrected return recorded by the hook (COMPLETE, returnSource hook)', r.stdout === '' && d.status === 'COMPLETE' && d.returnSource === 'hook' && audit('RETURN').some(a => a.agent === 'a1' && a.source === 'hook'));
const b = active(st()).budget;
ok('PROP-066 stop: spend measured from the transcript, each message id once (10+80+100+20 + 5+15+200)', b.measured === true && b.tokens === 430 && b.spend.output === 95);
ok('stop: the model that actually ran is recorded beside the tier', d.modelUsed === 'claude-test-model' && d.model === 'sonnet');
r = hook('stop', { hook_event_name: 'SubagentStop', agent_id: 'a1', agent_type: 'rome-talib-p1', stop_hook_active: false, agent_transcript_path: tr, last_assistant_message: JSON.stringify(good) });
ok('stop: a second stop for a closed dispatch records nothing', audit('RETURN').filter(a => a.agent === 'a1').length === 1 && active(st()).budget.tokens === 430);

// ── the gate verdict comes from the gate role's return ──────────────────────
hook('pre-agent', { tool_name: 'Agent', tool_input: { subagent_type: 'rome-sarah-gate', prompt: `ROME-PROJECT: ${proj}\nGate P1.` } });
hook('start', { agent_id: 'g1', agent_type: 'rome-sarah-gate' });
const gtr = transcript('g1', `ROME-PROJECT: ${proj}`, [['g', { input_tokens: 1, output_tokens: 1 }]]);
r = hook('stop', { agent_id: 'g1', agent_type: 'rome-sarah-gate', stop_hook_active: false, agent_transcript_path: gtr,
  last_assistant_message: JSON.stringify({ ...good, verdict: { gate: 'GATE-P2', decision: 'APPROVE', reasons: ['read state'] } }) });
ok('stop: a verdict naming the wrong gate is sent back', /GATE-P2 is not the gate of P1/.test((JSON.parse(r.stdout || '{}').reason) || ''));
r = hook('stop', { agent_id: 'g1', agent_type: 'rome-sarah-gate', stop_hook_active: true, agent_transcript_path: gtr,
  last_assistant_message: JSON.stringify({ ...good, verdict: { gate: 'GATE-P1', decision: 'APPROVE', reasons: ['read state.json dispatch[]', 'aordl fact passing'] } }) });
const v = active(st()).gateLedger.find(x => x.dispatchId === 'g1');
ok('AX-03 stop: gate verdict recorded from the return, bound to the hook-recorded gate dispatch', v && v.verdict === 'APPROVE' && v.source === 'hook' && v.role === 'sarah' && v.phase === 'P1');

// ── PreToolUse rules: shadow logs, enforce denies ───────────────────────────
r = hook('pre-tool', { tool_name: 'Write', tool_input: { file_path: stateFile } });
ok('shadow: orchestrator Write to state.json proceeds and is logged HARNESS_WOULD_DENY', r.status === 0 && audit('HARNESS_WOULD_DENY').some(a => a.rule === 'state-write'));
fresh(HARNESS_MODE.ENFORCE);
r = hook('pre-tool', { tool_name: 'Edit', tool_input: { file_path: stateFile } });
ok('AX-45 enforce: Edit of state.json denied (exit 2, HARNESS_DENIED)', r.status === 2 && /may not write state.json/.test(r.stderr) && audit('HARNESS_DENIED').length === 1);
r = hook('pre-tool', { tool_name: 'Bash', tool_input: { command: `node ROME/rome-core/orchestrator/guard-cli.cjs verdict ${proj}/ARTIFACTS/_orchestration/state.json --phase P1 --verdict APPROVE --role sarah --ts ${TS}` } });
ok('AX-45 enforce: orchestrator guard-cli verdict denied', r.status === 2 && /orchestrator may not record a verdict/.test(r.stderr));
r = hook('pre-tool', { tool_name: 'Bash', tool_input: { command: `node -e "const s=require('./state');require('./subagent').processReturn(s.load('${proj}/ARTIFACTS/_orchestration/state.json'),{})"` } });
ok('AX-45 enforce: orchestrator node -e processReturn denied', r.status === 2);
r = hook('pre-tool', { tool_name: 'Bash', tool_input: { command: `node ROME/rome-core/orchestrator/guard-cli.cjs check ${proj}/ARTIFACTS/_orchestration/state.json` } });
ok('enforce: orchestrator guard-cli check allowed', r.status === 0);
r = hook('pre-tool', { tool_name: 'Bash', agent_type: 'rome-sarah-gate', tool_input: { command: 'rm -rf app/SOURCE' } });
ok('AX-46 enforce: gate role rm denied', r.status === 2 && /allow-list/.test(r.stderr));
r = hook('pre-tool', { tool_name: 'Bash', agent_type: 'rome-sarah-gate', tool_input: { command: 'cd app && npm test 2>&1 | tail -20' } });
ok('AX-46 enforce: gate role test run allowed', r.status === 0);
r = hook('pre-tool', { tool_name: 'Bash', agent_type: 'rome-talib-p1', tool_input: { command: `node ROME/rome-core/orchestrator/guard-cli.cjs advance ${proj}/ARTIFACTS/_orchestration/state.json --ts ${TS}` } });
ok('enforce: a producer may not run guard-cli advance', r.status === 2);
r = hook('pre-tool', { tool_name: 'Write', agent_type: 'rome-talib-p1', tool_input: { file_path: path.join(root, proj, 'SOURCE', 'x.dart') } });
ok('enforce: writing SOURCE/ in P1 denied', r.status === 2 && /SOURCE/.test(r.stderr));
r = hook('pre-agent', { tool_name: 'Agent', tool_input: { subagent_type: 'rome-talib-p1', prompt: 'no project line' } });
ok('enforce: a ROME dispatch without ROME-PROJECT denied', r.status === 2);
r = hook('pre-agent', { tool_name: 'Agent', tool_input: { subagent_type: 'general-purpose', prompt: 'do P1' } });
ok('AX-14 enforce: a non-ROME agent spawn during a ROME project denied', r.status === 2 && /not a ROME role agent/.test(r.stderr));
(() => {
  const ev = p => spawnSync(process.execPath, [HOOK, p.e], { input: JSON.stringify({ cwd: root, session_id: 'sess-2', ...p.payload }), env: { ...process.env, ROME_HOOK_ROOT: root }, encoding: 'utf8' });
  const before = ev({ e: 'pre-agent', payload: { tool_name: 'Agent', tool_input: { subagent_type: 'general-purpose', prompt: 'x' } } });
  ev({ e: 'pre-tool', payload: { tool_name: 'Bash', tool_input: { command: `node ROME/rome-core/orchestrator/guard-cli.cjs check ${proj}/ARTIFACTS/_orchestration/state.json` } } });
  const after = ev({ e: 'pre-agent', payload: { tool_name: 'Agent', tool_input: { subagent_type: 'general-purpose', prompt: 'x' } } });
  ok('AX-14 a guard command naming the project binds the session; a later non-ROME spawn is denied', before.status === 0 && after.status === 2);
})();
r = spawnSync(process.execPath, [HOOK, 'pre-tool'], { input: JSON.stringify({ cwd: os.tmpdir(), session_id: SID, tool_name: 'Edit', tool_input: { file_path: stateFile } }), env: { ...process.env, ROME_HOOK_ROOT: root }, encoding: 'utf8' });
ok('a session not rooted at the framework root is not governed', r.status === 0);
r = spawnSync(process.execPath, [GUARD, 'harness', stateFile, '--mode', 'shadow', '--ts', TS], { encoding: 'utf8' });
ok('guard-cli harness: enforce → shadow refused without --sponsor', r.status === 1);
r = spawnSync(process.execPath, [GUARD, 'harness', stateFile], { encoding: 'utf8' });
ok('guard-cli harness: report prints mode and denials by rule', r.status === 0 && /harness mode: enforce/.test(r.stdout) && /denied \(enforce\): .*state-write 1/.test(r.stdout));

// ── engine source checks (ROME-AX-45, AX-03) ────────────────────────────────
(() => {
  const s = createState({ project: 'e', timestamp: TS });
  active(s).currentPhase = 'P1';
  recordDispatch(s, { agent: 'x', role: 'talib', phase: 'P1', timestamp: TS });
  ok('AX-45 shadow: orchestrator dispatch accepted and flagged SOURCE_UNVERIFIED', active(s).dispatch[0].source === 'orchestrator' && s.audit.some(a => a.event === 'SOURCE_UNVERIFIED' && a.kind === 'dispatch'));
  s.harness.mode = HARNESS_MODE.ENFORCE;
  ok('AX-45 enforce: orchestrator dispatch refused', threw(() => recordDispatch(s, { agent: 'y', role: 'talib', phase: 'P1', timestamp: TS }), /AX-45/));
  ok('AX-45 enforce: orchestrator return refused', threw(() => processReturn(s, { agent: 'x', role: 'talib', phase: 'P1', ...good }, TS), /AX-45/));
  ok('AX-03 enforce: unbound verdict refused', threw(() => recordGateVerdict(s, { phase: 'P1', verdict: 'APPROVE', role: 'sarah', timestamp: TS })));
  recordDispatch(s, { agent: 'g', role: 'sarah', phase: 'P1', timestamp: TS, source: 'hook' });
  ok('AX-03 enforce: orchestrator verdict bound to a real dispatch still refused', threw(() => recordGateVerdict(s, { phase: 'P1', verdict: 'APPROVE', dispatchId: 'g', timestamp: TS }), /AX-45/));
  s.harness.mode = HARNESS_MODE.SHADOW;
  recordDispatch(s, { agent: 'o', role: 'sarah', phase: 'P1', timestamp: TS });
  active(s).dispatch.find(x => x.agent === 'o').status = 'COMPLETE';
  ok('AX-03: a harness verdict citing an orchestrator-written dispatch refused', threw(() => recordGateVerdict(s, { phase: 'P1', verdict: 'APPROVE', dispatchId: 'o', source: 'hook', timestamp: TS }), /harness-recorded/));
  ok('gate-role return without a verdict is invalid', validateReturn({ agent: 'g', role: 'sarah', phase: 'P1', ...good }).some(e => /verdict/.test(e)));
  ok('extractReturn takes the last JSON object with a status', extractReturn('x {"a":1} then {"status":"FAILED","summary":"s {not json}"} end').status === 'FAILED');
})();

// ── agent files (AX-46, check 10) ───────────────────────────────────────────
(() => {
  const cfg = build.loadConfig();
  ok('13 agent files, one per role/mode', cfg.agents.length === 13);
  ok('AX-46 built agent files: the gate profile holds no write tool', build.profileProblems(cfg).length === 0 && !cfg.profiles.gate.tools.some(t => ['Write', 'Edit', 'NotebookEdit'].includes(t)));
  const bad = JSON.parse(JSON.stringify(cfg)); bad.profiles.gate.tools.push('Write');
  ok('AX-46 a gate profile with Write is a problem', build.profileProblems(bad).some(e => /AX-46/.test(e)));
  ok('AX-14 producers may not spawn agents (Agent disallowed)', cfg.profiles.producer.disallowedTools.includes('Agent'));
  const r2 = spawnSync(process.execPath, [path.join(__dirname, '..', 'agents-build.cjs'), '--check'], { encoding: 'utf8' });
  ok('committed .claude/agents/ match a fresh build (fidelity 10)', r2.status === 0);
})();

// ── lock: concurrent writers lose nothing (PROP-066 §3.3) ───────────────────
const lockFile = path.join(root, 'lock', 'state.json');
fresh(HARNESS_MODE.SHADOW);
fs.mkdirSync(path.dirname(lockFile), { recursive: true });
save(lockFile, createState({ project: 'l', timestamp: TS }));
const writer = `const s=require(${JSON.stringify(path.join(__dirname, '..', 'state.js'))});for(let i=0;i<25;i++){const r=s.lock(process.argv[1]);const st=s.load(process.argv[1]);st.audit.push({event:'W'});s.save(process.argv[1],st);r();}`;
const kids = [0, 1, 2].map(() => new Promise(res => spawn(process.execPath, ['-e', writer, lockFile]).on('exit', res)));
Promise.all(kids).then(() => {
  ok('lock: three concurrent writers × 25 load-modify-saves lose no write', load(lockFile).audit.filter(a => a.event === 'W').length === 75);
  const rel = lock(lockFile); rel(); rel();
  ok('lock: release is idempotent and removes the lock file', !fs.existsSync(`${lockFile}.lock`));
  fs.rmSync(root, { recursive: true, force: true });
  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
  console.log('All harness tests passed!');
});
