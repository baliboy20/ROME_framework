/**
 * Budget governance (ROME-PROP-040 Part D). Tracks spend in the ACTIVE increment's budget (PROP-048): active(state).budget and
 * applies a degrade-before-abort policy as a ceiling is approached. No silent
 * overrun (EP-4). Pure functions over active(state).budget. No deps.
 *
 * active(state).budget = { tokens, ceiling, degradeAt?, measured?, spend? }
 *
 * PROP-066: spend is measured by the SubagentStop hook from each ROME role
 * agent's transcript (§3.3, v4.0.0); the orchestrator's own session is not
 * counted. A ceiling with no measured spend yet reports INACTIVE — never
 * PROCEED — so the policy does not claim a protection it cannot give.
 * `measured: true` is set only by `record`, from a harness measurement (§3.3).
 */

const { active, HARNESS_SOURCES } = require('./state');

const DEFAULT_DEGRADE_FRACTION = 0.8; // begin degrading at 80% of ceiling

const SPEND_KEYS = Object.freeze(['input', 'output', 'cacheRead', 'cacheWrite']);

/**
 * Record measured spend (PROP-066 §3.3, ROME-AX-44). Only the harness measures:
 * `source` must be 'hook' or 'runner' in every harness mode — a spend figure an
 * agent declares is not a measurement. Tokens are kept by kind; the ceiling
 * applies to their sum (all four kinds: the 2026-12-10 spike showed input +
 * output alone was under a tenth of the tokens processed). Sets
 * `measured = true`. Returns the budget.
 */
function record(state, usage, timestamp) {
  if (!usage || typeof usage !== 'object') throw new Error('record: usage {input, output, cacheRead, cacheWrite, source} required (PROP-066)');
  if (!HARNESS_SOURCES.includes(usage.source)) throw new Error(`record: spend source "${usage.source || 'none'}" refused — spend is recorded only from a harness measurement (ROME-AX-44)`);
  const b = active(state).budget;
  const add = {};
  for (const k of SPEND_KEYS) {
    const v = usage[k] == null ? 0 : usage[k];
    if (!(Number.isFinite(v) && v >= 0)) throw new Error(`record: ${k} must be a number >= 0`);
    add[k] = v;
  }
  const total = SPEND_KEYS.reduce((t, k) => t + add[k], 0);
  b.spend = b.spend || { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
  for (const k of SPEND_KEYS) b.spend[k] += add[k];
  b.tokens += total;
  b.measured = true;
  state.audit.push({ event: 'SPEND', source: usage.source, ...(usage.agent ? { agent: usage.agent } : {}), ...add, total, timestamp: timestamp || null });
  return b;
}

function remaining(state) {
  const { ceiling, tokens } = active(state).budget;
  return ceiling == null ? Infinity : Math.max(0, ceiling - tokens);
}

/**
 * Policy decision for the orchestrator before launching more work.
 * @returns { action: 'PROCEED'|'INACTIVE'|'DEGRADE'|'ESCALATE', reason }
 *  - no ceiling            → PROCEED
 *  - ceiling, spend not measured → INACTIVE (PROP-066: limit recorded, not enforced)
 *  - over ceiling          → ESCALATE (PROP-040: continue/raise/reduce-scope/abort is the sponsor's call)
 *  - within degrade band   → DEGRADE (reduce parallelism / self-heal iterations)
 *  - otherwise             → PROCEED
 */
function policy(state) {
  const { ceiling, tokens } = active(state).budget;
  if (ceiling == null) return { action: 'PROCEED', reason: 'no ceiling set' };
  if (active(state).budget.measured !== true) return { action: 'INACTIVE', reason: `spend is not measured; the ${ceiling}-token limit is recorded but not enforced (PROP-066)` };
  if (tokens >= ceiling) return { action: 'ESCALATE', reason: `budget exhausted (${tokens}/${ceiling})` };
  const degradeAt = active(state).budget.degradeAt != null ? active(state).budget.degradeAt : Math.floor(ceiling * DEFAULT_DEGRADE_FRACTION);
  if (tokens >= degradeAt) return { action: 'DEGRADE', reason: `within degrade band (${tokens}/${ceiling}); reduce parallelism/self-heal` };
  return { action: 'PROCEED', reason: `within budget (${tokens}/${ceiling})` };
}

module.exports = { DEFAULT_DEGRADE_FRACTION, SPEND_KEYS, record, remaining, policy };
