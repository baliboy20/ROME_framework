# ROME-PROP-063: Tandem AORDL validation — two independently written validators (Node, Go) must agree before the `aordl` fact passes

| Field | Value |
|-------|-------|
| **UID** | ROME-PROP-063 |
| **Title** | Dual-implementation AORDL validator (existing Node + clean-room Go), run in tandem; divergence is INCONCLUSIVE and files a blocker |
| **Status** | Implemented (v3.6.0) |
| **Author** | Archie |
| **Created** | 2026-10-28T00:00:00Z |
| **Origin** | Sponsor decision 2026-10-28 on PROP-062 defect F3 |
| **Targets** | `rome-core/lib/aordl-parser/validate-aordl.js` (report schema), `rome-core/lib/aordl-parser/conformance/` (new corpus), `rome-core/lib/aordl-parser-go/` (new), `rome-core/lib/aordl-parser/validate-aordl-tandem.cjs` (new), `rome-core/orchestrator/verification.js` (`aordl` fact recorder), `rome-core/orchestrator/guard-cli.cjs`, `rome-core/orchestrator/rome-doctor.cjs`, `rome-core/scripts/check-framework-fidelity.sh` (check 9), `agents/talib/modes/P1-aordl.md`, `agents/sarah/skills/quality-gate-p1/`, `rome-core/docs/foundation/ontology.md` (AX-43), `rome-core/docs/foundation/lexicon.md`, `rome-core/docs/standards/aordl-standard.md`, `rome-core/VERSION`, `rome-core/migrations/3.5.4-3.6.0/step.md`, `CHANGELOG.md` |
| **Builds On** | ROME-PROP-062 (removes the skill copies; lands first), ROME-AX-08 (`aordl` is a required P1 fact), ROME-AX-40/42 (derived values recomputed; INCONCLUSIVE is not passing), ROME-STD-AORDL |
| **Supersedes** | Nothing |

---

## In Plain Terms

Every requirement is checked by one program before the requirements phase
can finish. If that program has a bug, every project built since inherits
it, and nothing would notice. This proposal adds a second checker, written
from the rule book alone by someone who has never seen the first one, in a
different programming language. Both run on every requirement. They must
give the same answer. If they disagree, the phase cannot proceed until a
person looks at the difference. The cost is that every ROME user must have
the Go toolchain installed; the proposal says what happens when they do not.

---

## 1. Problem

`rome-core/lib/aordl-parser/validate-aordl.js` (548 lines) is the sole
source of the `aordl` fact that GATE-P1 requires (AX-08). A defect in it is
undetectable from inside the framework: its own tests
(`validate-aordl.test.cjs`, two fixtures) were written by the same author
against the same reading of the standard. The validator is also the model
for AORDL's meaning in practice: where the standard is ambiguous, the code
decides, silently.

## 2. Decision (sponsor, 2026-10-28)

Two independently written validators, in different languages, run in
tandem; differences in their results are assessed, not averaged. Go is the
second language.

## 3. Design

### 3.1 Canonical report schema (both implementations)

```json
{ "file": "<path>", "mode": "STRICT|GUIDED|PERMISSIVE", "pass": true,
  "findings": [ { "code": "AORDL-###", "path": "<yaml-pointer>", "severity": "ERROR|WARN" } ] }
```

Comparison key is the set of `(code, path, severity)`. Human messages are
excluded from comparison and may differ. `validate-aordl.js --json` is
adjusted to emit exactly this (it currently emits a richer report; the
richer form stays available under `--json-full`).

Finding codes are enumerated in `aordl-standard.md` (new §"Finding codes"),
which becomes the shared contract. A finding either implementation emits
that is not in the enumeration is itself a conformance failure.

### 3.2 Conformance corpus

`rome-core/lib/aordl-parser/conformance/<case>/{REQ.yaml, expected.json}`.
Seeded from the two existing fixtures plus one case per finding code
(positive and negative) and one per STRICT/GUIDED/PERMISSIVE difference.
Both implementations must produce `expected.json` exactly for every case.
The corpus is the executable reading of the standard; a disagreement about
what the standard means is resolved by amending the corpus and the standard
together, never by one implementation deferring to the other.

### 3.3 Clean-room rule for the Go implementation

`rome-core/lib/aordl-parser-go/` is written in a session whose inputs are
`aordl-standard.md`, the §3.1 schema and the §3.2 corpus only. The session
must not read `validate-aordl.js` or its tests. The proposal implementation
log records the session's input list. This is the independence the sponsor
asked for; without it the second validator inherits the first one's
reading.

Go ≥ 1.22, standard library only (YAML via a single vendored module is
permitted; it is listed in the step file). Built with `go build` into
`rome-core/lib/aordl-parser-go/bin/<os>-<arch>/validate-aordl`; binaries
are not committed.

### 3.4 Tandem runner

`validate-aordl-tandem.cjs <file-or-dir> --mode M --ts ISO`:

1. Runs both validators on the same input set.
2. Normalises both reports to the §3.1 key set.
3. Outcome:

| Both outputs | Result | Recorded as |
|--------------|--------|-------------|
| equal, pass | PASS | `aordl` fact pass |
| equal, fail | FAIL | `aordl` fact fail; findings returned to Talib |
| differ | DIVERGENCE | `aordl` fact **INCONCLUSIVE** (not passing, AX-42 semantics); blocker filed with the symmetric difference; audit event `AORDL_VALIDATOR_DIVERGENCE` |
| Go binary absent or build fails | UNAVAILABLE | `aordl` fact INCONCLUSIVE with reason; audit event `AORDL_VALIDATOR_UNAVAILABLE` |

There is no single-validator fallback at the gate. A `--single node|go`
flag exists for Talib's inner authoring loop only; `guard-cli verify` and
`quality-gate-p1` always use tandem. The fact recorder in `verification.js`
refuses an `aordl` record whose `source` is not `tandem`.

### 3.5 Divergence handling

A DIVERGENCE blocker is resolved only by: (a) a corpus case added that pins
the intended behaviour, (b) the wrong implementation fixed to pass it,
(c) the standard amended if the ambiguity was in the text. All three are
framework maintenance (Archie), recorded in `CHANGELOG.md`. The project
re-runs tandem after the fix. This is the mechanism by which the two
validators converge on the standard rather than on each other.

### 3.6 Environment precondition

`rome-doctor.cjs` gains a Go check (version, build succeeds, corpus passes
for both). Fidelity check **9** runs the corpus against both implementations
on every framework fidelity run. `bootstrap.sh` / `GETTING-STARTED.md` list
Go as a prerequisite.

## 4. Axiom and lexicon

- **AX-43** (new, ENFORCED): "The `aordl` fact is recorded only from a
  tandem run of two independently implemented validators over the same
  input; divergence or unavailability of either is INCONCLUSIVE, which the
  guard treats as not passing, and divergence files a blocker." Provenance:
  `validate-aordl-tandem.cjs`, `verification.js#recordVerification`
  (source check), `guard.js#canAdvance` (existing INCONCLUSIVE handling).
  Violation test tagged AX-43 under `orchestrator/tests/`.
- Lexicon: **Tandem Validation** — one mechanical fact computed by two
  independent implementations that must agree. **Validator Divergence** — a
  tandem run whose implementations disagree; a blocker, never a pass.
- Ontology §3 scope note: AX-43 proves agreement, not correctness. Two
  implementations can share a misreading only if the corpus does; the corpus
  is the guard against that, and it is reviewed, not generated.

## 5. Costs stated

| Cost | Mitigation |
|------|------------|
| The deterministic core is no longer "plain Node, no deps". Go toolchain required by every ROME user. | `rome-doctor` detects; UNAVAILABLE is explicit and audited, never a silent downgrade. Sponsor accepted this cost. |
| Two implementations to maintain; every standard change is a two-place change. | The corpus is the change unit: amend corpus and standard, then both implementations must pass; fidelity 9 enforces. |
| P1 wall-clock roughly doubles for validation. | Validation is milliseconds per file; negligible against LLM dispatch time. |
| Clean-room independence is a process claim, not a mechanical one. | Recorded input list in the implementation log; fidelity cannot verify it. Stated honestly as such. |

## 6. Convention level

MINOR 3.5.4 → 3.6.0: the meaning of a required fact changes (an `aordl`
record from a single validator is no longer acceptable). Migration step
`3.5.4-3.6.0`: no artifact transforms; one gap, `GAP-aordl-rerun`: every
increment with a recorded `aordl` fact must re-record it via tandem before
new P1 work; `rome-upgrade.cjs` writes it to `state.upgrade.pending`.

## 7. Verification

1. Corpus: both implementations pass every case (`fidelity 9`).
2. `validate-aordl-tandem.cjs` on `conformance/` → PASS for every passing case, FAIL with identical keys for every failing case.
3. Inject a deliberate one-rule change into a scratch copy of either implementation → DIVERGENCE, blocker filed, fact INCONCLUSIVE, guard refuses P1 advance (AX-43 violation test).
4. Rename the Go binary → UNAVAILABLE, fact INCONCLUSIVE, audit event present.
5. `verification.js` rejects an `aordl` record with `source: 'node'`.
6. `rome-doctor` reports the Go check; fidelity all-pass.

## 8. Acceptance criteria

- AC1: Canonical schema in `aordl-standard.md`; finding codes enumerated; both validators emit only enumerated codes.
- AC2: Corpus ≥ one positive and one negative case per finding code; both implementations 100%.
- AC3: Go implementation present with a recorded clean-room input list in the implementation log.
- AC4: Tandem runner implements the four outcomes of §3.4; no gate path uses a single validator.
- AC5: AX-43 in ontology v1.x with provenance and tagged violation test; lexicon terms added.
- AC6: `rome-doctor` Go check; fidelity 9; prerequisites documented.
- AC7: Framework 3.6.0; migration step with `GAP-aordl-rerun`; UID registry rows and revision log entry.

---

## Revision Log

| Rev | Date (ISO 8601) | Summary |
|-----|------------------|---------|
| v1.0 | 2026-10-28T00:00:00Z | Draft. Sponsor decision: dual-language tandem validator. Schema, corpus, clean-room rule, four-outcome runner, AX-43, costs, MINOR bump with re-record gap. |
| v1.1 | 2026-12-05T00:00:00Z | Implemented (v3.6.0). **Clean-room input list (AC3)** — the Go session opened only: `ROME/rome-core/docs/standards/aordl-standard.md`, `ROME/rome-core/lib/registry/validate-aordl.yaml`, `ROME/rome-core/lib/aordl-parser/run-conformance.cjs`, `ROME/rome-core/lib/aordl-parser/go-binary.cjs` (harness; no validation logic), the 71 `conformance/*/REQ.yaml` + `expected.json` of the time, and the yaml.v3 source in the Go module cache; it was instructed not to read `validate-aordl.js`, its tests or fixtures, and reported that it did not. It recorded 23 ambiguities (its README). Corpus authored by hand from §8, then Node checked against it (71/71 first run). Tandem probes then found 4 divergences + 1 Node crash; each pinned (corpus 81 cases), §8.1 made exact, wrong side fixed; Go fixes made post-clean-room by maintenance. §7 verification: 1–6 all run and passing (mutation of a scratch Go copy → 4 corpus mismatches and tandem DIVERGENCE + blocker + guard refusal; binary absent with no Go on PATH → UNAVAILABLE). Deviations: runner has no `--ts`; `guard.js#canAdvance` also refuses pre-v3.6.0 records; YAML-reading rules added to §8.1; corner cases declared unspecified (divergence blocks). Open questions carried in CHANGELOG v3.6.0 (STRICT vs warnings; null/empty scalar fields; non-list list fields). |
