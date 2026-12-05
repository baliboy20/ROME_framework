// Fidelity check 8d (ROME-PROP-062 §3.8): every skill a role's ROBOT.md or modes/*.md
// cites must exist as a directory under agents/<role>/skills/.
// A citation is a `/name` token in backticks, or a `- name` list item under a heading
// containing "Skill". Artefact folder names are allowlisted.
// usage: node check-skill-citations.cjs <agentsDir> [--all]   (--all: report every miss)
const fs = require('fs');
const path = require('path');
const agentsDir = process.argv[2];
const all = process.argv.includes('--all');
const ALLOW = new Set(['design-assets', 'design-decisions', 'design-system']);
const misses = [];
for (const role of fs.readdirSync(agentsDir).sort()) {
  const rdir = path.join(agentsDir, role);
  if (!fs.statSync(rdir).isDirectory()) continue;
  const sdir = path.join(rdir, 'skills');
  const have = new Set(fs.existsSync(sdir) ? fs.readdirSync(sdir).filter(d => fs.statSync(path.join(sdir, d)).isDirectory()) : []);
  const files = [path.join(rdir, 'ROBOT.md')];
  const mdir = path.join(rdir, 'modes');
  if (fs.existsSync(mdir)) for (const m of fs.readdirSync(mdir)) if (m.endsWith('.md')) files.push(path.join(mdir, m));
  for (const f of files) {
    if (!fs.existsSync(f)) continue;
    let inSkill = false;
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      const h = line.match(/^#+\s+(.*)/);
      if (h) inSkill = /skill/i.test(h[1]);
      const toks = [];
      for (const m of line.matchAll(/`\/([a-z][a-z0-9-]+)(?=[`\s])/g)) toks.push(m[1]);
      if (inSkill) {
        const li = line.match(/^\s*[-*]\s+`?([a-z][a-z0-9]*(?:-[a-z0-9]+)+)`?(?=[\s:`,.]|$)/);
        if (li) toks.push(li[1]);
      }
      for (const t of toks) {
        if (ALLOW.has(t) || have.has(t)) continue;
        misses.push(`${path.relative(path.dirname(agentsDir), f)}:${i + 1}: ${t}`);
      }
    });
  }
}
if (misses.length) {
  for (const m of (all ? misses : misses.slice(0, 1))) console.log(m);
  if (all) console.log(`TOTAL ${misses.length}`);
  process.exit(1);
}
process.exit(0);
