// Fidelity check 8e (ROME-PROP-065 §3.7): every MCP server a role document,
// shipped doc or plugin manifest names is on the allow list. Stops retired
// servers (activity-log-file, iterm2-terminal, rome-terminal) from returning.
// A name is: an `mcp__<server>__` token; a backticked name in a
// "consolidated MCP set" sentence; an entry in a plugin.json `mcps` list or
// `mcpServers` object. Revision-history rows are skipped.
// usage: node check-mcp-servers.cjs <ROME dir> [--all]
const fs = require('fs');
const path = require('path');
const ALLOW = new Set(['Seez', 'Mermaid', 'context7', 'Context7']);
const root = process.argv[2];
const all = process.argv.includes('--all');
const misses = [];
const REV_ROW = /^\| v?\d+\.\d+(\.\d+)? \| \d{4}-/;
function walk(d, out = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.') && e.name !== '.claude-plugin') continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const rel = p => path.relative(path.dirname(root), p);
for (const f of walk(root)) {
  if (f.endsWith('.md')) {
    const text = fs.readFileSync(f, 'utf8');
    text.split('\n').forEach((line, i) => {
      if (REV_ROW.test(line)) return;
      for (const m of line.matchAll(/mcp__([A-Za-z0-9-]+?)__/g)) if (!ALLOW.has(m[1])) misses.push(`${rel(f)}:${i + 1}: mcp__${m[1]}__`);
    });
    for (const m of text.matchAll(/consolidated MCP set[^.]*?:([\s\S]*?)\.(\s|$)/g)) {
      for (const n of m[1].matchAll(/`([^`]+)`/g)) if (!ALLOW.has(n[1])) misses.push(`${rel(f)}: MCP set names \`${n[1]}\``);
    }
  } else if (path.basename(f) === 'plugin.json') {
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    const names = [];
    (function scan(o) {
      if (Array.isArray(o)) o.forEach(scan);
      else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) {
        if (k === 'mcps' && Array.isArray(v)) names.push(...v.filter(x => typeof x === 'string'));
        else if (k === 'mcpServers') names.push(...(Array.isArray(v) ? v.map(x => (typeof x === 'string' ? x : x.name)) : Object.keys(v)));
        else scan(v);
      }
    })(j);
    for (const n of names) if (!ALLOW.has(n)) misses.push(`${rel(f)}: ${n}`);
  }
}
if (misses.length) {
  for (const m of (all ? misses : misses.slice(0, 1))) console.log(m);
  if (all) console.log(`TOTAL ${misses.length}`);
  process.exit(1);
}
process.exit(0);
