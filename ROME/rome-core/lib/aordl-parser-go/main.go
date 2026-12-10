// Command validate-aordl is the Go implementation of the AORDL validator
// (aordl-standard §8). It was written clean-room from the standard, the rules
// manifest and the conformance corpus only; see README.md.
//
// usage: validate-aordl <file-or-directory> [...] [--mode STRICT|GUIDED|PERMISSIVE] [--json] [--rules <manifest.yaml>]
//
// Exit: 0 every file passes; 1 any file fails; 2 usage error or the rules
// manifest cannot be loaded.
package main

import (
	"encoding/json"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
)

const usage = "usage: validate-aordl <file-or-directory> [...] [--mode STRICT|GUIDED|PERMISSIVE] [--json] [--rules <manifest.yaml>]"

var reqName = regexp.MustCompile(`^REQ-.*\.ya?ml$`)

func main() {
	os.Exit(run(os.Args[1:], os.Stdout, os.Stderr))
}

func run(args []string, stdout, stderr io.Writer) int {
	fail := func(msg string) int {
		fmt.Fprintf(stderr, "validate-aordl: %s\n%s\n", msg, usage)
		return 2
	}
	mode, rulesPath, asJSON := "STRICT", "", false
	var paths []string
	for i := 0; i < len(args); i++ {
		a := args[i]
		switch {
		case a == "--mode" || a == "--rules":
			if i+1 >= len(args) {
				return fail(a + " needs a value")
			}
			i++
			if a == "--mode" {
				mode = args[i]
			} else {
				rulesPath = args[i]
			}
		case a == "--json":
			asJSON = true
		case strings.HasPrefix(a, "-") && a != "-":
			return fail("unknown flag " + a)
		default:
			paths = append(paths, a)
		}
	}
	if mode != "STRICT" && mode != "GUIDED" && mode != "PERMISSIVE" {
		return fail("unknown mode " + mode)
	}
	if len(paths) == 0 {
		return fail("no path given")
	}

	if rulesPath == "" {
		p, err := defaultRulesPath()
		if err != nil {
			fmt.Fprintf(stderr, "validate-aordl: cannot locate the default rules manifest: %v\n", err)
			return 2
		}
		rulesPath = p
	}
	rules, err := LoadRules(rulesPath)
	if err != nil {
		fmt.Fprintf(stderr, "validate-aordl: %v\n", err)
		return 2
	}

	var files []string
	for _, p := range paths {
		st, err := os.Stat(p)
		if err != nil {
			return fail("path does not exist: " + p)
		}
		if !st.IsDir() {
			files = append(files, p)
			continue
		}
		entries, err := os.ReadDir(p)
		if err != nil {
			return fail("cannot read directory " + p + ": " + err.Error())
		}
		var names []string
		for _, e := range entries {
			if !reqName.MatchString(e.Name()) {
				continue
			}
			if fst, err := os.Stat(filepath.Join(p, e.Name())); err == nil && fst.IsDir() {
				continue
			}
			names = append(names, e.Name())
		}
		sort.Strings(names)
		for _, n := range names {
			files = append(files, filepath.Join(p, n))
		}
	}
	if len(files) == 0 {
		return fail("no files found")
	}

	reports := make([]Report, 0, len(files))
	allPass := true
	for _, f := range files {
		rep := ValidateFile(f, mode, rules)
		allPass = allPass && rep.Pass
		reports = append(reports, rep)
	}

	if asJSON {
		enc := json.NewEncoder(stdout)
		enc.SetEscapeHTML(false)
		enc.SetIndent("", "  ")
		if err := enc.Encode(reports); err != nil {
			fmt.Fprintf(stderr, "validate-aordl: %v\n", err)
			return 2
		}
	} else {
		printHuman(stdout, reports)
	}
	if allPass {
		return 0
	}
	return 1
}

func printHuman(w io.Writer, reports []Report) {
	for _, r := range reports {
		verdict := "PASS"
		if !r.Pass {
			verdict = "FAIL"
		}
		fmt.Fprintf(w, "%s %s (%s)\n", verdict, r.File, r.Mode)
		for _, f := range r.Findings {
			path := f.Path
			if path == "" {
				path = `""`
			}
			fmt.Fprintf(w, "  %-5s %s %s: %s\n", f.Severity, f.Code, path, f.Message)
		}
	}
}

// defaultRulesPath is <directory of the executable>/../../../registry/validate-aordl.yaml
// (the binary lives at lib/aordl-parser-go/bin/<os>-<arch>/).
func defaultRulesPath() (string, error) {
	exe, err := os.Executable()
	if err != nil {
		return "", err
	}
	if real, err := filepath.EvalSymlinks(exe); err == nil {
		exe = real
	}
	return filepath.Join(filepath.Dir(exe), "..", "..", "..", "registry", "validate-aordl.yaml"), nil
}
