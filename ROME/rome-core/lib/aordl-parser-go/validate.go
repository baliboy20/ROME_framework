package main

// Validation rules AORDL-001…021 (aordl-standard §8.2).

import (
	"fmt"
	"os"
	"sort"
	"strconv"
	"strings"
	"unicode"
	"unicode/utf8"
)

const (
	sevError = "ERROR"
	sevWarn  = "WARN"
)

// Finding is one entry of a canonical report.
type Finding struct {
	Code     string `json:"code"`
	Path     string `json:"path"`
	Severity string `json:"severity"`
	Message  string `json:"message,omitempty"`
}

// Report is the canonical report of §8.4.
type Report struct {
	File     string    `json:"file"`
	Mode     string    `json:"mode"`
	Pass     bool      `json:"pass"`
	Findings []Finding `json:"findings"`
}

// ValidateFile reads, parses and validates one file.
func ValidateFile(file, mode string, r *Rules) Report {
	var fs []Finding
	data, err := os.ReadFile(file)
	if err != nil {
		fs = []Finding{{"AORDL-020", "", sevError, fmt.Sprintf("cannot read file: %v", err)}}
	} else if doc, err := ParseDocument(data); err != nil {
		fs = []Finding{{"AORDL-020", "", sevError, err.Error()}}
	} else {
		fs = Validate(doc, r)
	}
	fs = canonicalise(fs)
	pass := true
	if mode != "PERMISSIVE" {
		for _, f := range fs {
			if f.Severity == sevError {
				pass = false
			}
		}
	}
	return Report{File: file, Mode: mode, Pass: pass, Findings: fs}
}

// canonicalise keeps each (code, path, severity) once and sorts by path,
// code, severity comparing bytes (§8.4).
func canonicalise(in []Finding) []Finding {
	out := []Finding{}
	seen := map[[3]string]bool{}
	for _, f := range in {
		k := [3]string{f.Code, f.Path, f.Severity}
		if !seen[k] {
			seen[k] = true
			out = append(out, f)
		}
	}
	sort.SliceStable(out, func(i, j int) bool {
		a, b := out[i], out[j]
		if a.Path != b.Path {
			return a.Path < b.Path
		}
		if a.Code != b.Code {
			return a.Code < b.Code
		}
		return a.Severity < b.Severity
	})
	return out
}

// pointer builds an RFC 6901 JSON Pointer from reference tokens.
func pointer(tokens ...string) string {
	var b strings.Builder
	for _, t := range tokens {
		b.WriteByte('/')
		t = strings.ReplaceAll(t, "~", "~0")
		t = strings.ReplaceAll(t, "/", "~1")
		b.WriteString(t)
	}
	return b.String()
}

// Validate applies every rule to a parsed document whose root is a mapping.
func Validate(doc *Value, r *Rules) []Finding {
	var fs []Finding
	add := func(code, path, sev, msg string) {
		fs = append(fs, Finding{code, path, sev, msg})
	}

	// AORDL-001
	for _, f := range r.RequiredFields {
		if _, ok := doc.Get(f); !ok {
			add("AORDL-001", pointer(f), sevError, "required field "+f+" is missing")
		}
	}

	// AORDL-021, and the usable-string gate for 002–009 and 019.
	usable := func(field string) (string, bool) {
		v, ok := doc.Get(field)
		if !ok || v.Kind == KNull {
			return "", false
		}
		if v.Kind != KStr {
			add("AORDL-021", pointer(field), sevError, field+" must be a string or null")
			return "", false
		}
		return v.Str, v.Str != ""
	}

	// AORDL-002
	if id, ok := usable("ID"); ok && !r.IDPattern.MatchString(id) {
		add("AORDL-002", "/ID", sevError, fmt.Sprintf("ID %q does not match id_pattern", id))
	}

	// AORDL-003, AORDL-004
	if actor, ok := usable("Actor"); ok {
		la := strings.ToLower(actor)
		for _, g := range r.GenericActors {
			if la == g {
				add("AORDL-003", "/Actor", sevError, fmt.Sprintf("Actor %q is a generic actor", actor))
				break
			}
		}
		first, _ := utf8.DecodeRuneInString(actor)
		if upperChanges(first) {
			add("AORDL-004", "/Actor", sevWarn, "Actor should start with an upper-case letter")
		}
	}

	// AORDL-005 … 009
	if intent, ok := usable("Intent"); ok {
		lt := strings.TrimSpace(strings.ToLower(intent))
		words := strings.FieldsFunc(lt, unicode.IsSpace)
		if len(words) < 2 {
			add("AORDL-005", "/Intent", sevError, "Intent must be <verb> <business-object>")
		} else {
			approved := contains(r.ApprovedVerbs, words[0])
			if !approved && contains(r.AmbiguousVerbs, words[0]) {
				add("AORDL-006", "/Intent", sevError, fmt.Sprintf("ambiguous verb %q", words[0]))
			}
			if !approved && !contains(r.AmbiguousVerbs, words[0]) {
				add("AORDL-007", "/Intent", sevWarn, fmt.Sprintf("verb %q is not approved", words[0]))
			}
			n := 0
			for _, w := range words {
				if contains(r.ApprovedVerbs, w) {
					n++
				}
			}
			if n > 1 {
				add("AORDL-008", "/Intent", sevError, "compound intent: more than one approved verb")
			}
			for _, k := range r.UIKeywords {
				if substringMatch(k, lt) {
					add("AORDL-009", "/Intent", sevError, fmt.Sprintf("UI language %q in Intent", k))
					break
				}
			}
		}
	}

	// AORDL-010, AORDL-011
	for _, field := range r.AntiPatternFields {
		v, ok := doc.Get(field)
		if !ok {
			continue
		}
		strs := stringsOf(v, nil)
		if k, hit := anyWordMatch(r.UIKeywords, strs); hit {
			add("AORDL-010", pointer(field), sevError, fmt.Sprintf("UI language %q", k))
		}
		if k, hit := anyWordMatch(r.TechnicalKeywords, strs); hit {
			whitelisted := false
			for _, s := range strs {
				for _, w := range r.BusinessWhitelist {
					if substringMatch(w, s) {
						whitelisted = true
					}
				}
			}
			if !whitelisted {
				add("AORDL-011", pointer(field), sevError, fmt.Sprintf("technical jargon %q", k))
			}
		}
	}

	// AORDL-012, AORDL-013
	if v, ok := doc.Get("Invariants"); ok && v.Kind == KSeq {
		if len(v.Items) == 0 {
			add("AORDL-012", "/Invariants", sevWarn, "Invariants is empty")
		}
		for i, it := range v.Items {
			if it.IsString() && anySubstring(r.ImplInvariantTerms, it.Str) {
				add("AORDL-013", pointer("Invariants", strconv.Itoa(i)), sevWarn, "invariant may be implementation-specific")
			}
		}
	}

	// AORDL-014, AORDL-015, AORDL-016
	if v, ok := doc.Get("Errors"); ok && v.Kind == KSeq {
		if len(v.Items) == 0 {
			add("AORDL-014", "/Errors", sevWarn, "Errors is empty")
		}
		for i, it := range v.Items {
			p := pointer("Errors", strconv.Itoa(i))
			if it.Kind != KMap {
				add("AORDL-015", p, sevError, "error item is not a mapping")
				add("AORDL-016", p, sevError, "error item is not a mapping")
				continue
			}
			e, eok := it.Get("error")
			c, cok := it.Get("condition")
			if !Truthy(e, eok) && !Truthy(c, cok) {
				add("AORDL-015", p, sevError, "error item has no error or condition")
			}
			if m, mok := it.Get("message"); !Truthy(m, mok) {
				add("AORDL-016", p, sevError, "error item has no message")
			}
		}
	}

	// AORDL-017, AORDL-018
	if v, ok := doc.Get("Outcomes"); ok && v.Kind == KSeq {
		if len(v.Items) == 0 {
			add("AORDL-017", "/Outcomes", sevError, "Outcomes is empty")
		}
		for i, it := range v.Items {
			if it.IsString() && anySubstring(r.VagueOutcomeTerms, it.Str) {
				add("AORDL-018", pointer("Outcomes", strconv.Itoa(i)), sevWarn, "outcome may be vague")
			}
		}
	}

	// AORDL-019
	if mode, ok := usable("CopilotMode"); ok && !contains(r.CopilotModes, mode) {
		add("AORDL-019", "/CopilotMode", sevError, fmt.Sprintf("CopilotMode %q is not one of %v", mode, r.CopilotModes))
	}
	return fs
}

func contains(list []string, s string) bool {
	for _, x := range list {
		if x == s {
			return true
		}
	}
	return false
}

// stringsOf collects the strings of a field (§8.1): every string scalar and
// every string mapping key, at any depth.
func stringsOf(v *Value, acc []string) []string {
	switch v.Kind {
	case KStr:
		acc = append(acc, v.Str)
	case KSeq:
		for _, it := range v.Items {
			acc = stringsOf(it, acc)
		}
	case KMap:
		for i := range v.Keys {
			acc = stringsOf(v.Keys[i], acc)
			acc = stringsOf(v.Vals[i], acc)
		}
	}
	return acc
}

// substringMatch: lower(k) occurs anywhere in lower(t).
func substringMatch(k, t string) bool {
	return strings.Contains(strings.ToLower(t), strings.ToLower(k))
}

func anySubstring(keys []string, t string) bool {
	for _, k := range keys {
		if substringMatch(k, t) {
			return true
		}
	}
	return false
}

// wordMatch: lower(k) occurs in lower(t) with no ASCII letter, digit or
// underscore immediately before or after the occurrence. Every occurrence is
// tried, overlapping ones included.
func wordMatch(k, t string) bool {
	lk, lt := strings.ToLower(k), strings.ToLower(t)
	for start := 0; start <= len(lt); {
		i := strings.Index(lt[start:], lk)
		if i < 0 {
			return false
		}
		i += start
		end := i + len(lk)
		if (i == 0 || !isASCIIWord(lt[i-1])) && (end == len(lt) || !isASCIIWord(lt[end])) {
			return true
		}
		// Advance one code point so overlapping occurrences are found.
		_, size := utf8.DecodeRuneInString(lt[i:])
		if size == 0 {
			size = 1
		}
		start = i + size
	}
	return false
}

// isASCIIWord: a byte below 0x80 that is a letter, digit or underscore. A byte
// of a multi-byte UTF-8 sequence is never an ASCII character.
func isASCIIWord(b byte) bool {
	return b == '_' || (b >= '0' && b <= '9') || (b >= 'a' && b <= 'z') || (b >= 'A' && b <= 'Z')
}

func anyWordMatch(keys, texts []string) (string, bool) {
	for _, t := range texts {
		for _, k := range keys {
			if wordMatch(k, t) {
				return k, true
			}
		}
	}
	return "", false
}

// upperChanges reports whether code point r changes when upper-cased, using
// the Unicode full (default, locale-independent) upper-case mapping: the
// simple mapping from package unicode, plus the unconditional SpecialCasing
// entries whose code points have no simple upper-case mapping.
func upperChanges(r rune) bool {
	if r == utf8.RuneError {
		return false
	}
	if unicode.ToUpper(r) != r {
		return true
	}
	return specialUpper[r]
}

// Code points in Unicode SpecialCasing.txt with an unconditional multi-code-
// point upper-case mapping and no simple upper-case mapping.
var specialUpper = map[rune]bool{
	0x00DF: true, // ß -> SS
	0x0149: true, // ŉ -> ʼN
	0x01F0: true, // ǰ -> J̌
	0x0390: true, // ΐ
	0x03B0: true, // ΰ
	0x0587: true, // և -> ԵՒ
	0x1E96: true, 0x1E97: true, 0x1E98: true, 0x1E99: true, 0x1E9A: true,
	0x1F50: true, 0x1F52: true, 0x1F54: true, 0x1F56: true,
	0x1FB2: true, 0x1FB4: true, 0x1FB6: true, 0x1FB7: true,
	0x1FC2: true, 0x1FC4: true, 0x1FC6: true, 0x1FC7: true,
	0x1FD2: true, 0x1FD3: true, 0x1FD6: true, 0x1FD7: true,
	0x1FE2: true, 0x1FE3: true, 0x1FE4: true, 0x1FE6: true, 0x1FE7: true,
	0x1FF2: true, 0x1FF4: true, 0x1FF6: true, 0x1FF7: true,
	0xFB00: true, 0xFB01: true, 0xFB02: true, 0xFB03: true, 0xFB04: true, 0xFB05: true, 0xFB06: true,
	0xFB13: true, 0xFB14: true, 0xFB15: true, 0xFB16: true, 0xFB17: true,
}
