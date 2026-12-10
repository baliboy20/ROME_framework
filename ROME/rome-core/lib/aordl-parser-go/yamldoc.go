package main

// YAML loading for AORDL files (aordl-standard §8.1 "Document").
//
// gopkg.in/yaml.v3 is used only as a parser: the file is decoded into
// yaml.Node trees and every scalar is then resolved here against the
// YAML 1.2 core schema, because yaml.v3's own resolver accepts some
// YAML 1.1 / Go-specific forms (0b101, 1_000, merge keys) that the core
// schema treats as plain strings.

import (
	"bytes"
	"errors"
	"fmt"
	"io"
	"math"
	"regexp"
	"strconv"
	"strings"

	"gopkg.in/yaml.v3"
)

// Kind is the resolved type of a YAML value.
type Kind int

const (
	KNull Kind = iota
	KBool
	KInt
	KFloat
	KStr
	KTimestamp
	KSeq
	KMap
)

// Value is a resolved YAML value.
type Value struct {
	Kind  Kind
	Str   string // KStr: the string; other scalars: the source text
	Zero  bool   // KInt/KFloat: numerically zero; KBool: false
	Items []*Value
	Keys  []*Value // KMap: keys, in document order
	Vals  []*Value // KMap: values, parallel to Keys
}

// IsString reports whether v is a string scalar.
func (v *Value) IsString() bool { return v != nil && v.Kind == KStr }

// Get returns the value of the string key name in mapping v.
func (v *Value) Get(name string) (*Value, bool) {
	if v == nil || v.Kind != KMap {
		return nil, false
	}
	for i, k := range v.Keys {
		if k.Kind == KStr && k.Str == name {
			return v.Vals[i], true
		}
	}
	return nil, false
}

// Truthy implements §8.1 "Truthy": exists and is not null, false,
// numeric zero or the empty string.
func Truthy(v *Value, exists bool) bool {
	if !exists || v == nil {
		return false
	}
	switch v.Kind {
	case KNull:
		return false
	case KBool, KInt, KFloat:
		return !v.Zero
	case KStr:
		return v.Str != ""
	}
	return true
}

// ParseDocument parses data as exactly one YAML document whose root is a
// mapping. Any failure is returned as an error (AORDL-020).
func ParseDocument(data []byte) (*Value, error) {
	dec := yaml.NewDecoder(bytes.NewReader(data))
	var doc yaml.Node
	if err := dec.Decode(&doc); err != nil {
		if errors.Is(err, io.EOF) {
			return nil, errors.New("file holds no YAML document")
		}
		return nil, fmt.Errorf("invalid YAML: %v", err)
	}
	var second yaml.Node
	if err := dec.Decode(&second); err == nil {
		return nil, errors.New("file holds more than one YAML document")
	} else if !errors.Is(err, io.EOF) {
		return nil, fmt.Errorf("invalid YAML: %v", err)
	}
	root := &doc
	if root.Kind == yaml.DocumentNode {
		if len(root.Content) != 1 {
			return nil, errors.New("file holds no YAML document")
		}
		root = root.Content[0]
	}
	c := &converter{active: map[*yaml.Node]bool{}}
	v, err := c.convert(root)
	if err != nil {
		return nil, err
	}
	if v.Kind != KMap {
		return nil, errors.New("document root is not a mapping")
	}
	return v, nil
}

type converter struct {
	active map[*yaml.Node]bool // nodes on the current path, for alias cycles
}

func (c *converter) convert(n *yaml.Node) (*Value, error) {
	if n.Kind == yaml.AliasNode {
		if n.Alias == nil {
			return nil, errors.New("unresolved alias")
		}
		return c.convert(n.Alias)
	}
	if c.active[n] {
		return nil, fmt.Errorf("line %d: recursive alias", n.Line)
	}
	c.active[n] = true
	defer delete(c.active, n)

	explicit := n.Style&yaml.TaggedStyle != 0
	switch n.Kind {
	case yaml.ScalarNode:
		return resolveScalar(n, explicit)
	case yaml.SequenceNode:
		if explicit && n.Tag != "!!seq" && n.Tag != "!" {
			return nil, fmt.Errorf("line %d: unsupported tag %s on a sequence", n.Line, n.Tag)
		}
		v := &Value{Kind: KSeq, Items: []*Value{}}
		for _, ch := range n.Content {
			cv, err := c.convert(ch)
			if err != nil {
				return nil, err
			}
			v.Items = append(v.Items, cv)
		}
		return v, nil
	case yaml.MappingNode:
		if explicit && n.Tag != "!!map" && n.Tag != "!" {
			return nil, fmt.Errorf("line %d: unsupported tag %s on a mapping", n.Line, n.Tag)
		}
		v := &Value{Kind: KMap}
		seen := map[string]bool{}
		for i := 0; i+1 < len(n.Content); i += 2 {
			k, err := c.convert(n.Content[i])
			if err != nil {
				return nil, err
			}
			val, err := c.convert(n.Content[i+1])
			if err != nil {
				return nil, err
			}
			id := keyText(k)
			if seen[id] {
				return nil, fmt.Errorf("line %d: duplicate mapping key", n.Content[i].Line)
			}
			seen[id] = true
			v.Keys = append(v.Keys, k)
			v.Vals = append(v.Vals, val)
		}
		return v, nil
	}
	return nil, fmt.Errorf("line %d: unexpected YAML node", n.Line)
}

// Core schema (YAML 1.2.2 §10.3.2) plain-scalar resolution.
var (
	reNull   = regexp.MustCompile(`^(?:null|Null|NULL|~|)$`)
	reTrue   = regexp.MustCompile(`^(?:true|True|TRUE)$`)
	reFalse  = regexp.MustCompile(`^(?:false|False|FALSE)$`)
	reInt10  = regexp.MustCompile(`^[-+]?[0-9]+$`)
	reInt8   = regexp.MustCompile(`^0o[0-7]+$`)
	reInt16  = regexp.MustCompile(`^0x[0-9a-fA-F]+$`)
	reFloat  = regexp.MustCompile(`^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)(?:[eE][-+]?[0-9]+)?$`)
	reInf    = regexp.MustCompile(`^[-+]?(?:\.inf|\.Inf|\.INF)$`)
	reNaN    = regexp.MustCompile(`^(?:\.nan|\.NaN|\.NAN)$`)
	zeroInts = regexp.MustCompile(`^(?:[-+]?0+|0o0+|0x0+)$`)
)

func resolveScalar(n *yaml.Node, explicit bool) (*Value, error) {
	s := n.Value
	tag := ""
	if explicit {
		tag = n.Tag
	} else if n.Style&(yaml.DoubleQuotedStyle|yaml.SingleQuotedStyle|yaml.LiteralStyle|yaml.FoldedStyle) != 0 {
		tag = "!!str"
	}
	bad := func() (*Value, error) {
		return nil, fmt.Errorf("line %d: value %q is not valid for tag %s", n.Line, s, tag)
	}
	switch tag {
	case "":
		switch {
		case reNull.MatchString(s):
			return &Value{Kind: KNull, Str: s}, nil
		case reTrue.MatchString(s):
			return &Value{Kind: KBool, Str: s}, nil
		case reFalse.MatchString(s):
			return &Value{Kind: KBool, Str: s, Zero: true}, nil
		case reInt10.MatchString(s), reInt8.MatchString(s), reInt16.MatchString(s):
			return &Value{Kind: KInt, Str: s, Zero: zeroInts.MatchString(s)}, nil
		case reFloat.MatchString(s), reInf.MatchString(s), reNaN.MatchString(s):
			return &Value{Kind: KFloat, Str: s, Zero: floatZero(s)}, nil
		}
		return &Value{Kind: KStr, Str: s}, nil
	case "!!str", "!":
		return &Value{Kind: KStr, Str: s}, nil
	case "!!null":
		// aordl-standard §8.1: explicit !!null takes ~, null, Null, NULL or no
		// content; a quoted empty string is not "no content" (pinned by
		// corpus case 020-pos-null-tag-on-quoted-empty, v3.6.0 maintenance).
		if !reNull.MatchString(s) || (s == "" && n.Style&(yaml.DoubleQuotedStyle|yaml.SingleQuotedStyle) != 0) {
			return bad()
		}
		return &Value{Kind: KNull, Str: s}, nil
	case "!!bool":
		if reTrue.MatchString(s) {
			return &Value{Kind: KBool, Str: s}, nil
		}
		if reFalse.MatchString(s) {
			return &Value{Kind: KBool, Str: s, Zero: true}, nil
		}
		return bad()
	case "!!int":
		if reInt10.MatchString(s) || reInt8.MatchString(s) || reInt16.MatchString(s) {
			return &Value{Kind: KInt, Str: s, Zero: zeroInts.MatchString(s)}, nil
		}
		return bad()
	case "!!float":
		if reInt10.MatchString(s) {
			return &Value{Kind: KFloat, Str: s, Zero: zeroInts.MatchString(s)}, nil
		}
		if reFloat.MatchString(s) || reInf.MatchString(s) || reNaN.MatchString(s) {
			return &Value{Kind: KFloat, Str: s, Zero: floatZero(s)}, nil
		}
		return bad()
	}
	// aordl-standard §8.1: only the YAML 1.2 core tags are accepted; !!timestamp
	// and every other tag make the file unparseable (corpus case
	// 020-pos-timestamp-tag, v3.6.0 maintenance).
	return nil, fmt.Errorf("line %d: unsupported tag %s", n.Line, tag)
}

// floatZero reports whether a core-schema float is numerically zero.
// NaN and infinities are not zero.
func floatZero(s string) bool {
	if reInf.MatchString(s) || reNaN.MatchString(s) {
		return false
	}
	f, err := strconv.ParseFloat(s, 64)
	if err != nil {
		// Out of range: ParseFloat returns ±Inf with an error, so not zero.
		return false
	}
	return f == 0
}

// keyText is a mapping key's text for duplicate detection (aordl-standard §8.1,
// amended in v3.6.0 maintenance after a tandem divergence): keys are compared
// as text, so 1, '1' and 1.0 are the same key, as are null and 'null'.
// Sequence/mapping keys, non-integral float keys and integers beyond ±2^53 are
// unspecified by the standard; they fall back to canonical() here.
func keyText(v *Value) string {
	switch v.Kind {
	case KStr:
		return "t:" + v.Str
	case KNull:
		return "t:null"
	case KBool:
		if v.Zero {
			return "t:false"
		}
		return "t:true"
	case KInt:
		return "t:" + canonicalInt(v.Str)
	case KFloat:
		if reNaN.MatchString(v.Str) {
			return "t:NaN"
		}
		if reInf.MatchString(v.Str) {
			if strings.HasPrefix(v.Str, "-") {
				return "t:-Infinity"
			}
			return "t:Infinity"
		}
		f, err := strconv.ParseFloat(v.Str, 64)
		if err == nil && f == math.Trunc(f) && math.Abs(f) < 1e21 {
			if f == 0 {
				return "t:0"
			}
			return "t:" + strconv.FormatFloat(f, 'f', -1, 64)
		}
	}
	return canonical(v)
}

// canonical returns an identity string for duplicate-key detection: two keys
// are duplicates when their resolved type and value are equal.
func canonical(v *Value) string {
	switch v.Kind {
	case KNull:
		return "n"
	case KBool:
		if v.Zero {
			return "b:false"
		}
		return "b:true"
	case KInt:
		return "i:" + canonicalInt(v.Str)
	case KFloat:
		if reNaN.MatchString(v.Str) {
			return "f:nan"
		}
		if reInf.MatchString(v.Str) {
			if strings.HasPrefix(v.Str, "-") {
				return "f:-inf"
			}
			return "f:+inf"
		}
		f, _ := strconv.ParseFloat(v.Str, 64)
		return "f:" + strconv.FormatFloat(f, 'g', -1, 64)
	case KStr:
		return "s:" + strconv.Quote(v.Str)
	case KTimestamp:
		return "t:" + v.Str
	case KSeq:
		var b strings.Builder
		b.WriteString("[")
		for _, it := range v.Items {
			b.WriteString(canonical(it))
			b.WriteString(",")
		}
		b.WriteString("]")
		return b.String()
	case KMap:
		var b strings.Builder
		b.WriteString("{")
		for i := range v.Keys {
			b.WriteString(canonical(v.Keys[i]))
			b.WriteString(":")
			b.WriteString(canonical(v.Vals[i]))
			b.WriteString(",")
		}
		b.WriteString("}")
		return b.String()
	}
	return "?"
}

func canonicalInt(s string) string {
	neg := strings.HasPrefix(s, "-")
	s = strings.TrimLeft(s, "+-")
	base := 10
	switch {
	case strings.HasPrefix(s, "0o"):
		base, s = 8, s[2:]
	case strings.HasPrefix(s, "0x"):
		base, s = 16, s[2:]
	}
	if n, err := strconv.ParseUint(s, base, 64); err == nil {
		if n == 0 {
			return "0"
		}
		if neg {
			return "-" + strconv.FormatUint(n, 10)
		}
		return strconv.FormatUint(n, 10)
	}
	// Too large for 64 bits: fall back to the normalised digits.
	s = strings.TrimLeft(strings.ToLower(s), "0")
	sign := ""
	if neg {
		sign = "-"
	}
	return sign + strconv.Itoa(base) + ":" + s
}
