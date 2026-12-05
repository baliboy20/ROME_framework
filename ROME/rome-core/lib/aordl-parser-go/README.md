# aordl-parser-go

The Go implementation of the AORDL validator. It implements the contract in
`ROME/rome-core/docs/standards/aordl-standard.md` §8 (finding codes
AORDL-001…021, canonical JSON report, command line). The Node validator in
`lib/aordl-parser/` is the other implementation; the two run in tandem (§9).

## Build

```
go build -mod=vendor -o bin/<GOOS>-<GOARCH>/validate-aordl .
```

`gopkg.in/yaml.v3` is vendored, so the build works offline. Binaries under
`bin/` are not committed. `lib/aordl-parser/go-binary.cjs` builds the binary
when it is absent; it does not rebuild an existing one.

## Run

```
validate-aordl <file-or-directory> [...] [--mode STRICT|GUIDED|PERMISSIVE] [--json] [--rules <manifest.yaml>]
```

Without `--rules` the manifest is
`<directory of the executable>/../../../registry/validate-aordl.yaml`.
Exit 0 when every file passes, 1 when any fails, 2 on a usage error or when
the manifest cannot be loaded.

Acceptance test, from `lib/aordl-parser/`: `node run-conformance.cjs --impl go`.
Unit tests: `go test ./...`.

## Clean-room input list

This implementation was written from these files only. No other
implementation of AORDL validation was read.

- `ROME/rome-core/docs/standards/aordl-standard.md`
- `ROME/rome-core/lib/registry/validate-aordl.yaml`
- `ROME/rome-core/lib/aordl-parser/conformance/*/REQ.yaml` and `expected.json`
- `ROME/rome-core/lib/aordl-parser/run-conformance.cjs`
- `ROME/rome-core/lib/aordl-parser/go-binary.cjs`

## Ambiguities and how they were resolved

YAML parsing (§8.1 "Document"):

1. **Timestamps.** §8.1 lists timestamps as non-string scalars, but the YAML
   1.2 core schema has no timestamp type. A plain `2026-01-01` is a string.
   Only an explicit `!!timestamp` tag gives a non-string timestamp.
2. **Scalar resolution.** Plain scalars are resolved by the core schema
   regular expressions, not by yaml.v3's resolver. So `0b101`, `1_000` and
   `yes` are strings; `0o17` and `0x1F` are integers.
3. **Explicit tags.** `!!str`, `!!int`, `!!float`, `!!bool`, `!!null`,
   `!!seq`, `!!map` and `!!timestamp` are accepted. Any other tag, or a value
   that does not fit its core tag (`!!int abc`), is AORDL-020.
4. **Non-specific tag `!`.** YAML makes `! 42` a string. yaml.v3 does not
   report this tag, so this program resolves `! 42` as an integer. This is a
   known deviation from YAML 1.2.
5. **Merge key `<<`.** It is not part of YAML 1.2. It is kept as an ordinary
   string key; nothing is merged.
6. **Duplicate keys** are compared by resolved type and value: `1` and `01`
   are duplicates; `1` and `"1"` are not.
7. **Aliases** are expanded. An alias that refers to its own ancestor is
   AORDL-020.
8. **Zero documents.** An empty or comment-only file is AORDL-020. A lone
   `---` is one document with a null root, which is also AORDL-020.

Rules (§8.1, §8.2):

9. **lower()** is Go `strings.ToLower`, a per-code-point mapping.
10. **"Changes when upper-cased" (AORDL-004)** uses the Unicode full
    upper-case mapping: Go's simple mapping plus the unconditional
    SpecialCasing entries that have no simple mapping. So `ß` warns.
11. **Whitespace** for trimming and splitting Intent is the Unicode
    White_Space property (Go `unicode.IsSpace`).
12. **AORDL-003** compares the lower-cased Actor with each `generic_actors`
    entry as written. The shipped entries are all lower case.
13. **AORDL-009** is skipped when AORDL-005 fires, as §8.2 says for
    006…009. AORDL-010 and 011 still scan Intent.
14. **Truthy.** NaN and infinities are not numeric zero, so they are truthy.
15. **Word match** tries every occurrence of the keyword, overlapping ones
    included; one occurrence with clean boundaries is enough.
16. **JSON Pointer** escapes `~` and `/` in field names per RFC 6901.

Command line and manifest (§8.5):

17. `--mode` is case-sensitive: `strict` is an unknown mode (exit 2).
18. Flags take their value as the next argument (`--mode GUIDED`). Any other
    argument that starts with `-`, except `-` alone, is an unknown flag. A
    repeated `--mode` or `--rules` keeps the last value.
19. Every path is checked before any file is validated. A missing path exits
    2 with nothing on stdout.
20. "No files found" means the whole argument list expanded to no files. A
    directory with no `REQ-*.yaml` files is not an error when other
    arguments supply files.
21. Directory expansion follows symlinks and skips entries that are
    directories. Expanded paths are built with `filepath.Join`, which cleans
    them (`./dir/` gives `dir/REQ-1.yaml`).
22. The manifest is invalid (exit 2) when a list is missing or holds a
    non-string, or `id_pattern` does not compile as a Go (RE2) regular
    expression. ECMAScript-only syntax such as look-ahead or back-references
    therefore fails here. `\d` means ASCII digits in both languages.
23. The default manifest path is computed from the executable path after
    symlinks are resolved.

No conformance case was found to contradict the standard.

## Maintenance after the clean-room session (v3.6.0, framework maintenance)

The clean-room session ended at 71/71. Tandem probes with hand-written YAML
edge cases then found divergences. Each was resolved per aordl-standard §9:
a corpus case pins the behaviour, the standard (§8.1) was made exact, and the
wrong implementation was fixed. Changes to this implementation:

| Divergence | Resolution | Corpus case |
|------------|------------|-------------|
| `!!timestamp` accepted as a non-string value | Not a core tag: unparseable (ambiguities 1 and 3 above superseded) | `yaml-pos-timestamp-tag` |
| `!!null ''` accepted as null | Explicit `!!null` does not accept a quoted empty string | `yaml-pos-null-tag-quoted-empty` |
| Keys compared by type and value (`1` ≠ `'1'`, `1.0` ≠ `1`) | Keys compared as text (`keyText`; ambiguity 6 superseded) | `yaml-pos-text-equal-keys`, `yaml-pos-int-float-equal-keys`, `yaml-pos-bool-string-equal-keys` |
| Non-specific tag `! 42` read as a number (yaml.v3 drops `!`) | Declared unspecified in §8.1; a divergence blocks, which is safe | none |

The Node implementation was fixed for `0b…` (read as an integer; now a
string), YAML 1.1 extras (timestamps, merge keys) and recursive aliases (a
crash). These edits were made by framework maintenance with both
implementations in view; the clean-room claim covers the session that wrote
the code, not these later fixes.
