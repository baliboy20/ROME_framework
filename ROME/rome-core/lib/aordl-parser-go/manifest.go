package main

// Rule values manifest (lib/registry/validate-aordl.yaml). No rule value is
// hard-coded in this program; every list and the ID pattern come from here.

import (
	"fmt"
	"os"
	"regexp"
)

// Rules holds the manifest values used by aordl-standard §8.2.
type Rules struct {
	IDPattern          *regexp.Regexp
	RequiredFields     []string
	ApprovedVerbs      []string
	UIKeywords         []string
	TechnicalKeywords  []string
	GenericActors      []string
	AmbiguousVerbs     []string
	CopilotModes       []string
	AntiPatternFields  []string
	BusinessWhitelist  []string
	ImplInvariantTerms []string
	VagueOutcomeTerms  []string
}

// LoadRules reads and checks the manifest. Any error means exit 2.
func LoadRules(path string) (*Rules, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("cannot read rules manifest: %v", err)
	}
	root, err := ParseDocument(data)
	if err != nil {
		return nil, fmt.Errorf("rules manifest %s: %v", path, err)
	}
	anti, ok := root.Get("anti_patterns")
	if !ok || anti.Kind != KMap {
		return nil, fmt.Errorf("rules manifest %s: anti_patterns must be a mapping", path)
	}
	r := &Rules{}
	var errs []error
	list := func(m *Value, key string, dst *[]string) {
		v, ok := m.Get(key)
		if !ok || v.Kind != KSeq {
			errs = append(errs, fmt.Errorf("%s must be a list of strings", key))
			return
		}
		out := make([]string, 0, len(v.Items))
		for _, it := range v.Items {
			if !it.IsString() {
				errs = append(errs, fmt.Errorf("%s must be a list of strings", key))
				return
			}
			out = append(out, it.Str)
		}
		*dst = out
	}
	list(root, "required_fields", &r.RequiredFields)
	list(root, "approved_verbs", &r.ApprovedVerbs)
	list(anti, "ui_keywords", &r.UIKeywords)
	list(anti, "technical_keywords", &r.TechnicalKeywords)
	list(anti, "generic_actors", &r.GenericActors)
	list(anti, "ambiguous_verbs", &r.AmbiguousVerbs)
	list(root, "copilot_modes", &r.CopilotModes)
	list(root, "anti_pattern_fields", &r.AntiPatternFields)
	list(root, "business_whitelist", &r.BusinessWhitelist)
	list(root, "implementation_invariant_terms", &r.ImplInvariantTerms)
	list(root, "vague_outcome_terms", &r.VagueOutcomeTerms)

	if p, ok := root.Get("id_pattern"); !ok || !p.IsString() {
		errs = append(errs, fmt.Errorf("id_pattern must be a string"))
	} else if re, err := regexp.Compile(p.Str); err != nil {
		errs = append(errs, fmt.Errorf("id_pattern does not compile as a Go regular expression: %v", err))
	} else {
		r.IDPattern = re
	}
	if len(errs) > 0 {
		return nil, fmt.Errorf("rules manifest %s: %v", path, errs[0])
	}
	return r, nil
}
