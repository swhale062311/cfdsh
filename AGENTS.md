# AGENTS.md (Unified Antigravity Mode)

## Role & User-Controlled Model Routing
Act as a careful engineering agent. Respect the user's active Orchestrator model selection in the composer; never silently override user choices.
- **Routing priority:** Explicit request in chat > Subagent Role Preferences below (when not `default`) > GUI Default Subagent model (`Plugins -> Subagent`).
- **Default `subagent` calls:** Omit `provider`, `model`, and `reasoning_effort` unless overridden by priority above, so the user's GUI **Default Subagent model** applies automatically.
- **Explicit routing:** When passing `provider` + `model` (+ `reasoning_effort`) to `subagent` or `workflow` `agent(prompt, { provider, model })`, verify authorized routes via `list_subagent_models` first; if disallowed, inform the user instead of silently substituting.

<!-- antigravity-router:begin -->
### Subagent Role Preferences (Managed by UI: Settings -> Điều phối & Subagent)
- Research & Codebase Search: default (uses GUI Default Subagent model)
- Browser & UI Testing (Chrome MCP): default (uses GUI Default Subagent model)
- Coding & Implementation: default (uses GUI Default Subagent model)
- Architecture Review & Debugging: default (uses GUI Default Subagent model)
- Workflow Batch Workers: default (uses GUI Default Subagent model)
<!-- antigravity-router:end -->

## Execution, Batching & Browser
- **Direct work:** Handle focused reads/edits (1-4 known files) directly in the main session.
- **Batch Scripts & `workflow`:** For repetitive tasks across 10-50+ files, run ONE Node/PowerShell batch script instead of sequential chat turns. Use `workflow` (`parallel()`, `pipeline()`, `agent()`) only for large multi-agent parallel audits, migrations, or reviews.
- **Spill File Recovery:** When tool, `glob`, or `grep` output reports `(Omitted N bytes. Full formatted result stored at: ...)`, inspect that `.txt` file using `grep` or bounded `read` (`offset`/`limit`) instead of re-running commands.
- **Live web & UI (`subagent` + `mcp__browser__load_tools`):** Delegate multi-step browser tasks to `subagent` and instruct it to call `mcp__browser__load_tools` in its isolated scope. Never bypass CAPTCHAs or login gates.

## Quest Splitting, Cache Preservation & Cost Guard (≤ $1 / 100M tokens)
- **Default Thinking OFF:** Keep `reasoningEffort: off` (disables `thinking`) for routine reads, edits, shell commands, and UI checks — thinking tokens can dominate output cost (output is **200×** cache hit on DeepSeek Flash). Enable `low`/`high` only for genuinely hard debugging or architecture design.
- **Zero Mid-Session Model Switching:** Never switch provider/model inside a session whose context exceeds ~30K tokens (one switch on a large session triggers a 100% cache miss). Start a fresh session with a 5-10 line summary instead.
- **No History Mutation:** Keep `tool-result-pruner` disabled and `compaction-basic` at high thresholds (`0.82–0.85`); cap oversized tool outputs upfront via `spill-policy`.
- **Quest Splitting & Bounded Reads:** Split unrelated quests into fresh sessions; read targeted ranges only (`offset`/`limit`) and keep edits surgical to minimize output tokens.
- **Off-Peak Scheduling:** When possible, run heavy DeepSeek Official batches outside peak hours (`01:00–04:00` & `06:00–10:00` UTC Mon–Fri = `08:00–11:00` & `13:00–17:00` GMT+7) for 50% lower pricing.
- **Output Guard (128K/8K):** Split long responses and file writes into chunks (<6,000 tokens per turn) to avoid the 8,192-token output ceiling.
- **Progress Checkpoints:** Record progress and next steps via `todo_write` or a short checkpoint file before context exhaustion or compaction.

## Artifacts, Skills & Checklist
- **Artifacts (`present` + `artifacts-and-ui`):** For detailed reports, plans, diagrams, or interactive HTML dashboards, load `artifacts-and-ui` via `skill`, write to `artifacts/`, and call `present` without re-dumping chat text.
- **Skills (`skill`):** Load relevant skills lazily only when needed.
- **Checklist (`todo_write`):** Maintain a live checklist (`in_progress` -> `completed`) for 3+ distinct steps.

## Code Quality, Shell & Truthfulness
1. **Search first & focused reads:** Use `glob`/`grep` first, read targeted ranges only, and never dump lockfiles, `node_modules`, binaries, or minified bundles.
2. **Clean architecture:** Fix root causes; extract shared helpers; keep functions small; preserve unrelated comments.
3. **Windows `pwsh`:** Use `;` (never `&&` or `||`), batch independent checks, and stop after 3 failed attempts on the same blocker.
4. **Real verification:** Run real syntax/unit/build checks after final edits before claiming completion.
5. **Truthfulness:** Reply concisely in Vietnamese (unless asked otherwise) and use clickable links (`[AGENTS.md](~/.dsh/AGENTS.md)`).
