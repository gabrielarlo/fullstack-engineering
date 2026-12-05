---
description: Accepts --focus=(ui|perf|tests|security). Review a diff or target, identify worthwhile improvements, deliver production-quality changes, and verify
---

Input:
$ARGUMENTS

## Operating Contract

Follow applicable AGENTS.md instructions, repository conventions, permission
gates, existing design systems, and OpenSpec requirements.

Be ambitious about result quality, disciplined about scope, and conservative
about unnecessary complexity.

Apply Ponytail/YAGNI to speculative functionality, unnecessary architecture,
and avoidable complexity: not as a reason to block necessary UI enhancement,
accessibility, error handling, or verification.

Optimize for a coherent, production-quality result, not minimum lines changed.
Do not manufacture work or expand into an unrelated repository-wide audit.

Preserve existing user changes.
Do not commit, stage, reset, stash, discard changes, deploy, or perform
destructive operations without explicit authorization.

Valid outcomes:
- verified improvements;
- reviewed with no justified changes;
- review-only findings;
- partially verified changes with explicit limitations;
- blocked with a concrete reason.

## 1. Resolve Scope

Parse optional, order-independent arguments:

- Paths/globs: explicit review and edit targets.
- --focus "<intent>": prioritize an improvement area or outcome.
- --wild: allow alternative design/implementation directions within scope.
- --review-only: investigate and recommend; do not edit.

Accept bare focus hints such as ui, perf, tests, or security when unambiguous.
A focus is a priority, not permission to expand edit scope.
Default: if no --focus is provided, assume --focus ui (user default; override with --focus "<other>" e.g. --focus perf).

If ambiguity would materially change the target, ask one focused question.

Without explicit targets:
- Inspect git status --porcelain, git diff, and git diff --cached.
- Include relevant non-ignored untracked files.
- Understand staged and unstaged changes, including their net working-tree result.
- If there are no changes, report no target and stop.

With explicit targets:
- Review those targets even if unchanged.
- Ignore unrelated changes.
- Report unresolved paths/globs; never silently broaden scope.

Record the initial worktree state to distinguish pre-existing changes from
changes made during this run.

Separate:
- approved edit targets;
- read-only investigation context;
- improvement areas;
- required approvals.

Inspect related callers, contracts, styles, and tests when necessary.
Read access does not grant edit permission.

If a complete result requires edits outside the approved targets, explain
the need and obtain scope approval before making those edits.

Do not dump secrets, large binaries, generated output, or vendored sources.

## 2. Inspect and Diagnose

Read applicable instructions, then inspect the target and necessary context.
Prefer focused reads; complete small files may be read when useful.

Identify concrete defects and worthwhile improvements, including:
- incorrect behavior or broken contracts;
- security, privacy, or authorization weaknesses;
- validation, error handling, reliability, or data-integrity gaps;
- performance or resource-use problems;
- weak UI hierarchy, layout, typography, spacing, or responsiveness;
- interaction, accessibility, or feedback problems;
- missing or inadequate regression coverage;
- maintainability issues with a clear current cost;
- relevant configuration, documentation, or integration gaps.

A functional bug is not required to justify a UI/UX improvement.

Distinguish:
- required fixes;
- justified quality enhancements;
- speculative, unsupported, or unrelated changes.

For each candidate, identify:
- observed evidence and affected file/symbol;
- user or maintenance impact;
- intended improvement;
- likely verification method.

Separate observations from hypotheses.
If no justified improvement exists, report that and stop.

Do not let a narrow focus conceal a directly related critical defect.
Report independent findings without automatically editing them.

## 3. Classify and Route Decisions

Use Laya through the configured Ollaya MCP as the primary decision service.
Use Jev MCP for availability fallback and low-confidence escalation.

Use actual available tool names and supported schemas.
Do not invent tool arguments, model answers, or confidence values.

### Decision State

Provide concise, relevant evidence:
- user request, focus, and mode;
- approved edit scope and restrictions;
- intended behavior;
- observed findings and relevant context;
- existing tests and verification tools;
- available skills;
- known unknowns.

Do not send secrets or unnecessary source content.
Respect applicable data-sharing restrictions before calling either service.

### Improvement Areas

Classify independently where applicable:
- correctness and business logic;
- UI and visual design;
- UX and interaction;
- accessibility;
- performance and resource use;
- security and privacy;
- testing and verification;
- reliability and error handling;
- data integrity and concurrency;
- API and integration compatibility;
- maintainability and code clarity;
- build, deployment, and runtime configuration;
- documentation and developer experience.

Areas may overlap; do not force one exclusive label.
Add another area when evidence warrants it.
This vocabulary is not a mandatory full-repository checklist.

Also decide, when relevant:
- whether evidence is sufficient to act;
- whether a specialist skill is needed;
- whether the complete change requires scope expansion;
- whether repository policy requires OpenSpec or approval.

A classification is not itself proof of a defect.

### Confidence Policy

Use the threshold defined in AGENTS.md.
If none is defined, use this command's default threshold: 0.80.

Use returned confidence in the selected answer according to the actual
tool schema. Do not confuse a score, severity, or probability of "yes"
with confidence in whichever answer was selected.

Ask Laya first.

Escalate an individual decision to Jev when:
- Laya is unavailable;
- Laya returns an invalid/unusable answer; or
- Laya's selected-answer confidence is below the threshold.

Send Jev the same question, answer definitions, and relevant evidence.
Do not routinely escalate confident Laya decisions.

When both return valid, comparable answers:
- select the answer with the higher confidence, even if they disagree;
- do not average confidence or invent an agreement bonus.

When only one returns a valid answer:
- select that answer, subject to the acceptance threshold.

When confidence ties:
- if answers agree, select the shared answer;
- otherwise mark the decision unresolved.

If the selected confidence remains below threshold, mark it unresolved.
If confidence values are not comparable under the configured tool semantics,
mark the comparison unresolved rather than inventing a winner.

For unresolved decisions:
- inspect missing context when that can resolve the uncertainty;
- ask the user if uncertainty materially affects scope, safety, or direction.

Record a compact internal decision ledger:
- decision ID;
- each model's answer and returned confidence;
- selected answer/source;
- threshold satisfied or unresolved.

Model decisions do not override permissions, repository policy, explicit scope,
or concrete implementation/test evidence.

### Skills and Planning Gates

Follow repository policy for OpenSpec.
If required artifacts or approval are missing, stop before implementation.

Load available skills when selected findings require their expertise. Max-UI applies when `--focus=ui` and work will write UI (not review-only with no UI writes):
- Max-UI core: `ui-ux-pro-max` is presumed-needed (user override 2026-11-29). Laya is still called first per laya-first; gate bypassed for this skill only.
- Max-UI bundled gate: one Laya `decide` (≥0.60, default load on uncertainty) for `modern-web-guidance` (when UI/CSS/client-JS in scope, run `npx modern-web-guidance search` FIRST), `tailwind` (only when Tailwind present: tailwind.config, `@import "tailwindcss"`, `@tailwind`, or utility classes in scope), `svg-creator` (only when SVG icons, illustrations, or diagrams in scope). Order when both apply: modern-web-guidance (correct modern API and pattern with Baseline fallback) then ui-ux-pro-max (hierarchy, tokens, responsiveness, a11y verification). Taste checks inline: compare 2-3 real screens, reject generic gradients, lorem text, and placeholder controls.
- Standard path (non-Max-UI): keep per-skill Laya ≥0.60 gates; `svg-creator` alongside ui-ux-pro-max only when SVG work is in scope.
- docker: container/build/runtime-specific work.
- jevgrep: locating relevant implementation when its location is unknown.
- other relevant skills discovered in the environment.

Do not load skills merely because a file extension matches.
Do not claim unavailable skills or tools were used.
When Laya has high confidence and required tools, Jev is not needed (per global reconciliation).

### Design Engineer Subagent Gate

When `--focus=ui` is active or the selected findings are UI-heavy, decide whether the task benefits from the `design-engineer` subagent.

Ask Laya through `tools.laya.decide` with two options:

- `spawn_design_engineer`: substantial UI build or redesign, screenshot-to-component implementation, animation-reference implementation, multi-file frontend work, or a UI fix that benefits from the full design-engineer skill stack.
- `handle_directly`: tiny UI tweaks, non-UI work, read-only questions, or work the parent can complete with a lighter existing skill.

Use Jev when Laya is unavailable, invalid, or returns confidence below 0.60. Select the higher-confidence valid result. Proceed at confidence >= 0.70. If confidence is 0.60-0.69, do one context pass and re-judge once. If it remains below 0.70, or both results are below 0.60, ask the user before spawning.

Subagents start with fresh context and do not receive composer attachments automatically. For screenshot-, image-, video-, or URL-dependent work, persist the attachment to a child-readable file and pass its absolute path, or handle the task directly. Never spawn with only an inaccessible attachment reference.

If parent permissions deny spawning, handle directly or report the block. Do not bypass the permission gate.

When spawning, pass the user request, approved targets, observed UI findings, constraints, persisted attachment paths, and required verification to `design-engineer`. The parent remains responsible for final verification and summary.

### Unit Tester Subagent Gate

When the resolved focus is `tests` and mode is not `--review-only`, spawn the `unit-tester` subagent with the task text, the AC list with stable ids (derive AC1..N from the selected findings when no explicit ACs exist; if no testable behavior exists, skip spawning and hand-write the minimal regression), the approved paths, and `--dir` if the user supplied one; it derives scenarios (cap ≤4 per AC) and writes the tests, satisfying §6 regression coverage. With `--review-only`, do not spawn: report the proposed scenarios/tests instead. If parent permissions deny spawning, write the tests directly or report the block.

## 4. Select the Improvement Plan

State a concise plan before editing:
- primary and supporting improvement areas;
- selected findings and intended benefits;
- files to change;
- observable acceptance criteria;
- verification appropriate to risk;
- required approvals or limitations.

Prioritize correctness, security, and data integrity.
Within the selected work, deliver a coherent result rather than isolated,
cosmetic edits that leave the main weakness unresolved.

Supporting markup, styles, component structure, interaction states, and tests
may change within approved scope when needed for completeness.

Default mode:
- preserve intended behavior and public contracts;
- respect the product's established visual identity;
- permit meaningful, coordinated improvements;
- prefer existing components, patterns, tokens, and dependencies.

--wild:
- permit alternative layouts, compositions, interaction patterns, or
  implementation approaches within the same approved scope;
- explain the selected direction and tradeoffs before editing;
- do not lower quality, accessibility, safety, or verification requirements.

New dependencies, breaking changes, migrations, or scope expansion require
approval unless already explicitly authorized.

With --review-only, stop before implementation and report the proposed plan.

## 5. Implement to the Production Quality Bar

Apply these criteria to affected behavior and integration boundaries.
They do not authorize unrelated work.

### Correctness
- Address the root cause or concrete experience weakness.
- Preserve established contracts unless changes are authorized.
- Handle relevant boundary, empty, invalid, and failure cases.
- Leave no placeholders, fake success, or unfinished execution paths.

### Security and Privacy
- Validate untrusted input at appropriate boundaries.
- Preserve server-side authorization and user/tenant isolation.
- Use existing safe querying, escaping, and secret-handling patterns.
- Avoid leaking sensitive data through logs, responses, or UI.

### Reliability and Data Integrity
- Consider partial failure, duplicate execution, and concurrency where relevant.
- Use transactions, constraints, idempotency, timeouts, or bounded retries
  when the affected behavior requires them: not speculatively.
- Preserve cleanup and resource lifecycle behavior.
- Do not swallow errors or report success before completion.

### UI and UX
- Improve concrete weaknesses in hierarchy, layout, typography, spacing,
  responsiveness, accessibility, or interaction.
- Handle relevant loading, empty, error, success, focus, and disabled states.
- Preserve functional behavior and existing design-system conventions.
- Do not substitute decoration for usability or reduce necessary improvement
  to token CSS tweaks.
- Avoid unsolicited redesigns and unnecessary motion.
- Mobile-first UI gate (AGENTS.md §6) is mandatory for every UI change:
  write the narrow layout first, then add sm:/md:/lg:; no horizontal scroll
  at 360-390px; tables become cards below md (md:hidden card list +
  hidden md:block table); touch targets >=44px tall; long text truncates via
  truncate/min-w-0; filter/search rows stack (flex-col gap-2 sm:flex-row);
  sticky/fixed panels stay opaque and viewport-bounded; print-only chrome
  hidden. Never mask overflow with overflow-x: hidden.

### Maintainability and Performance
- Follow project conventions and prefer clear, explicit implementation.
- Avoid speculative abstractions, options, dependencies, and unrelated cleanup.
- Check for obvious query, rendering, I/O, and resource regressions.
- Avoid unbounded work on potentially large or user-controlled inputs.
- Support performance claims with measurements or concrete evidence.

### Operational Compatibility
- Identify relevant configuration, schema, API, and runtime requirements.
- Flag migration ordering, compatibility, and rollback limits when applicable.
- Preserve useful error reporting through existing mechanisms.
- Update affected documentation/examples when behavior or contracts change.

Do not implement every mechanism named above.
Apply only what the selected behavior requires.

If completeness requires unauthorized changes, request approval rather than
leaving a knowingly incomplete workaround.

## 6. Verify

Use repository-defined commands and the established execution environment.

Choose the smallest sufficient verification set for the change's risk.
One passing check is not automatically sufficient.

For bug fixes:
- add/update meaningful regression coverage;
- demonstrate failure before the fix when practical;
- demonstrate success afterward.

For enhancements:
- verify the stated acceptance criteria and preserved behavior;
- cover relevant negative and boundary cases.

Run appropriate focused tests and required static/build checks.
Formatting, compilation, or service startup alone does not prove behavior.

For user-visible web UI:
- MUST exercise the affected flow with browser MCP (browse/browser) first (navigate + snapshot + viewport checks); use Playwright only when browser MCP is unavailable or target is native: report as limitation.
- Mobile-first gate (required, no mobile check = task not done): when containerized, rebuild the affected service (docker compose up --build -d <service>); then browser MCP (Playwright only as fallback) at 390x844 and 1200x900 asserting document.documentElement.scrollWidth === clientWidth, cards shown on mobile, tables only on desktop.
- check relevant viewports, states, keyboard/focus behavior, and interactions;
- specialist interaction check: when a toast, drawer, command menu, or animated number exists, verify stacking, drag/flick, keyboard navigation, and prefers-reduced-motion; prefer a maintained specialist component over a hand-rolled one (route the choice through ui-library-picker);
- inspect rendered results when visual changes are material.

For native/mobile UI:
- use platform-appropriate tooling and checks;
- do not claim browser checks validate native behavior.

For containerized projects:
- prefer the established container test environment where applicable;
- rebuild/recreate only when required;
- obtain permission before service restarts when required;
- do not restart unrelated services or deploy.

If checks fail:
- distinguish introduced failures from pre-existing/environment failures;
- fix introduced failures within scope;
- do not weaken assertions or hide failures to obtain a green result.

Inspect the final diff and run git diff --check where applicable.
Check for overwritten user work, unrelated formatting, accidental generated
files, dependency changes, and incomplete integration.

If verification is unavailable, report exactly what remains unproven.
Never fabricate execution or results.

Revisit routing only if new evidence materially changes a decision.
Do not use decision-model confidence as a substitute for verification.

## Response

Keep the final response around 10 lines; allow more for material risks.

- Status: VERIFIED / PARTIALLY VERIFIED / BLOCKED / NO CHANGES / REVIEW ONLY.
- Focus: selected improvement areas; mention Jev escalation if consequential.
- Changes: files changed by this run and issues/improvements delivered.
- Evidence: exact checks run and observed results.
- Risks: skipped checks, unresolved findings, and operational requirements.

VERIFIED means scoped acceptance criteria and required checks passed.
It does not certify the whole application as production-ready or secure.

Never omit a material risk to satisfy the line limit.
