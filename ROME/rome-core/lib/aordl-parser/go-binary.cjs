/**
 * Locate (and if asked, build) the Go AORDL validator (ROME-PROP-063 §3.3).
 * Binary: lib/aordl-parser-go/bin/<GOOS>-<GOARCH>/validate-aordl[.exe]; not committed.
 * Returns { bin } or { bin: null, reason }.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const SRC = path.join(__dirname, '..', 'aordl-parser-go');
const GOOS = { darwin: 'darwin', linux: 'linux', win32: 'windows' }[process.platform] || process.platform;
const GOARCH = { x64: 'amd64', arm64: 'arm64', ia32: '386' }[process.arch] || process.arch;
const BIN = path.join(SRC, 'bin', `${GOOS}-${GOARCH}`, `validate-aordl${GOOS === 'windows' ? '.exe' : ''}`);

function goVersion() {
  try { return execFileSync('go', ['version'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return null; }
}
function build() {
  if (!fs.existsSync(path.join(SRC, 'go.mod'))) return { bin: null, reason: `no Go source at ${SRC}` };
  if (!goVersion()) return { bin: null, reason: 'Go toolchain not found on PATH (go version failed)' };
  try {
    execFileSync('go', ['build', '-mod=vendor', '-o', BIN, '.'], { cwd: SRC, stdio: ['ignore', 'pipe', 'pipe'] });
    return { bin: BIN };
  } catch (e) { return { bin: null, reason: `go build failed: ${String(e.stderr || e.message).trim().split('\n')[0]}` }; }
}
function resolveGoBinary({ build: doBuild = true, rebuild = false } = {}) {
  if (!rebuild && fs.existsSync(BIN)) return { bin: BIN };
  if (!doBuild) return { bin: null, reason: `Go validator binary absent: ${BIN}` };
  return build();
}
module.exports = { resolveGoBinary, goVersion, BIN, SRC };
