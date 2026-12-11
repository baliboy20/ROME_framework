<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/rome-logo-dark.png">
    <img src="docs/assets/rome-logo.png" width="140" alt="ROME logo: a laurel wreath of connected nodes around a check mark">
  </picture>
</p>

<h1 align="center">ROME</h1>

<p align="center">
  <b>Turn a requirements doc into a tested, working app with Claude Code,<br>
  under guardrails that stop AI agents from approving their own work.</b>
</p>

<p align="center">
  <a href="./CHANGELOG.md"><img src="https://img.shields.io/badge/version-v4.0.0%20%22Trajan%22-blue" alt="Version"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-Apache%202.0-green" alt="License: Apache 2.0"></a>
  <img src="https://img.shields.io/badge/built%20for-Claude%20Code-orange" alt="Built for Claude Code">
  <a href="https://github.com/baliboy20/ROME_framework/stargazers"><img src="https://img.shields.io/github/stars/baliboy20/ROME_framework?style=social" alt="GitHub stars"></a>
</p>

<p align="center">
  <a href="#quickstart">Quickstart</a> ·
  <a href="#why-rome">Why ROME?</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="./GETTING-STARTED.md">Getting started guide</a> ·
  <a href="./USER-GUIDE.md">User guide</a>
</p>

<!-- TODO: add a 30-60 second demo GIF here, e.g.
<p align="center"><img src="docs/assets/demo.gif" width="720" alt="ROME turning a PRD into a running app"></p>
-->

---

**ROME** (Requirements-Oriented Multi-agent Engineering) takes a PRD/BRD, an existing codebase, or a plain idea and drives Claude Code through requirements, design, setup and code generation until you have a **working, tested application** with full traceability from every requirement to its code and tests.

One orchestrator session, **Roma**, runs the whole build. It hands each phase to a specialist sub-agent, and a **deterministic guard** (code, not AI judgment) blocks any phase from advancing until the mechanical checks pass and the right role has approved it.

## Why ROME?

AI coding agents are fast, but left alone they drift from the spec, skip tests and mark their own homework. ROME is built to stop that:

- ✅ **No self-approval.** Approval is a separate role checked by code. An agent cannot sign off its own work.
- 🧪 **Real evidence at every gate.** Validation passes, code builds, tests pass, no secrets, traceability complete, or the phase doesn't advance.
- 📐 **Spec-driven, zero contract drift.** Your requirements become a formal spec (AORDL) and the generated code is checked against it.
- 👀 **You see the big decisions first.** A plain-language Architecture & Infrastructure Brief comes before anything expensive is decided.
- 🔁 **Change without starting over.** Bug fixes, tweaks and new features re-run only what they touch, with every change recorded.
- 🏗️ **Greenfield or brownfield.** Build something new, or refine, extend or migrate an existing system.

| | Plain AI coding session | ROME |
|---|---|---|
| Works from a formal, validated spec | ❌ | ✅ |
| Phases gated on builds and tests passing | ❌ | ✅ |
| Agent can approve its own work | ⚠️ Yes | ❌ Structurally impossible |
| Requirement → code → test traceability | ❌ | ✅ |
| Architecture shown to you before it's built | ❌ | ✅ |
| Incremental changes after delivery | Manual | ✅ Only affected work re-runs |

## Quickstart

**You'll need:** [Claude Code](https://claude.com/claude-code), Node.js, and Go 1.22 or later ([download](https://go.dev/dl/)).

```bash
# 1. Get the framework
git clone https://github.com/baliboy20/ROME_framework.git
cd ROME_framework

# 2. Tell ROME where your Seez MCP server is (Seez shows you documents and asks you questions)
export SEEZ_MCP_PATH=/path/to/seez_mcp/bin/mcp_server.dart

# 3. Install, build the validators, create a project and stage your PRD in one step
./bootstrap.sh my-app --intent greenfield -- path/to/prd.md
```

4. Open a Claude Code session with `ROME_framework/` as its working directory and say:

   > You are Roma, the ROME orchestrator. Run the project at my-app/ following ROME/agents/roma/modes/orchestrator.md. Begin.

5. Answer Roma's questions as it works through the phases.
6. Collect your app from `my-app/SOURCE/`.

Prefer to do it step by step, or no PRD yet? See **[GETTING-STARTED.md](./GETTING-STARTED.md)**.

## How it works

```mermaid
flowchart LR
    A["📥 P0.5 Intake<br/>(optional)"] --> B["📝 P1–P2<br/>Requirements & Analysis"]
    B --> C["📐 P3<br/>Design"]
    C -.-> P["🎨 P3.5 Prototype<br/>(optional)"]
    C --> D["⚙️ P4<br/>Configuration"]
    P -.-> D
    D --> E["💻 P5<br/>Code Generation"]
    E --> F(["✅ Working, tested app"])
    G{{"🛡️ Guard: checks pass + correct role approves"}}
    G -.- B
    G -.- C
    G -.- D
    G -.- E
```

| Phase | Agent | What happens |
|---|---|---|
| **P0.5 Intake** *(optional)* | Surveyor | Assesses your inputs: quality, intent (greenfield vs. brownfield), and any technical decisions you've already made. |
| **P1–P2 Requirements & Analysis** | Talib | Turns your requirements into AORDL, ROME's formal requirements format, then decomposes it. |
| **P3 Design** | PMA (+ Clara) | Produces the architecture, data model and API design. Technical decisions you've already made are binding here. |
| **P3.5 Prototype** *(optional)* | | A throwaway visual mock-up for early sign-off on UI direction. |
| **P4 Configuration** | Lucien | Scaffolds the workspace, build system and CI/CD. |
| **P5 Generation** | Capability-specific generators | Generates the code, gated on builds passing, tests passing and zero contract drift. |

At P3 and P4 you get an **Architecture & Infrastructure Brief**, a short plain-language summary of what's being built and what it depends on, before that phase's gate can pass. Nothing expensive gets decided about your project without you seeing it first.

## Documentation

| Start here | |
|---|---|
| **[GETTING-STARTED.md](./GETTING-STARTED.md)** | The absolute-beginner path: clone, install, create a project, run the pipeline. |
| **[USER-GUIDE.md](./USER-GUIDE.md)** | The mental model and lifecycle in more depth, once you're past your first run. |
| **[aordl-standard.md](./ROME/rome-core/docs/standards/aordl-standard.md)** | The formal requirements format (AORDL) and its word lists. Write your spec against it to avoid clarification round-trips. |
| **[TECHNICAL-SPEC-AUTHORING-GUIDE.md](./TECHNICAL-SPEC-AUTHORING-GUIDE.md)** | Already chosen your stack, vendors or architecture? Write them as Technical Decision Records (TDRs) so they're treated as binding, not as suggestions. |
| **[CHANGELOG.md](./CHANGELOG.md)** | Release history. |

<details>
<summary><b>Repository layout</b></summary>

```
ROME/
  agents/          # role definitions Roma spawns as sub-agents
                   # (talib, pma, clara, lucien, ashok, reena, charlie,
                   #  sarah, bootstrap, surveyor)
  rome-core/
    orchestrator/  # the engine: state, guard, sub-agent contract,
                   # routing, topology, verification, security
    docs/          # standards, foundation (lexicon/ontology), governance
.claude/           # generated role agent files and the hooks that record
                   # each role's work (do not edit; built from ROME/agents/)
Experts/           # domain knowledge packs injected into generation
                   # sub-agents by stack (patterns, standards, gate rules)
ROME_framework_maintenance/
  proposals/              # draft framework changes (ROME-PROP-###)
  implemented-proposals/  # proposals that shipped
```

</details>

## Status

**Current version: v4.0.0 "Trajan" (stable).** See [CHANGELOG.md](./CHANGELOG.md) for release history and [ROME_framework_maintenance/governance/uid-registry.md](./ROME_framework_maintenance/governance/uid-registry.md) for the full, authoritative document index.

## Contributing

Issues, ideas and pull requests are welcome. Please read [CONTRIBUTING.md](./CONTRIBUTING.md) first; it sets out the terms under which contributions are accepted. If ROME is useful to you, a ⭐ helps others find it.

## Licence

ROME is licensed under the [Apache License 2.0](./LICENSE). You may use, modify and distribute it, including commercially, provided you keep the licence and copyright notices and state any changes you made. See [NOTICE](./NOTICE) for the attribution notice and [CONTRIBUTING.md](./CONTRIBUTING.md) for the terms under which contributions are accepted.

The "ROME" name and the ROME logo are not covered by that licence. Trademark rights are reserved; the licence grants no permission to use the name or logo to brand a derived work or to imply endorsement.
