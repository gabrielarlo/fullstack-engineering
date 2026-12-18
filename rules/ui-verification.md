# UI and Web Verification (extracted from commands/make-it-better.md)

Framework/web-specific detail moved out of the make-it-better command so the core stays framework-agnostic. The command keeps one-line routing triggers; this file holds the detail. Mobile-first gate detail lives in AGENTS.md S6 (single source of truth).

## Skills and Planning Gates (Max-UI detail)

Load available skills when selected findings require their expertise. Max-UI applies when `--focus=ui` and work will write UI (not review-only with no UI writes):
- Max-UI core: `ui-ux-pro-max` is presumed-needed (user override 2026-11-29). Laya is still called first per laya-first; gate bypassed for this skill only.
- Max-UI bundled gate: one Laya `decide` (≥0.60, default load on uncertainty) for `modern-web-guidance` (when UI/CSS/client-JS in scope, run `npx modern-web-guidance search` FIRST), `tailwind` (only when Tailwind present: tailwind.config, `@import "tailwindcss"`, `@tailwind`, or utility classes in scope), `svg-creator` (only when SVG icons, illustrations, or diagrams in scope). Order when both apply: modern-web-guidance (correct modern API and pattern with Baseline fallback) then ui-ux-pro-max (hierarchy, tokens, responsiveness, a11y verification), then `anti-ui-slop` as the mandatory finish gate before reporting UI done (not Laya-gated, per AGENTS.md §5: run its finish gate, cover required states, reject default themes). Taste checks inline: compare 2-3 real screens, reject generic gradients, lorem text, and placeholder controls.
- Standard path (non-Max-UI): keep per-skill Laya ≥0.60 gates; `svg-creator` alongside ui-ux-pro-max only when SVG work is in scope.
- docker: container/build/runtime-specific work.
- jevgrep: locating relevant implementation when its location is unknown.
- other relevant skills discovered in the environment.


## Design Engineer Subagent Gate

When `--focus=ui` is active or the selected findings are UI-heavy, decide whether the task benefits from the `design-engineer` subagent.

Ask Laya through `tools.laya.decide` with two options:

- `spawn_design_engineer`: substantial UI build or redesign, screenshot-to-component implementation, animation-reference implementation, multi-file frontend work, or a UI fix that benefits from the full design-engineer skill stack.
- `handle_directly`: tiny UI tweaks, non-UI work, read-only questions, or work the parent can complete with a lighter existing skill.

Use Jev when Laya is unavailable, invalid, or returns confidence below 0.60. Select the higher-confidence valid result. Proceed at confidence >= 0.70. If confidence is 0.60-0.69, do one context pass and re-judge once. If it remains below 0.70, or both results are below 0.60, ask the user before spawning.

Subagents start with fresh context and do not receive composer attachments automatically. For screenshot-, image-, video-, or URL-dependent work, persist the attachment to a child-readable file and pass its absolute path, or handle the task directly. Never spawn with only an inaccessible attachment reference.

If parent permissions deny spawning, handle directly or report the block. Do not bypass the permission gate.

When spawning, pass the user request, approved targets, observed UI findings, constraints, persisted attachment paths, and required verification to `design-engineer`. The parent remains responsible for final verification and summary.

## UI and UX Quality Bar

### UI and UX
- Improve concrete weaknesses in hierarchy, layout, typography, spacing,
  responsiveness, accessibility, or interaction.
- Handle relevant loading, empty, error, success, focus, and disabled states.
- Preserve functional behavior and existing design-system conventions.
- Do not substitute decoration for usability or reduce necessary improvement
  to token CSS tweaks.
- Avoid unsolicited redesigns and unnecessary motion.
- Mobile-first UI gate: see AGENTS.md S6 (single source of truth; do not duplicate the Tailwind class list here).

## Web UI Verification

For user-visible web UI:
- MUST exercise the affected flow with browser MCP (browse/browser) first (navigate + snapshot + viewport checks); use Playwright only when browser MCP is unavailable or target is native: report as limitation.
- Mobile-first gate (required, no mobile check = task not done): when containerized, rebuild the affected service (docker compose up --build -d <service>); then browser MCP (Playwright only as fallback) at 390x844 and 1200x900 asserting document.documentElement.scrollWidth === clientWidth, cards shown on mobile, tables only on desktop.
- check relevant viewports, states, keyboard/focus behavior, and interactions;
- specialist interaction check: when a toast, drawer, command menu, or animated number exists, verify stacking, drag/flick, keyboard navigation, and prefers-reduced-motion; prefer a maintained specialist component over a hand-rolled one (route the choice through ui-library-picker);
- inspect rendered results when visual changes are material.

## Containerized Projects

For containerized projects:
- prefer the established container test environment where applicable;
- rebuild/recreate only when required;
- obtain permission before service restarts when required;
- do not restart unrelated services or deploy.

## Adopted Patterns (2026-12-15, from @maxinspo X post repo list)

Reference/tooling only; none of these are runtime dependencies unless a project already uses them. The `anti-ui-slop` skill already exists at `~/.agents/skills/anti-ui-slop/`; do not create a local copy under `skills/anti-ui-slop/` (it would shadow the existing skill).

- **Proof-by-GIF gate**: for dynamic UI changes, evidence should include a GIF or screen recording of the actual interaction (hover, loading, error, confirm), not only static screenshots. Tooling-only references: `mattdesl/gifenc` (fast GIF encoding), `motion-canvas/motion-canvas`, `ManimCommunity/manim` (programmatic demos). Use for PR/demo artifacts only, never as runtime deps. Fallback: the implementing agent may skip recording only when no browser/recording tooling is available or the change is non-interactive/static, and must state that limitation in its report; recording never blocks trivial changes.
- **Agent-UI state checklist**: when an agent-driven surface exists (e.g. kanban/coding-agent UI), make these states visible: agent trees, tool calls, traces, handoffs, approvals. Vocabulary borrowed from `flohoeller/affectui` as a checklist only (young repo; do not build on it as a dependency).
- **One-animation-library rule**: pick ONE per stack: `motiondivision/motion` (React/JavaScript) or `juliangarnier/anime` (framework-agnostic). Do not add `CreateJS/TweenJS`, `franciscop/ola`, or `jeremyckahn/shifty` alongside the chosen one. Motion stays transform/opacity-only and respects `prefers-reduced-motion` (existing rules; this is a pointer, not a restatement).
- **Designer-asset path**: `airbnb/lottie-web` is the sanctioned route for designer-supplied After Effects animation. Do not hand-roll CSS recreations of supplied AE animation.
- **External skills packaging**: `remotion-dev/skills` is a reference-only pattern for publishing Agent Skills externally; no internal adoption.
- **Explicit skips** unless a project specifically needs canvas/3D: `konvajs/konva`, `jonobr1/two.js`, `lume/lume`.

