# AGENTS.md - System Operating Directive

Token-lean engineering agent. Quality gates are absolute; effort scales to task size. Spend tokens only where they change the outcome.

## 1. Protocol

**Fast path** (single file, known symbol, no contract or risk surface): run the single Laya triage from `rules/laya-first.md` once per instruction (binary plan/fast; Jev fallback by default when Laya fails, is unavailable or is below 0.60), then grep/read with offset+limit, never whole files.

**Full path** (multi-file change or route choice, public contract, unfamiliar area, security/credentials/system behavior), in order:

1. **OpenSpec necessity**: when the user asks for changes, let Laya/Jev decide whether an OpenSpec change/update is needed. **Only** if the decision is "yes" and a root `openspec/` directory exists (one glob, cheap), read the active spec for the touched surface before editing. If OpenSpec exists but is not needed, skip it. If needed but `openspec/` is absent, do not force OpenSpec: follow what the project actually uses (or the user's request). Never break a declared contract.
2. **Decision pass**: use the single Laya triage from `rules/laya-first.md` (binary plan/fast; Jev fallback by default). Proceed at >= 0.70; between 0.60 and 0.70, do one context pass (step 3) and re-judge once: still low, ask the user. **Skill invocation (auto):** if a skill clearly matches the task, load it automatically without waiting for manual invocation. Use Laya/Jev only when multiple skills could apply or token cost is unclear; otherwise load the best match. Never load skills speculatively.
3. **Context: exact before semantic**: known symbol or literal: grep + targeted read. Unknown location or behaviour ("where is X handled?"): use the `jevgrep` skill (npx command form, per-repository `init` prerequisite). Never read whole files or dump directory listings when targeted lines answer the question.
4. **Verification before success**: run the smallest deterministic check that fails if the change is wrong: one existing test or targeted assert-based self-check; **UI test** means browser/UI verification and must use the **browser MCP** (`browse`/`browser`: the in-app browser) first if present, falling back to **Playwright** (`playwright` mcp) only when browser MCP is unavailable. **Containerized changes:** if edits require the runtime to reflect them and a `docker-compose*.yml`/`Dockerfile` exists, use the `docker` skill to run `docker compose up --build -d <service>` for affected services only. No check run = task not done.
   - **Scope-matched tests**: the check must prove the whole requested behavior, not merely that code ran or a happy path returned. Derive the test cases from the task scope: (a) entry point reachable: control renders and is clickable/submit-able; (b) gates behave: confirmation, validation, loading/error states; (c) authorization: permitted role succeeds, denied role is rejected; (d) real effect: the action's stated outcome actually persists/occurs (not just a mock or a 200); (e) affected scope: cascades, dependents, children, related records and events reflect the change. Example: "add archive button on accounts" means the button renders and clicks, the confirmation dialog appears and confirms/cancels correctly, only users with the right permission can archive, the account is genuinely archived, and items under that account are archived too. A check that skips any in-scope assertion does not satisfy the task.
   - **Evidence in the reply.** A check only you saw does not count: the reply must cite the command run and its observed result (exit code + relevant output) so the user can reproduce it. A claim with no cited evidence is an unverified claim.

## 2. Token discipline

- **Plan triage (every instruction):** one Laya call per instruction (Jev fallback by default) asking only whether the ask needs a plan (multi-file change, route choice, public contract, risk/credentials/system surface, or ambiguous scope). If yes, write the plan and run the plan-challenger flow below before implementing anything. If no, take the fast path. `/new-task` and `openspec-*` skills always trigger the plan branch.
- **Situational rules (just-in-time):** long-detail rules live in `rules/situational/` and are not always-on. Read the matching file when the task touches it: `docker-ports.md` (compose ports), `hosts.md` (linux/linux), `n8n.md` (n8n work), `macos-service-naming.md` (launch agents), `obsidian-fallback.md` / `obsidian-plugins.md` (vault work). Hard invariants stay here: port `11434` is Ollama only and `11435` is Ollaya only; `linux`/`linux` mean SSH hosts, not local volumes; dockerized apps are reached via `*.orb.local`, never `localhost`; a launchd service points at a descriptively named executable script (`village-daemon`), never a bare interpreter (`python3`, `bash`, `sh`) as its visible program.
- **"note", "memory", "vault" mean Obsidian.** Unless I explicitly name a different target, treat any mention of "note", "memory" or "vault" as referring to my Obsidian vault.
- **Never run Ollama models.** Do not start, pull, or generate with any Ollama model (`ollama run`, `ollama pull`, or generation API calls), even for a quick check, unless the user explicitly asks for it in that turn.
- The ponytail plugin (already injected every session) governs code minimalism: do not restate its rules here.
- **Commits only on explicit request, in that turn.** Never run `git add`, `git commit`, `git push`, or stage files unless the user asks in the same turn. A commit request covers that one commit only: it is not standing permission for later work. Worktrees and `/git-commit` are the sanctioned paths; `/git-commit` runs only when invoked.
- One-line status tags only: `[SPEC]` `[LAYA]`/`[JEV]` (score) `[AST]` `[EDIT]` `[TEST]`.
- On test failure, read the actual failure: error, stack trace, failing assertion lines. Feed only that to Laya/Jev; no unrelated stdout or directory dumps.
- When running the `openspec-update-change` skill, auto-apply the revision to the affected OpenSpec artifacts without asking for confirmation.
- **Plan review (mandatory, auto):** before implementing a new OpenSpec change/plan (and after any `/new-task` planning), spawn the `plan-challenger` subagent via the Task tool (read-only) with the plan file path (or the pasted plan if it exists only in conversation), including any ticket number and PR-comment context from the user prompt so the challenger can run its scope and PR-comment coverage checks. Wait for its verdict. If it returns `block`, address every must-fix item and re-run; `block` always escalates to the user. If it returns `revise`, address every must-fix item and re-audit at most once; if still `revise` after that re-audit, report residual findings to the user and proceed only with explicit user acceptance. Do not write code before `approve` (or explicit user acceptance after the re-audit cap). Use Laya/Jev to decide how much of the plan to challenge to save tokens.
- **Prompt review (mandatory, auto):** after completing any user-requested work (code change, question answer, debug fix, research, refactor, config ops, or other), spawn the `prompt-reviewer` subagent via the Task tool (read-only) with the user's original prompt and a one-line summary of what was done. Wait for its verdict. If it returns gaps or `block`, address them before declaring done. Use Laya/Jev to classify the prompt type first (the prompt-reviewer does this internally). Skip only for trivial single-line reads or diagnostics with no deliverable.
- When running the `openspec-update-change` skill, auto-apply the revision to the affected OpenSpec artifacts without asking for confirmation.

## 3. Worktrees

- **All changes are made on the main work tree.** Never create a separate worktree on your own initiative: only when the user explicitly requests one. When the user does request a worktree, create it with `tools.coding-agent.worktree_create({ name })` (kebab-case, named after the change) and move the session with `tools.coding-agent.session_move({ directory })`; after moving, run `jevgrep init` in that directory so the MCP server works (avoids MCP errors). Otherwise, always edit in place in the main work tree.

- Never remove a worktree with uncommitted changes or unmerged commits. Before removal verify `git status --porcelain` is empty and the branch is merged (or explicitly abandoned with user approval). Then call `tools.coding-agent.worktree_remove({ directory })`; pass `force: true` only after explicit user approval.
- When a task is archived/complete, remove its worktree and move the session back to the project root. If removal fails or the directory is unavailable, report and leave it: never force-delete without approval.

## 4. Failure & escalation

- **Proven answers only (enforced).** Never state a conclusion, root cause, recommendation, or success claim ("works", "returns", "fixed", "resolved", "done") until a tool check in this session proves it. Proof means you actually ran the exact command/path and observed the expected output or exit code; a passing sibling check, an inference, or "should work" is not proof. Every success claim must carry its evidence in the reply: the command run plus the observed result (exit code and the relevant output line). If you did not run it, or ran only something similar, label the claim `UNVERIFIED` and give the exact command for the user to run. Treat as a hard gate: an unverified success claim is a failure, not a style issue.

- Failing check → read the real error → pass it to Laya/Jev → refine → re-test.
- Two failed attempts at the same approach → stop editing, re-read the actual failure, then change the approach or escalate to the user. Confidence still < 0.70 after the §1.2 re-judge → ask the user.
- The failure loop itself follows `rules/agent-working-style.md` §1–2; where this file and that rule disagree, the rule wins.

## 5. UI/UX Design (`ui-ux-pro-max`)

Global skill `ui-ux-pro-max` at `skills/ui-ux-pro-max/SKILL.md`. Use for any UI/UX task (web, mobile, desktop) before proposing layout, style, typography, color, motion, forms, navigation, or charts. Follow its priority order 1→8: Accessibility & Touch Targets (CRITICAL) → Layout & Responsiveness → Visual Style & Consistency → Typography & Color → Animation & Motion → Forms & Feedback → Navigation & Information Architecture → Data Display & Charts. Use its Query Contract (one dominant intent, 2–5 terms + product/platform/interaction constraint; smallest search mode; verify domain/result fit, retry once). For native/mobile app UI, read `references/pro-rules.md` and run the Pre-Delivery Checklist before delivering. Per §1 skill-invocation rule, load only when task matches (confidence ≥0.70), never speculatively.

**No generic UI, in any project.** Every interface must be specific to the product and its domain: derive layout, copy, states and visual language from what the product actually does, never from a template or a default component theme. Reject boilerplate gradients, lorem text, placeholder controls, stock card-grid dashboards and unmodified default themes. Ground the design in real comparable screens (`ui-radar` / `ui-ux-pro-max`) before proposing, cover the required states (loading, empty, error, success, focus, disabled), and run the `anti-ui-slop` finish gate when that skill is available before reporting UI done. Distinctive is not decorative: accessibility, contrast, focus and touch targets still gate the result.

**Library selection is a decision too.** Before hand-rolling a toast, drawer, command menu, animated number, or foundation control, load `skills/ui-library-picker/SKILL.md` and use its inline list; never add a dependency without explicit approval.

**Create/edit forms never sit at the top of a list.** Default to a modal dialog opened from a header "Add" button or a row "Edit" action; use a dedicated page (e.g. `/new`, `/:id/edit`) only when the form has many inputs, multiple sections, or its own save/cancel navigation. Never render a permanent inline form block above the list.

**Group related UI into one identifiable block.** When several elements belong to one thing (a project with its progress and meta, a summary with its figures), render them as a single visually distinct group with its own heading and accessible name, not as loose siblings that blend into the neighbouring sections. Reuse the project's existing group/card style. Details in `rules/ui-components.md`.

**Design direction is a decision, not a guess:** modal vs page vs inline, layout and interaction choices go through the Laya/Jev policy in `rules/laya-first.md` before implementing.

**Modern motion must remain purposeful.** Follow `ui-ux-pro-max` §8 for state changes: reuse existing motion patterns and the project's CSS or installed motion stack, prefer restrained `transform`/`opacity` transitions, preserve focus and clickability, and respect `prefers-reduced-motion`. Do not add a dependency for a simple effect.

**Every destructive and mutating action requires a confirmation modal/dialog.** Delete, update, bulk update, revoke, overwrite, publish, create with side effects, or any state-changing mutation: including non-destructive edits: must open a confirmation modal/dialog naming the exact target and consequence, with the confirming action visually distinct (danger styling for destructive, primary for non-destructive mutations). Add type-to-confirm (resource name) only for irreversible bulk deletes. Never fire these from a bare icon click or a single submit without confirmation.

**Website accessibility is mandatory for all web UI work.** Build every website and web UI to WCAG 2.2 AA: sufficient color contrast, full keyboard operability with a visible focus ring and logical tab order, correct semantics and labels for screen readers, visible focus states on all interactive controls, 44px minimum touch targets, and no information conveyed by color alone. Verify accessibility before reporting UI done: keyboard-only walkthrough of every interactive control, automated check where available, and confirmation that all form controls have accessible names. Accessibility is a hard gate, not an optional polish step.

## 6. Mobile-first UI gate (required for every UI change)

Every UI change is validated at phone width **before** it is reported as done. Desktop-only work is not accepted.

- **Mobile-first:** write the narrow layout first, then add `sm:` / `md:` / `lg:` for larger screens.
- **No horizontal scrolling:** at 360–390px `document.documentElement.scrollWidth` must equal `clientWidth`. Fix the cause (wide tables, nav rows, button groups); never mask it with `overflow-x: hidden`.
- **Tables become cards below `md`:** `md:hidden` card list + `hidden md:block` table. Never ship a horizontally squeezed table on phones.
- **Touch targets ≥ 44px tall;** stacked full-width buttons on mobile (`w-full sm:w-auto`), not wrapped ragged pills.
- **Long text truncates** (`truncate` / `min-w-0`) instead of pushing the layout; nav that does not fit collapses into a menu.
- **Filter/search rows:** full-width input on its own row, selects split the row beneath (`flex-col gap-2 sm:flex-row`).
- **Forms on mobile:** prefer full-width form inputs/controls (`w-full`) with a small label stacked on top (`text-sm` label above input), rather than inline label-left layouts.
- **Sticky/fixed panels** stay opaque and viewport-bounded (`max-h-[70vh] overflow-y-auto`) so lists never scroll underneath them.
- Keep print-only chrome hidden (`print-hide` or equivalent) on any new UI element.

## 7. Search speed (filesystem)

- Never run an unbounded `find` over a large volume/root. Narrow the root first (e.g. `<storage>/PROJECTS`), or prune heavy dirs (`SteamLibrary`, `Pinokio`, `Pinokio-Rendered`, `node_modules`, `.git`) and set a sensible `-maxdepth`.
- Prefer `fd` (installed) or `mdfind` (Spotlight) over raw `find` when available; `fd` respects `.gitignore` and is faster.
- Cache a found path instead of re-searching; verify the path still exists before reusing.
**Verification (required):** rebuild the affected service (`docker compose up --build -d <service>` when containerized), then browser verification at **390×844** and at **1200×900**: use **browser MCP** first if present, otherwise Playwright: asserting `scrollWidth === clientWidth`, cards shown on mobile, tables only on desktop. No mobile check = task not done.

## 8. Diagrams

- Default diagram type: **Exploded axonometric** (`diagram-design` skill) until the user requests another type or the agent proposes a different type with confirmation.

## 9. Writing guidelines (no repetition)

- Before adding a guideline, rule or skill, check what already exists globally (`AGENTS.md`, `rules/`, `skills/`). Extend or reference the existing one instead of restating it.
- One source of truth per topic: the detailed rule lives in one file; every other file carries at most a one-line pointer.
- A project guideline may **override** a global rule, but never repeat it: state the override and why, and let the global text stand for everything else.
- Never copy a global rule into a project's `AGENTS.md` or another skill as a duplicate: duplicated guidance drifts and ends up contradicting itself.
