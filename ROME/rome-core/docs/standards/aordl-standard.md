# AORDL Standard

| Field | Value |
|-------|-------|
| **UID** | ROME-STD-AORDL |
| **Title** | AORDL (AI-Optimized Requirement Design Language) — Authoritative Standard |
| **Status** | Active |
| **Created** | 2026-06-18T00:00:00Z |
| **Origin** | ROME-PROP-034 Track A (standards extraction) + ROME-PLAN-035 Stage 1 |
| **Machine rules** | `ROME/rome-core/lib/registry/validate-aordl.yaml` |
| **Validators** | `ROME/rome-core/lib/aordl-parser/validate-aordl.js` (Node) and `ROME/rome-core/lib/aordl-parser-go/` (Go), run in tandem (§9) |
| **Template** | `ROME/rome-core/templates/aordl/REQ-TEMPLATE.yaml` |

This is the single source of truth for AORDL requirement structure and validation. It is consumed by all roles that author, validate, or transform requirements. The machine-readable rule **values** live in the manifest above and MUST stay in sync with this document; the validator reads the manifest.

---

## 1. Purpose

AORDL expresses requirements as structured, business-level intents free of UI language and technical implementation detail, so they are unambiguous to both humans and LLM agents and traceable through the ROME lifecycle.

## 2. The 13 Required Fields

Every requirement file MUST contain all 13:

| # | Field | Meaning |
|---|-------|---------|
| 1 | `ID` | Unique identifier: `REQ-` plus an optional subject prefix and a number — `REQ-001` or `REQ-NOTIF11`. The prefix is optional; both forms are valid. |
| 2 | `Actor` | A single specific role (not generic "user") |
| 3 | `Intent` | `<approved-verb> <business-object>` — atomic |
| 4 | `Preconditions` | System state required before execution |
| 5 | `Conditions` | Contextual business conditions (may be empty) |
| 6 | `Postconditions` | System state after successful execution |
| 7 | `Outcomes` | Observable results from the Actor's perspective |
| 8 | `Invariants` | Domain truths that must always hold |
| 9 | `NonFunctional` | Performance/Security/Scalability/Usability/Reliability |
| 10 | `Errors` | Each with a condition and a user-facing message |
| 11 | `ScopeBoundary` | Explicit InScope / OutOfScope |
| 12 | `OpenQuestions` | Each with status OPEN/RESOLVED/DEFERRED |
| 13 | `CopilotMode` | STRICT / GUIDED / PERMISSIVE |

## 3. Approved Atomic Verbs (Intent)

`create, read, update, delete, submit, approve, reject, cancel, archive, restore, export, import, view, search`

Intent must be a single verb + business object. Compound intents (multiple approved verbs) are rejected.

## 4. Anti-Patterns (rejected)

| Class | Examples | Rule |
|-------|----------|------|
| **UI language** | click, button, screen, form, page, dropdown, checkbox, menu, dialog, popup, tab, textbox | Describe business intent, not interface actions |
| **Technical jargon** | sql, endpoint, rest, http, post, patch, backend, frontend, microservice, database, schema, query | Use domain language, not implementation |
| **Generic actors** | user, person, someone, anybody, somebody, end-user, actor, role, stakeholder, admin | Use a specific role |
| **Ambiguous verbs** | manage, handle, process, do, perform, support, enable, facilitate, maintain, deal | Use a specific atomic verb |

**Business whitelist:** terms like "api token", "JSON format", "CSV/PDF format", "delete task" legitimately contain technical-looking words and are exempted from the jargon check (manifest key `business_whitelist`; exact rule: §8.2, AORDL-011).

## 5. Validation Modes

| Mode | Behavior |
|------|----------|
| **STRICT** | Any violation = FAIL. **Required for GATE-P1.** |
| **GUIDED** | Only ERROR-severity violations fail; warnings reported. |
| **PERMISSIVE** | Always PASS; issues reported only. |

This makes AORDL validation the **deterministic accuracy backbone at P1** (ROME-PROP-035 §3.5.3): a mechanical, non-LLM check the orchestrator/guard can rely on before advancing past requirements.

## 6. Usage

```bash
# Authoring (one validator; records nothing):
node rome-core/lib/aordl-parser/validate-aordl.js <path> [...] [--mode STRICT|GUIDED|PERMISSIVE] [--json|--json-full]
# Both validators, compared (what the gate uses; §9):
node rome-core/lib/aordl-parser/validate-aordl-tandem.cjs <path> [...] [--mode M]
# Record the P1 fact (the only writer):
node rome-core/orchestrator/guard-cli.cjs verify <state.json> --ts <iso> --phase P1
```

`--json` prints the canonical report (§8.4); `--json-full` the pre-v3.6.0 report.

Exit code 0 when every file passes, 1 when any fails, 2 on a usage or read
error — so the P1 gate can record the fact without parsing prose. A file that
cannot be parsed is reported as a FAIL for that file (rule `UNPARSEABLE`) and
never halts the run.

Also callable in-process: `ValidateAORDL.execute({ requirement_file, mode, output_report })`.

Regression: `node ROME/rome-core/lib/aordl-parser/validate-aordl.test.cjs` (Node API). Conformance: `node ROME/rome-core/lib/aordl-parser/run-conformance.cjs --impl both` (fidelity check 9).

## 7. Maintenance

To change a rule: edit this standard, `validate-aordl.yaml` and the conformance corpus together, then make both implementations pass the corpus (fidelity check 9). The corpus is the unit of change. Do not hardcode rule values in the validator code. **ROME-GUIDE-001** (repo root, `REQUIREMENTS-AUTHORING-GUIDE.md`) quotes the verb and anti-pattern lists verbatim for external authors — update it in the same change.

## 8. Finding codes and canonical report (ROME-PROP-063)

This section is the contract two independently written validators implement:
`lib/aordl-parser/validate-aordl.js` (Node) and `lib/aordl-parser-go/` (Go).
They run in tandem (§9). Where this section and either implementation differ,
this section and the conformance corpus (`lib/aordl-parser/conformance/`)
decide; an implementation never defers to the other.

Rule values (keyword lists, verbs, whitelist, ID pattern) come from the
manifest `lib/registry/validate-aordl.yaml`. Key names below are manifest keys.

### 8.1 Definitions

- **Document.** The file is parsed as YAML 1.2 (core schema). It must hold
  exactly one YAML document whose root is a mapping.
- **Scalar types (core schema).** Null: `~`, `null`, `Null`, `NULL`, or no
  content. Boolean: `true`/`True`/`TRUE`, `false`/`False`/`FALSE`. Integer:
  decimal, `0o` octal, `0x` hex. Float: decimal with fraction or exponent,
  `.inf`, `-.inf`, `.nan` (and their capitalised forms). Every other plain
  scalar is a string: `0b1`, `1_000`, `yes`, `2026-01-01` are strings. Quoted
  and block scalars are strings.
- **Tags.** Only `!!str`, `!!null`, `!!bool`, `!!int`, `!!float`, `!!seq` and
  `!!map` may appear. Any other tag (including `!!timestamp`, `!!binary`,
  `!!set`, local tags), or a value that does not fit its tag, makes the file
  unparseable. Explicit `!!null` accepts only `~`, `null`, `Null`, `NULL` or no
  content (a quoted `''` does not fit).
- **Keys.** `<<` is an ordinary key; nothing is merged. Mapping keys are
  compared as text: a string is itself; null is `null`; booleans are `true` and
  `false`; integers are their decimal value; integral floats are written as
  integers (`1.0` → `1`); `.nan` is `NaN`, `.inf` is `Infinity`, `-.inf` is
  `-Infinity`. Two keys with the same text in one mapping (`1` and `'1'`,
  `null` and `~`) make the file unparseable.
- **Aliases** are expanded. An alias that refers to its own ancestor makes the
  file unparseable.
- **Unspecified.** Keys that are sequences or mappings, non-integral float
  keys, integer keys beyond ±2^53, and the non-specific tag `!`. No real
  requirement needs them. If the two implementations treat one differently, the
  tandem run reports DIVERGENCE and blocks, which is the safe outcome.
- **Present.** A top-level key is present when it exists in the root mapping,
  whatever its value (including null).
- **Usable string.** A value that is a string with at least one character.
- **Truthy.** A value that exists and is not null, `false`, numeric zero or the
  empty string.
- **Strings of a field.** Every string scalar inside the field's value, at any
  depth, plus every mapping key at any depth, as its text. Non-string scalar
  values (numbers, booleans, null) contribute nothing.
- **Word match.** Keyword `k` word-matches text `t` when `lower(k)` occurs in
  `lower(t)` and the characters immediately before and after the occurrence
  are each either absent (start or end of text) or not an ASCII letter, digit
  or underscore.
- **Substring match.** `lower(k)` occurs anywhere in `lower(t)`.
- **Path.** A JSON Pointer (RFC 6901) into the document: `/Actor`,
  `/Errors/1`. The document root is the empty string `""`. List indexes count
  from 0.

### 8.2 Codes

A file that is unparseable (AORDL-020) yields that single finding and nothing
else. Otherwise every rule below is applied independently, in any order.

| Code | Sev | Path | Rule |
|------|-----|------|------|
| AORDL-001 | ERROR | `/<Field>` | A field in `required_fields` is not present. One finding per missing field. |
| AORDL-002 | ERROR | `/ID` | `ID` is a usable string that does not match `id_pattern` (ECMAScript/RE2-compatible regular expression, unanchored as written). |
| AORDL-003 | ERROR | `/Actor` | `Actor` is a usable string whose lower-case form equals an entry of `generic_actors`. |
| AORDL-004 | WARN | `/Actor` | `Actor` is a usable string whose first character changes when upper-cased. |
| AORDL-005 | ERROR | `/Intent` | `Intent` is a usable string that, lower-cased, trimmed and split on whitespace, has fewer than two words. When this fires, AORDL-006…009 are not evaluated. |
| AORDL-006 | ERROR | `/Intent` | The first Intent word is not in `approved_verbs` and is in `ambiguous_verbs`. |
| AORDL-007 | WARN | `/Intent` | The first Intent word is in neither `approved_verbs` nor `ambiguous_verbs`. |
| AORDL-008 | ERROR | `/Intent` | More than one Intent word (counting repeats) is in `approved_verbs`. |
| AORDL-009 | ERROR | `/Intent` | The lower-cased, trimmed Intent substring-matches an entry of `anti_patterns.ui_keywords`. |
| AORDL-010 | ERROR | `/<Field>` | For each field in `anti_pattern_fields`: some string of the field word-matches an entry of `anti_patterns.ui_keywords`. |
| AORDL-011 | ERROR | `/<Field>` | For each field in `anti_pattern_fields`: some string of the field word-matches an entry of `anti_patterns.technical_keywords`, and no string of the field substring-matches an entry of `business_whitelist`. |
| AORDL-012 | WARN | `/Invariants` | `Invariants` is a list with no items. |
| AORDL-013 | WARN | `/Invariants/<i>` | Item `i` of the `Invariants` list is a string that substring-matches an entry of `implementation_invariant_terms`. |
| AORDL-014 | WARN | `/Errors` | `Errors` is a list with no items. |
| AORDL-015 | ERROR | `/Errors/<i>` | Item `i` of the `Errors` list is not a mapping, or is a mapping in which neither `error` nor `condition` is truthy. |
| AORDL-016 | ERROR | `/Errors/<i>` | Item `i` of the `Errors` list is not a mapping, or is a mapping in which `message` is not truthy. |
| AORDL-017 | ERROR | `/Outcomes` | `Outcomes` is a list with no items. |
| AORDL-018 | WARN | `/Outcomes/<i>` | Item `i` of the `Outcomes` list is a string that substring-matches an entry of `vague_outcome_terms`. |
| AORDL-019 | ERROR | `/CopilotMode` | `CopilotMode` is a usable string not exactly equal (case-sensitive) to an entry of `copilot_modes`. |
| AORDL-020 | ERROR | `""` | The file cannot be read, is not valid YAML, holds more than one YAML document, has duplicate keys, or its root is not a mapping. |
| AORDL-021 | ERROR | `/<Field>` | `ID`, `Actor`, `Intent` or `CopilotMode` is present with a value that is neither null nor a string. Rules 002–009 and 019 are not evaluated for that field. |

Rules on `ID`, `Actor`, `Intent` and `CopilotMode` (002–009, 019) apply only to
usable strings: a present but null or empty value raises nothing beyond what
other rules raise. Rules 012–018 apply only when the field's value is a list;
any other value raises nothing. These two limits are recorded as open
questions, not endorsements (CHANGELOG v3.6.0).

A finding with a code not in this table is a conformance failure.

### 8.3 Pass and mode

- `pass` is `true` when the mode is PERMISSIVE, or when the file has no
  ERROR finding. WARN findings never fail a file.
- STRICT and GUIDED therefore produce the same `pass` today. §5's text
  ("STRICT: any violation = FAIL") is read as "any ERROR finding". Whether
  STRICT should also fail on WARN is an open question (CHANGELOG v3.6.0).
- The requirement's own `CopilotMode` value does not affect `pass`.

### 8.4 Canonical report

One report per file:

```json
{ "file": "<path as given or as expanded from a directory>",
  "mode": "STRICT|GUIDED|PERMISSIVE",
  "pass": true,
  "findings": [ { "code": "AORDL-###", "path": "<json-pointer>", "severity": "ERROR|WARN", "message": "<optional>" } ] }
```

- `findings` holds each distinct `(code, path, severity)` once, sorted by
  `path`, then `code`, then `severity`, comparing bytes.
- `message` is optional, free text, and never compared.
- Two reports agree when `file`, `mode`, `pass` and the `(code, path,
  severity)` sequence are equal.

### 8.5 Command line (both implementations)

```
validate-aordl <file-or-directory> [...] [--mode STRICT|GUIDED|PERMISSIVE] [--json] [--rules <manifest.yaml>]
```

- Default mode STRICT. `--rules` defaults to the shipped manifest.
- A directory expands to the files directly inside it whose names match
  `^REQ-.*\.ya?ml$`, sorted by name (byte order). Files given explicitly are
  validated whatever their name. Order of reports = order of arguments, each
  directory's files in sorted order.
- `--json` prints one JSON array of canonical reports to stdout. Without it,
  output is human text (not specified).
- Exit 0 when every file passes; 1 when any fails; 2 on a usage error (no
  path, unknown mode or flag, a path that does not exist, or no files found).
  A file that cannot be read or parsed is AORDL-020 for that file, never exit 2.
- Node: `validate-aordl.js --json-full` prints the older, richer report.

### 8.6 Legacy rule names

`validate-aordl.js` reports also carry the rule names used before v3.6.0:
001 `REQUIRED_FIELDS`, 002 `ID_FORMAT`, 003 `GENERIC_ACTOR`, 004
`ACTOR_CAPITALIZATION`, 005 `INTENT_FORMAT`, 006 `AMBIGUOUS_VERB`, 007
`UNAPPROVED_VERB`, 008 `COMPOUND_INTENT`, 009 `UI_LANGUAGE_IN_INTENT`, 010
`UI_LANGUAGE`, 011 `TECHNICAL_JARGON`, 012 `EMPTY_INVARIANTS`, 013
`IMPLEMENTATION_INVARIANT`, 014 `NO_ERRORS`, 015 `ERROR_MISSING_CONDITION`,
016 `ERROR_MISSING_MESSAGE`, 017 `EMPTY_OUTCOMES`, 018 `VAGUE_OUTCOME`, 019
`INVALID_COPILOT_MODE`, 020 `UNPARSEABLE`, 021 `FIELD_TYPE`.

## 9. Tandem validation (ROME-AX-43)

The `aordl` fact is recorded only from
`lib/aordl-parser/validate-aordl-tandem.cjs`, which runs both implementations
over the same input with the same mode and manifest and compares their
canonical reports:

| Both reports | Result | `aordl` fact |
|--------------|--------|--------------|
| agree, every file passes | PASS | pass |
| agree, some file fails | FAIL | fail; findings go back to Talib |
| disagree | DIVERGENCE | INCONCLUSIVE; a P1 blocker lists the differing findings; audit `AORDL_VALIDATOR_DIVERGENCE` |
| Go binary absent and cannot be built, or either validator crashes | UNAVAILABLE | INCONCLUSIVE with the reason; audit `AORDL_VALIDATOR_UNAVAILABLE` |

INCONCLUSIVE is not passing (AX-42). There is no single-validator path to the
fact: `guard-cli verify --phase P1` runs the tandem runner and
`verification.js#recordVerification` refuses an `aordl` record whose source is
not `tandem`. Running one validator alone (for example during authoring) is
allowed and records nothing.

A divergence is resolved by framework maintenance, never in the project: add a
corpus case that pins the intended behaviour, fix the implementation that
fails it, and amend this standard if the text was ambiguous. Then the project
re-runs `guard-cli verify --phase P1`.

---

## Revision History

| Version | Date | Summary |
|---------|------|---------|
| 1.0 | 2026-06-18 | Initial standard — extracted from REQ-TEMPLATE + validate-aordl skills (PROP-034 Track A); paired with restored rules manifest and validator regression (PLAN-035 Stage 1.x). |
| 1.1 | 2026-09-08 | §2 ID format admits an optional subject prefix (`REQ-NOTIF11` alongside `REQ-001`); pattern moved to `id_pattern` in the rules manifest, out of validator code. §6 Usage rewritten against a real CLI — the validator shipped as a library with no entry point and an uninstalled `js-yaml`, so the P1 AORDL gate had never been mechanically enforceable on any project. Raised on frob-admin increment 56 (CHG-067), where the prefixed-ID mismatch had been carried as a standing per-increment waiver since intake. |
| 1.2 | 2026-12-05 | ROME-PROP-063: §8 finding codes AORDL-001…021, exact rule definitions, canonical report, CLI contract; §9 tandem validation (AX-43). Whitelist and term lists moved from validator code to the manifest. §7 makes the conformance corpus the unit of change. AORDL-020 widened to non-mapping roots and multi-document files; AORDL-021 (field type) added; anti-pattern scan defined over the strings of a field rather than its JSON text. §8.1 YAML typing, tags, key comparison and aliases made exact after the first tandem probes found four divergences (binary-looking integers, `!!timestamp`, `!!null ''`, text-equal keys) and a Node crash on recursive aliases; residual corner cases listed as unspecified. |
