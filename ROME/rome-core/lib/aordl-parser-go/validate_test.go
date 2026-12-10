package main

import "testing"

func TestCoreSchemaResolution(t *testing.T) {
	cases := []struct {
		src  string
		kind Kind
		zero bool
	}{
		{"a: 42", KInt, false},
		{"a: 0", KInt, true},
		{"a: -00", KInt, true},
		{"a: 0x0", KInt, true},
		{"a: 0o17", KInt, false},
		{"a: 0b101", KStr, false}, // not core schema
		{"a: 1_000", KStr, false}, // not core schema
		{"a: 0.0", KFloat, true},
		{"a: .nan", KFloat, false},
		{"a: -.inf", KFloat, false},
		{"a: yes", KStr, false}, // YAML 1.1 bool, a string in 1.2
		{"a: True", KBool, false},
		{"a: FALSE", KBool, true},
		{"a: ~", KNull, false},
		{"a:", KNull, false},
		{"a: 2026-01-01", KStr, false}, // timestamps are not in the core schema
		{"a: !!str 42", KStr, false},
		{"a: '42'", KStr, false},
		{"a: !!int '7'", KInt, false},
	}
	for _, c := range cases {
		doc, err := ParseDocument([]byte(c.src))
		if err != nil {
			t.Fatalf("%q: %v", c.src, err)
		}
		v, _ := doc.Get("a")
		if v.Kind != c.kind || v.Zero != c.zero {
			t.Errorf("%q: got kind %d zero %v, want kind %d zero %v", c.src, v.Kind, v.Zero, c.kind, c.zero)
		}
	}
}

func TestParseErrors(t *testing.T) {
	for _, src := range []string{
		"",
		"# comment only\n",
		"---\n",
		"a: 1\n---\nb: 2\n",
		"a: 1\na: 2\n",
		"1: x\n01: y\n",
		"a: &x [*x]\n",
		"a: !!int abc\n",
		"a: !custom x\n",
		"a: !!timestamp 2026-01-01\n",
		"a: !!null ''\n",
		"- a\n",
		"text\n",
	} {
		if _, err := ParseDocument([]byte(src)); err == nil {
			t.Errorf("%q: expected a parse error", src)
		}
	}
}

func TestWordMatch(t *testing.T) {
	cases := []struct {
		k, t string
		want bool
	}{
		{"page", "the page", true},
		{"page", "paged", false},
		{"page", "page_count", false},
		{"page", "(page)", true},
		{"tab", "establishment", false},
		{"tab", "tabs tab", true}, // a later occurrence may match
		{"page", "PAGE", true},
		{"page", "épage", true}, // é is not an ASCII letter
	}
	for _, c := range cases {
		if got := wordMatch(c.k, c.t); got != c.want {
			t.Errorf("wordMatch(%q, %q) = %v, want %v", c.k, c.t, got, c.want)
		}
	}
}

func TestUpperChanges(t *testing.T) {
	for r, want := range map[rune]bool{'a': true, 'A': false, '2': false, 'ß': true, 'é': true, '_': false, 'ǅ': true} {
		if got := upperChanges(r); got != want {
			t.Errorf("upperChanges(%q) = %v, want %v", r, got, want)
		}
	}
}

func TestCanonicalise(t *testing.T) {
	in := []Finding{
		{Code: "AORDL-011", Path: "/Postconditions", Severity: sevError},
		{Code: "AORDL-004", Path: "/Actor", Severity: sevWarn},
		{Code: "AORDL-003", Path: "/Actor", Severity: sevError},
		{Code: "AORDL-003", Path: "/Actor", Severity: sevError},
		{Code: "AORDL-020", Path: "", Severity: sevError},
	}
	got := canonicalise(in)
	want := []string{"|AORDL-020", "/Actor|AORDL-003", "/Actor|AORDL-004", "/Postconditions|AORDL-011"}
	if len(got) != len(want) {
		t.Fatalf("got %d findings, want %d", len(got), len(want))
	}
	for i, f := range got {
		if f.Path+"|"+f.Code != want[i] {
			t.Errorf("position %d: got %s|%s, want %s", i, f.Path, f.Code, want[i])
		}
	}
}
