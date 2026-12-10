# ROME-DISC-004 — Anthropic agent literature: bearing on ROME

Document UID: ROME-DISC-004
Status: Discussion — not a proposal; nothing herein changes any rule
Document Type: Review / Discussion
Author: Archie
Date: 2026-09-25
Sources: nine documents supplied by the sponsor (Anthropic engineering, Claude Code docs, Agent SDK, Managed Agents, Anthropic policy, METR)

---

## In Plain Terms

The sponsor supplied nine pieces of published writing about how to build and
run AI agents: Anthropic's own guidance, the Claude Code product documentation,
one engineering account of a production multi-agent system, and two pieces on
agent safety. This paper reads each one and asks a single question: does it
say anything ROME should take note of? For every source it records what the
source says, what it means for agent-based software development in general,
and where ROME already agrees, disagrees, or might change. It decides nothing.
Section 3 collects the items worth a decision into one list for review.

---

## 1. Method

Each source was read in full. Its claims are recorded in the source's own
terms. Each bearing on ROME is marked one of:

| Mark | Meaning |
|------|---------|
| conforms | ROME already does this; cited by UID or module |
| diverges | ROME does something different, by design or by omission; the reason is stated where known |
| candidate | a change ROME could consider; goes to §3 for triage |

Nothing marked candidate is a recommendation. It is an item for the sponsor to
accept, reject, or convert into a ROME-PROP.

---

## 2. Sources

### [1] Building effective agents (Anthropic Engineering)

URL: https://www.anthropic.com/engineering/building-effective-agents

**What it says**
- Distinguishes **workflows** (LLMs and tools orchestrated through predefined code paths) from **agents** (LLMs dynamically direct their own process and tool use).
- Recommends the simplest solution first. Most successful production systems use simple composable patterns, not frameworks.
- Five workflow patterns: prompt chaining with programmatic gates; routing (classify, then dispatch to a specialised prompt or right-sized model); parallelisation (sectioning and voting); orchestrator-workers (a central LLM decomposes work at runtime and synthesises results); evaluator-optimiser (generate and critique where clear evaluation criteria exist).
- Autonomous agents suit open-ended problems where step count cannot be predicted. They carry higher cost and compounding error and need sandboxing and guardrails.
- Agents should pause at checkpoints for human feedback and stop on a defined condition such as a maximum iteration count.
- Coding is a strong agent domain because code is verifiable through automated tests. Human review remains crucial for alignment with wider requirements.
- Frameworks add abstraction that can obscure the underlying prompts and responses. Understand what a framework hides.
- Tool design deserves as much care as prompts. The agent-computer interface should be documented like an API. Change arguments so that mistakes are harder to make (absolute paths over relative).
- Three principles: simplicity, transparency of planning steps, careful tool documentation and testing.

**Bearing on agentic development generally**
- The workflow-versus-agent split is the primary design decision. Predefined paths give predictability. LLM-directed paths give flexibility at the cost of compounding error.
- Verification that does not depend on the model is what makes coding agents tractable.
- Tool ergonomics are a first-class quality lever.

**Bearing on ROME**
- **Conforms.** ROME is a workflow in this taxonomy. The phase sequence is a code-defined path (`lifecycle.js`), gates are programmatic (ROME-AX-01..08), and the LLM chooses only the next action within it. Prompt chaining with gates is ROME's spine.
- **Conforms.** Orchestrator-workers is Roma plus role Instances (ROME-STD-AGENT-ROLES §2, REL-03). Evaluator-optimiser is the Sarah BLOCK loop (ROME-STD-GATE §4) and the P5 self-heal loop.
- **Conforms.** Routing by right-sized model is `model-tiers.json` (PROP-059, REL-27).
- **Conforms.** Human review at checkpoints is the sponsor checkpoint set (ROME-AX-27, `sponsorOq`, ROME-AX-38).
- **Diverges, deliberately.** The source says start without a framework. ROME is a framework. The source's own justification for structure is the coding case: mechanical verification makes the structure earn its cost. ROME-DISC-002 is the standing check that structure stays justified. No principle states this justification explicitly.
- **Candidate C1.** The agent-computer interface advice has no ROME counterpart. The `guard-cli` subcommands, the structured-return contract (ROME-STD-AGENT-ROLES §4) and the annotation format (ROME-STD-TRACE §6) are ROME's tool surface for sub-agents. No document reviews them for hard-to-misuse arguments, examples, or edge cases.
- **Candidate C2.** Voting parallelisation is unused. Several independent judgements on one artefact could support Sarah at high-stakes gates. Costly. Recorded, not recommended.

### [2] Claude Code: Orchestrate teams of Claude Code sessions

URL: https://code.claude.com/docs/en/agent-teams

**What it says**
- Agent teams are experimental and off by default. One session is team lead. Teammates are full independent sessions with their own context, a shared task list with dependencies and file-locked claiming, and a mailbox for direct messaging.
- Contrast with subagents: subagents return a result to the caller, and the main agent coordinates. Teammates coordinate among themselves. Team token cost is significantly higher and scales per teammate.
- Best cases: research and review with several lenses, competing debugging hypotheses, cross-layer work with one owner per layer. Worst cases: sequential tasks, same-file edits, many dependencies. The doc says to check whether a lighter option does the job.
- Teammates load CLAUDE.md, MCP and skills but not the lead's history. Subagent definitions can be reused as teammate roles.
- A teammate cannot approve a permission prompt or supply consent on the lead's behalf. Relayed approval claims are untrusted input.
- Plan approval requests from teammates are auto-granted in the lead session without review.
- Hooks `TeammateIdle`, `TaskCreated`, `TaskCompleted` can block with exit code 2.
- Limitations: no resumption of teammates, task status can lag, one team per session, no nested teams, not available in non-interactive or SDK sessions.
- Best practice: three to five teammates, distinct file ownership, the lead waits rather than implementing.

**Bearing on agentic development generally**
- Peer coordination buys adversarial diversity and parallel exploration. It costs tokens and loses resumability.
- The consent boundary is explicit: agents cannot vouch for each other to the permission system.
- Hook-based blocking on task completion is a general mechanism for deterministic checks on an LLM's claim of "done".

**Bearing on ROME**
- **Conforms.** ROME uses subagents, not teams. Its axioms forbid what teams do: only the Orchestrator spawns (ROME-AX-14), one Role per Instance (ROME-AX-12), all sponsor questions pass through Roma (ROME-AX-33). The doc's own guidance says subagents are right when the main agent manages all work.
- **Conforms.** "A teammate cannot supply consent on your behalf" is the product analogue of ROME-AX-03 and the sponsorAuthorized pattern (ROME-AX-18/23/27).
- **Diverges.** The shared task list with file-locked claiming is a mechanism ROME lacks for P5 fan-out. `topoBatches` and one Instance per node suffice today. Teams would add lag and lose resumability, which conflicts with state.json as the single resumable source of truth.
- **Candidate C3, narrow.** Parallel review lenses match one ROME need: gate review at P5 and the optional security review pass (ROME-STD-SECURITY §3). Roma could dispatch several independent reviewers as ordinary subagents and let Sarah synthesise. No axiom change.
- **Candidate C4.** A `Stop` or `SubagentStop` hook calling `guard-cli check` would make "phase complete by narration" impossible at the harness level as well as the state level. ROME-STD-GATE §3 already calls guard-cli hook-ready. Nothing wires it.
- **Note N1.** Teammate plan approvals auto-granted without review would bypass the sponsor. This is a recorded reason to keep agent teams disabled in ROME sessions.

### [3] Claude Agent SDK overview

URL: https://code.claude.com/docs/en/agent-sdk/overview (with the subagents and agent-loop pages)

**What it says**
- The SDK is Claude Code as a library for Python and TypeScript, with the same tools, agent loop, hooks, permissions, sessions, MCP, skills and memory.
- Four hosting tiers: Agent SDK, Claude Code CLI, Client SDK (raw API), Managed Agents.
- Runs against Amazon Bedrock, Google Vertex AI and Microsoft Foundry.
- Subagents are defined programmatically with `description`, `prompt`, `tools`, `disallowedTools`, `model` (aliases including `fable`), `skills`, `memory`, `mcpServers`, `maxTurns`, `background`, `effort`, `permissionMode`. Programmatic definitions override filesystem ones.
- Subagents receive only their own prompt, the spawn prompt, CLAUDE.md and tool definitions. Only the final message returns. Depth, concurrency and spend are capped by `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`, `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`, `maxBudgetUsd`.
- Subagent output is scanned for instruction-shaped patterns before the parent reads it.
- Hooks (`PreToolUse`, `PostToolUse`, `Stop`, `SubagentStart/Stop`, `PreCompact`) run outside the context window and can block tool calls.
- Automatic compaction summarises older history. Persistent rules belong in CLAUDE.md because it is re-injected every request.
- Results carry a typed subtype (`success`, `error_max_turns`, `error_max_budget_usd`, and others), cost, usage and session id. Structured output is first-class.
- A `Workflow` tool moves orchestration of dozens to hundreds of agents into a script.
- Opus 5 delegates to subagents more readily. The SDK adds a system-prompt line telling it not to unless asked.

**Bearing on agentic development generally**
- Orchestration can be code, not a conversation. Hooks, spend caps, typed results and workflow scripts put the loop under programmatic control.
- Fresh-context subagents with restricted tools are the standard unit of delegation.
- Effort and model are per-subagent settings in the SDK, unlike the CLI.

**Bearing on ROME**
- **Conforms.** `loadRoleSpec` (ROBOT.md + mode + return contract + operating rules) is the SDK's agent-definition shape. Scoped skills and the consolidated MCP set (ROME-STD-AGENT-ROLES §2) match `tools` restriction. Final-message-only return matches the structured-return contract (§4).
- **Conforms.** Per-subagent `model` matches PROP-059. `fable` is a valid alias, consistent with the sponsor's option in ROME-STD-AGENT-ROLES §3.
- **Diverges, by decision.** ROME runs Path A: a live session drives the loop with the Agent tool. The SDK provides what Path A cannot: `Stop`/`SubagentStop` hooks that could call `guard-cli check`, `maxBudgetUsd` enforced across the subagent tree (`budget.js` is advisory), typed result subtypes, and structured output for the return contract. This is the strongest single argument in sources 1 to 3 for revisiting Path A. It would be a Category 4 change and needs a sponsor decision. **Candidate C5.**
- **Diverges.** ROME-STD-AGENT-ROLES §3 states effort is not settable per sub-agent. That is true for the CLI Agent tool and false for the SDK. The sentence should be scoped. **Candidate C6 (Category 1 correction).**
- **Candidate C7.** `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1` in the Roma session environment would enforce ROME-AX-14 mechanically. AX-14 is today CHECKED only and admits out-of-band spawns (ROME-ONT-001 §3, honest limits). `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS` could cap P5 fan-out beside `budget.js`.
- **Candidate C8.** `validateReturn` checks schema only. A note in ROME-STD-AGENT-ROLES §4 that returns are data, never instructions, would match the harness's own output scanning.
- **Candidate C9.** Roma's operating loop lives in `orchestrator.md`, loaded once as a mode. Compaction can lose it. Repeating the invariants in ROME-DEF-002 (re-injected every turn) would protect long sessions.
- **Note N2.** Opus 5 over-delegation is what PROP-059's "Delegation, pausing and reporting" section counters in prose. SDK caps would make it mechanical.

### [4] Claude Managed Agents overview

URL: https://platform.claude.com/docs/en/managed-agents/overview (with the multiagent-orchestration page)

**What it says**
- Managed Agents is a pre-built, configurable agent harness running in managed infrastructure, positioned for long-running and asynchronous work. Status: beta.
- Four concepts: Agent (model, system prompt, tools, MCP servers, skills), Environment (Anthropic cloud sandbox or self-hosted), Session (a running instance), Events (persisted messages streamed to the app).
- Sessions are stateful, resumable, steerable and interruptible mid-run. Prompt caching and compaction are handled by the harness.
- Not eligible for Zero Data Retention or a HIPAA agreement because state is stored server-side.
- Multiagent orchestration: one coordinator with a declared roster. Each agent runs in its own session thread with isolated context. All share one sandbox, filesystem and credential vault.
- The coordinator can delegate to one level of agents only. A roster member with its own roster fails validation. Maximum 20 agents per roster, 25 concurrent threads. Roster references are version-pinned when the coordinator is created or updated.
- Roster entry types: `agent`, `self` (copies of the coordinator), `advisor` (one stronger model the primary thread consults mid-turn).
- Threads persist. The coordinator can send follow-ups to an agent it called earlier. One shared session budget; threads pause independently when it is reached.
- Recommended delegation patterns: parallelisation, specialisation, escalation.

**Bearing on agentic development generally**
- Anthropic's hosted harness commits to a flat orchestrator-workers topology. Depth one is a product decision.
- Agent definitions are versioned and pinned. A coordinator does not silently pick up a worker's newer prompt.
- Credentials are session-scoped while tool access is agent-scoped.
- The advisor pattern makes "consult a stronger model before an irreversible decision" a platform primitive.

**Bearing on ROME**
- **Conforms.** ROME's topology is depth one. Roma spawns every Instance and no Instance spawns peers (ROME-AX-14). The Managed Agents constraint validates the choice.
- **Conforms.** Roster equals ROME's role catalogue. A Managed Agent equals ROBOT.md plus mode plus skills plus model tier as `loadRoleSpec` assembles them. The `self` entry corresponds to several P5 instances of one role.
- **Conforms.** The guard stays outside any harness. Nothing here replaces the deterministic gate.
- **Diverges.** ROME pins nothing. `loadRoleSpec` reads the current role files at dispatch. ROME has `conventionLevel` for projects (ROME-AX-34) but no per-role version on a dispatch record. **Candidate C20:** record the framework version, or a content hash of the assembled system prompt, on each dispatch so a gate verdict can be tied to the role definition that produced it.
- **Candidate C21.** The advisor pattern maps onto "never weaken Roma or Sarah" (ROME-STD-AGENT-ROLES §3). A Sonnet producer consulting an Opus advisor before an irreversible design choice is cheaper than running PMA on Opus outright. Not available in Claude Code today. Managed Agents path only.
- **Diverges.** Path A is the opposite of the Managed Agents model, where the harness owns the loop. If ROME ever wants unattended runs, this is the hosted route and the depth-one constraint is already met. Server-side state retention would need a sponsor decision for confidential PRDs. Feeds C5.

### [5] Claude Code: Create custom subagents

URL: https://code.claude.com/docs/en/sub-agents

**What it says**
- A subagent is a Markdown file with YAML frontmatter. Fields: `name`, `description`, `tools`, `disallowedTools`, `model` (aliases including `fable`, or `inherit`), `permissionMode`, `maxTurns`, `skills`, `mcpServers`, `hooks`, `memory`, `background`, `omitClaudeMd`, `effort`, `isolation: worktree`, `initialPrompt`.
- Locations by priority: managed settings, CLI JSON, `.claude/agents/`, `~/.claude/agents/`, plugin `agents/` directory (lowest). Plugin subagents ignore `hooks`, `mcpServers` and `permissionMode`.
- A subagent starts fresh with its own system prompt, the delegation message, the full CLAUDE.md hierarchy, git status, preloaded skills and a sibling roster. It never receives conversation history or the parent's auto memory.
- `AskUserQuestion`, `EnterPlanMode` and `Workflow` are removed from subagents unconditionally.
- Subagents can be resumed with full history. Nesting depth defaults to 3, concurrency to 20. Both are configurable.
- `memory: user|project|local` gives a subagent its own persistent memory directory.
- Hooks can be scoped to a subagent in frontmatter or session-wide (`SubagentStart`, `SubagentStop` with a matcher on agent type).
- Output scanning: the harness escapes instruction-shaped text in a subagent's final report and prepends a marker line. Reports arrive framed as carrying no authority.
- Guidance: subagents for verbose or self-contained work and tool restriction; skills for reusable prompts; agent teams for coordinated sessions.

**Bearing on agentic development generally**
- The platform now supplies most of what a custom orchestrator once built: per-agent model, tool allowlists, isolated context, per-agent memory, resumable threads, lifecycle hooks.
- Subagent output is untrusted data by default. A report is not an instruction and not an approval.
- Depth and concurrency are policy settings. A framework that wants depth one can enforce it with a setting rather than prose.

**Bearing on ROME**
- **Conforms.** One Role equals one system prompt plus scoped tools plus model tier. `model-tiers.json` mirrors the `model` field.
- **Conforms.** `AskUserQuestion` is removed from subagents by the platform. This matches one-voice sponsor questions through Roma (ROME-AX-33). ROME-STD-AGENT-ROLES §2.1 could cite it.
- **Diverges.** ROME assembles the system prompt at runtime and passes it through the Agent tool. It ships no `.claude/agents/<role>.md` files, so it gets none of the platform features: per-agent hooks, `maxTurns`, `disallowedTools`, output scanning by agent type. **Candidate C22:** generate a subagent file per Role from ROBOT.md plus mode plus operating rules as a build artefact. `loadRoleSpec` stays the single source. Fidelity checks 7a and 8 would need to cover the generated files.
- **Candidate C7 (restated).** `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1` makes ROME-AX-14 platform-enforced.
- **Candidate C23.** `SubagentStop` hooks matched on the gate role could run `guard-cli check` when Sarah returns. `PreToolUse` hooks on producer subagents could refuse writes outside the increment's workspace. Both are deterministic enforcement of rules now stated in prose. Extends C4.
- **Candidate C8 (restated).** The platform scans returns for instruction-shaped text. A sentence in ROME-STD-AGENT-ROLES §4 should say so.
- **Diverges.** Subagents receive the full CLAUDE.md hierarchy. A ROME sub-agent dispatched from `ROME_framework/` receives ROME-DEF-002, which opens "you are Roma". A producer reading that is a context-integrity risk. **Candidate C24:** `omitClaudeMd: true` on generated role files, or a guard clause at the top of ROME-DEF-002 for non-Roma readers.
- **Candidate C25.** `memory: project` per role would give Talib or PMA curated memory across increments. This conflicts with state living in `state.json` and artefacts (ROME-PRIN-001 §6). Do not adopt without deciding what may live in memory versus the traceability store.

### [6] Claude Code: Store instructions and memories

URL: https://code.claude.com/docs/en/memory

**What it says**
- Two mechanisms carry knowledge across sessions: CLAUDE.md files (human-written) and auto memory (Claude-written). Both are context, not enforced configuration. To block an action regardless of what Claude decides, use a `PreToolUse` hook.
- CLAUDE.md scopes load in order: managed policy, user, project, local. All files from the working directory upward are concatenated, root first, so the nearest file is read last.
- Guidance: under 200 lines per file, specific and verifiable instructions. If two rules conflict, Claude may pick one arbitrarily.
- `.claude/rules/*.md` splits instructions by topic. A `paths:` frontmatter scopes a rule to matching files and loads it only when such a file is read.
- Managed settings enforce. Managed CLAUDE.md guides. Block tools, sandbox and environment in settings; style and behaviour in CLAUDE.md.
- Auto memory is per repository, machine-local, and never loaded into non-fork subagents.
- CLAUDE.md is delivered as a user message after the system prompt, not as the system prompt. Project-root CLAUDE.md survives compaction.

**Bearing on agentic development generally**
- Instruction files are not an enforcement layer. Anything that must hold goes in hooks or settings.
- Instruction volume degrades adherence. The platform answers with lazy loading, not longer files.
- Contradictory rules across files produce arbitrary behaviour. Cross-file consistency is a correctness concern.

**Bearing on ROME**
- **Conforms.** ROME's central thesis matches "context, not enforced configuration". Roma drives, the guard enforces, and no phase completes by narration (ROME-STD-GATE). This page is external confirmation of the design.
- **Conforms.** Operating rules and role prompts are appended by `loadRoleSpec` into the subagent system prompt, which is stronger placement than CLAUDE.md. Keep that. Do not migrate role content into `.claude/rules/`.
- **Conforms.** ROME-DEF-002 and ROME-DEF-001 are under 200 lines.
- **Diverges.** ROME states many MUSTs in prose that this page says belong in hooks: the annotation duty, "never end a turn on a statement of what you will do next", the operating rules. **Candidate C23 (restated):** move the mechanically checkable subset to hooks in the ROME plugin settings. PROP-060 removed dead hooks. This would be the first live use of hooks in the framework and needs a proposal.
- **Diverges.** ROME-DEF-002 and ROME-DEF-001 both load when a session opens in `ROME_architect/`, root first. Verified in this session: both directives were present in context. Two role directives in one context is the "conflicting instructions, arbitrary pick" case. ROME-DEF-002 scopes itself by prose to "this directory as cwd", which this page says is not reliable. **Candidate C26:** add an explicit inertness clause at the top of ROME-DEF-002 for a non-root working directory, or move the Archie directive out of the ancestor chain. Also a defect: raise under ROME-DEFECT-002 or a new report.
- **Candidate C27.** `.claude/rules/` with `paths:` could carry per-artefact-type rules for producers: AORDL rules load when a `REQ-*.yaml` is read, flow rules when a `FLOW-*.yaml` is read. This matches the ROME-DISC-002 rule-bloat concern.
- **Diverges.** Auto memory is per repository and shared across worktrees. A project folder inside `ROME_framework/` shares the memory directory of Archie and Roma. Producers are unaffected. Roma's own memory could carry facts from a different project. **Candidate C28:** disable auto memory in the project scaffold's settings, or set a project directory name per project. State must stay in `state.json` (ROME-PRIN-001 §6, ROME-AX-40).

### [7] How we built our multi-agent research system (Anthropic Engineering)

URL: https://www.anthropic.com/engineering/multi-agent-research-system

**What it says**
- Architecture is orchestrator-workers. A lead agent plans, saves the plan to memory, spawns worker subagents in parallel, synthesises their returns, and hands off to a citation agent.
- An Opus lead with Sonnet workers beat a single Opus agent by 90.2 percent on their internal research evaluation.
- Token usage explained 80 percent of performance variance. Agents use about four times chat tokens. Multi-agent uses about fifteen times.
- Multi-agent underperforms when workers need shared context, when interdependencies are heavy, when real-time coordination is needed, and for most coding work.
- Delegation must be explicit: objective, output format, tool guidance, task boundaries. Vague delegation produced duplicated work.
- Effort is scaled to complexity by rule: one agent for simple facts, two to four subagents for comparisons, ten or more for complex research.
- A tool-testing agent that rewrote tool descriptions cut task time by 40 percent.
- Evaluation starts with about 20 representative queries, then an LLM judge scoring 0 to 1 on a rubric. Human evaluation still catches what automation misses.
- Errors compound in long stateful runs, so resume from checkpoints rather than restart. Full tracing is needed because runs are non-deterministic.
- Synchronous fan-out is a bottleneck: the lead waits for the slowest subagent and cannot steer.
- Observed failures: over-spawning, endless searching, agents distracting each other with updates, duplicated work from vague tasks.

**Bearing on agentic development generally**
- Parallel workers pay off only where work decomposes into independent contexts. Otherwise the token cost is a loss.
- The delegation prompt is the main control surface.
- Checkpoints, retries and tracing make long stateful runs recoverable.
- Small changes to the lead prompt alter worker behaviour unpredictably. Test at system level.

**Bearing on ROME**
- **Conforms.** Roma plus specialised workers is orchestrator-workers (ROME-STD-AGENT-ROLES §3). Opus lead and Sonnet workers matches `model-tiers.json` (PROP-059, REL-27).
- **Conforms.** state.json plus guard advance is resume-from-checkpoint. ROME-AX-16 forbids silent recovery. `budget.js` degrade-before-abort is the effort cap the paper added after over-spawning.
- **Conforms.** ROME limits parallelism to P5 over a component DAG. This matches the warning that coding parallelises poorly except across independent components.
- **Diverges.** P5 fan-out is synchronous per batch, the bottleneck the paper names. `orchestrator.md` v5.3 already says to process returns as they arrive. **Candidate C10:** start a dependent node as soon as its predecessors return, not per batch.
- **Candidate C11.** The delegation checklist (objective, output format, tool guidance, boundaries) could become a checked field set in the dispatch that `loadRoleSpec` assembles.
- **Candidate C12.** ROME has no tool-description testing pass. Skills and expert packs are hand-written. A one-off review pass over `agents/*/skills/` is cheap. Related to C1.
- **Candidate C13.** ROME has no scored rubric for prose artefacts at P2 and P3. Sarah judges from per-mode prose. A 0-to-1 checklist would sit beside the mechanical facts, never replace them (ROME-AX-08).
- **Diverges.** The paper traces every decision. ROME retains the return envelope and the activity-log mirror only. Sub-agent transcripts are not kept. Debugging a non-deterministic P5 failure has the envelope alone. **Candidate C14:** retain sub-agent transcripts under `_orchestration/` per dispatch.

### [8] Trustworthy agents in practice (Anthropic, 2026-04-09)

URL: https://www.anthropic.com/research/trustworthy-agents

**What it says**
- Two headline risks: agents misread intent and act with unintended consequences, and prompt injection, defined as malicious instructions hidden in content the agent processes.
- Security has four layers: model, harness, tools, environment. A well-trained model can still be exploited through a poorly configured harness, an overly permissive tool, or an exposed environment. The provider controls only the first layer.
- Prompt-injection defence is training, production monitoring and external red-teaming. Even together they are not a guarantee.
- Human oversight degrades under volume. Repeated permission prompts are tuned out. Third-party coverage of the same data reports 93 percent of Claude Code permission prompts approved.
- Claude's own check-in rate roughly doubles on complex tasks while user interruptions barely rise. The paper names the tension: pause too much and lose autonomy, pause too little and misread intent.
- Plan Mode is the offered mitigation: review the whole plan up front, moving oversight from the step to the strategy.
- Five principles: keep humans in control, align with human values, secure agents' interactions, maintain transparency, protect privacy.
- Admitted limits: getting agents to pursue the right goals is unsolved. Subagent workflows are no longer neatly visible to users.
- Asks: benchmarks for injection resistance and for how reliably agents surface uncertainty. Open protocols.

**Bearing on agentic development generally**
- Per-action approval is not oversight at scale. Oversight must attach to plans and to a few consequential decisions.
- The harness and tool layers are the deployer's responsibility.
- Any content an agent reads is a potential instruction channel and must be treated as data.
- Multi-agent systems reduce user visibility. The design must restore it deliberately.

**Bearing on ROME**
- **Conforms.** ROME's sponsor model is plan-level. The AIB checkpoint (ROME-AX-27) and the ICR decision matrix review the strategy, not the step. Consent counts only when recorded and bound to a revision. DELEGATE is explicit consent. This is stronger than Plan Mode.
- **Conforms.** ROME is a harness in the paper's sense. The guard, required facts (ROME-AX-08), scoped skills per role, and the consolidated MCP set are harness controls independent of model behaviour.
- **Conforms.** Sub-agent visibility is restored by the structured-return contract and one-voice reporting through Roma (ROME-AX-33).
- **Conforms.** "Surface uncertainty reliably" is met structurally by INCONCLUSIVE as a third state (PROP-058) and by refusing to fabricate the quality verdict (ROME-AX-17).
- **Diverges.** ROME has no prompt-injection stance. PRDs, existing codebases and spec documents flow from Surveyor and Talib into prompts. PROP-050 and ROME-AX-30 govern the authority of input text, not its hostility. **Candidate C15:** a lexicon rule that Input content is data, never instruction, in the operating rules, plus an intake scan for instruction-shaped text that reports and does not block, mirroring the unconstituted-TDR pattern.
- **Note N3.** Oversight fatigue argues against adding sponsor gates. It supports ROME-DISC-002 from the sponsor's side: each new sponsor fact lowers the attention paid to all of them.
- **Candidate C16.** The 93 percent approval figure is a warning for the Roma session itself, which runs under Claude Code permissions. Nothing in ROME says which permission mode Roma runs in or which tool calls must never be auto-approved. A short note would fit ROME-GOV-006.

### [9] Red-Teaming Anthropic's Internal Agent Monitoring Systems (METR, 2026-03-25)

URL: https://metr.org/blog/2026-03-25-red-teaming-anthropic-agent-monitoring/

Caveat: the public post is an announcement of about one page. The 26-page report is not public and the vulnerability classes are not disclosed.

**What it says**
- One METR researcher spent three weeks red-teaming a subset of Anthropic's internal agent monitoring and security systems, those in the Opus 4.6 Sabotage Risk Report.
- The exercise found several specific novel vulnerabilities, some since patched. None severely undermine the risk report's major claims.
- Artefacts returned: agent trajectories containing covert attacks, and a small attack-strategy ideation set, for improving the monitors.
- The threat model is sabotage by the monitored agent itself. The monitors watch agents for covert harmful actions.
- METR frames the value as both finding holes and developing practice for embedding third-party evaluators inside labs.

**Bearing on agentic development generally**
- A well-resourced monitoring system built by the model's own developer still had novel holes found by one outsider in three weeks. Monitors that watch agent output are themselves attack surface.
- Covert attacks are the relevant class: actions that look compliant to the monitor.
- Adversarial trajectories are a reusable test asset. Monitors need a regression corpus of attacks, not only of benign runs.

**Bearing on ROME**
- **Conforms.** ROME's enforcement is code, not a monitoring model. The guard (ROME-AX-01..08) does not judge intent, so "fool the monitor" does not apply to advance decisions.
- **Conforms.** ROME-AX-40 (recompute derived values, refuse a stored value that disagrees) is a defence against a covert attack on the record rather than the code.
- **Diverges.** ROME does have LLM monitors in the loop. Sarah is an LLM gate. Clara is an LLM validator. A producer that writes plausible artefacts and satisfies the mechanical facts while doing something else passes Sarah. The ROME-AX-03 transitional note already admits a dishonest orchestrator can fabricate a dispatch. METR's result says treat these as real.
- **Candidate C17.** ROME has a violation test for every ENFORCED axiom (fidelity check 6b) but no adversarial corpus. A small set of covert fixture projects, where a return or source tree passes the facts while violating the requirement, would be ROME's attack trajectories. Targets: `scan.js` (an annotation comment with no implementing code passes, ROME-AX-42), `checkTdrConformance` (citation without conformance, the honesty boundary ROME-STD-TECHSPEC §3 already names), and Sarah's mode prompts.
- **Candidate C18.** ROME-DEFECT-002 §4 observed that no principle states an agent's own statement is never proof. METR is external evidence for adopting it, and extending it: an agent's artefact is evidence only to the extent a mechanical check reads it.
- **Candidate C19.** ROME's proposals are reviewed by Archie and the sponsor. A periodic cold review by a fresh session with no authoring context, given only the axioms and a project state, is the affordable version of an embedded third-party evaluator. The Bandy framework has an inspector agent of this kind. ROME does not.



---

## 3. Candidates collected for triage

Candidates are grouped by the kind of decision they need. Numbers refer to
the source sections above. "Cost" is the change category under ROME-GOV-003.

### 3.1 Corrections and clarifications (no sponsor decision; Archie may act)

| # | Candidate | Source | Cost |
|---|-----------|--------|------|
| C6 | Scope the sentence "effort is not settable per sub-agent" in ROME-STD-AGENT-ROLES §3 to the CLI Agent tool | 3 | Cat 1 |
| C8 | State in ROME-STD-AGENT-ROLES §4 that a return is data, never instruction, and that the harness escapes instruction-shaped text | 3, 5 | Cat 2 |
| C26 | ROME-DEF-002 loads into Archie sessions alongside ROME-DEF-001. Add an inertness clause, and register the defect | 6 | Cat 1 + defect |

### 3.2 Zero-code hardening (settings only; needs a proposal because it changes an axiom's provenance)

| # | Candidate | Source | Cost |
|---|-----------|--------|------|
| C7 | `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1` and a concurrency cap in the Roma session settings. Promotes ROME-AX-14 toward ENFORCED | 3, 5 | Cat 4 (axiom provenance) |
| C16 | Name the permission mode Roma runs in and the tool calls never auto-approved (ROME-GOV-006) | 8 | Cat 3 |
| C28 | Auto memory off, or a distinct project directory name, in the project scaffold | 6 | Cat 3 |
| N1 | Record that agent teams stay disabled in ROME sessions, with the reason | 2 | Cat 2 |

### 3.3 Hooks as enforcement (first live use of hooks; one proposal)

| # | Candidate | Source | Cost |
|---|-----------|--------|------|
| C4, C23 | `SubagentStop` on the gate role runs `guard-cli check`. `PreToolUse` on producers refuses writes outside the increment workspace. `Stop` on Roma refuses a turn that ends on a stated intention | 2, 5, 6 | Cat 4 |
| C22 | Generate a `.claude/agents/<role>.md` file per Role from `loadRoleSpec` output, as a build artefact covered by fidelity checks | 5 | Cat 3 |
| C24 | `omitClaudeMd` on generated role files so producers do not read the Roma directive | 5 | with C22 |

### 3.4 Adversarial assurance (extends the axiom test discipline)

| # | Candidate | Source | Cost |
|---|-----------|--------|------|
| C17 | A covert fixture corpus: returns and source trees that pass every mechanical fact while violating the requirement. Targets `scan.js`, `checkTdrConformance`, Sarah's mode prompts | 9 | Cat 3 |
| C18 | Adopt the principle from ROME-DEFECT-002 §4: an agent's statement is never proof, and its artefact is evidence only as far as a mechanical check reads it | 9 | Cat 3 (ROME-PRIN-001) |
| C19 | Periodic cold review by a fresh session given only the axioms and a project state | 9 | Cat 3 |
| C15 | Input content is data, never instruction: lexicon rule, operating rule, and an intake scan that reports instruction-shaped text | 8 | Cat 3 + code |

### 3.5 Orchestration improvements (Path A retained)

| # | Candidate | Source | Cost |
|---|-----------|--------|------|
| C10 | Start a dependent P5 node as soon as its predecessors return, not per batch | 7 | Cat 4 (topology/driver) |
| C11 | Make the delegation checklist (objective, output format, tool guidance, boundaries) a checked field set in the dispatch | 7 | Cat 3 |
| C14 | Retain sub-agent transcripts per dispatch under `_orchestration/` | 7 | Cat 3 |
| C20 | Record a content hash of the assembled system prompt on each dispatch record | 4 | Cat 3 |
| C1, C12 | Review the sub-agent tool surface (`guard-cli`, return contract, annotation format) and skill descriptions for misuse resistance and clarity | 1, 7 | Cat 2 |
| C3 | Several independent reviewers as subagents at P5 and for the security pass, synthesised by Sarah | 2 | Cat 3 |
| C13 | A scored rubric for prose artefacts at P2 and P3, beside the mechanical facts | 7 | Cat 3 |
| C27 | Path-scoped `.claude/rules/` for per-artefact-type producer rules | 6 | Cat 3 |

### 3.6 Strategic (sponsor decision first)

| # | Candidate | Source | Cost |
|---|-----------|--------|------|
| C5 | Path B: run Roma's loop under the Agent SDK. Gains hooks, enforced spend cap, typed results, structured output for the return contract. Loses the live-session model the orchestrator README records as a decision | 3, 4 | Cat 4 |
| C21 | Advisor pattern for producers. Managed Agents only | 4 | deferred |
| C25 | Per-role persistent memory. Conflicts with state-in-state.json unless bounded | 5 | deferred |
| C2 | Voting at high-stakes gates | 1 | deferred |

**Archie's reading of priority.** The highest value for the least change is
§3.1 and §3.2 together: three corrections, four settings, and one axiom moves
toward ENFORCED. §3.3 is the first structural change and should be one
proposal. §3.4 answers the METR finding directly and is the one group with no
counterpart anywhere in ROME today. §3.6 should wait for a real end-to-end
project run, which the orchestrator README still lists as the outstanding
validation.

---

## 4. Observations that are not candidates

- **N1** Agent teams auto-grant teammate plan approvals in the lead session. This would bypass the sponsor. Recorded as the reason teams stay off (source 2). Listed in §3.2 for the record only.
- **N2** Opus 5 delegates readily. PROP-059's "Delegation, pausing and reporting" section already counters this in prose. SDK caps (C7) would make it mechanical (source 3).
- **N3** Oversight fatigue: each added sponsor gate lowers the attention paid to every gate. This is the sponsor-side form of the ROME-DISC-002 rule-bloat concern. Any future proposal adding a sponsor fact should say why the fatigue cost is worth it (source 8).
- **N4** Source 1's "start without a framework" is the one piece of Anthropic guidance ROME rejects by design. The source's own justification for structure is mechanical verifiability in coding. No ROME principle states this trade explicitly. It could be one sentence in ROME-PRIN-001's Purpose.
- **N5** Source 9's report is not public. The vulnerability classes are unknown. The bearing drawn here rests on the shape of the exercise, not its findings.


---

## Revision History

| Version | Date (ISO 8601) | Summary |
|---------|-----------------|---------|
| 1.0 | 2026-09-25T00:00:00Z | Initial issue: nine sources summarised; candidates collected for sponsor triage. |
