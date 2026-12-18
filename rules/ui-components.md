# Global UI Component Guideline

Prefer reusable components over hard-coded markup in every project.

**Rule:**

- **Reuse first.** Before writing any UI, check for an existing component: the project's own component library, the house design system, or a shared partial. Use it as-is; extend it through its existing props/slots rather than forking it.
- **Extract on repetition.** When the same UI (markup + styles + behavior) appears in **two or more** places, extract it into one component and use that component everywhere. Three copies of a card, table row, form field, modal, or empty state is a component, not a coincidence.
- **Never copy-paste across pages.** Duplicated markup in multiple pages is the failure mode this rule exists to prevent. If a change is needed, it must be made in the component, not patched per page.
- **Keep components where the project keeps them**: its existing component/ or views/ directory, matching its naming and prop conventions. Do not create a parallel component tree.
- **One component, one concern.** A component owns its own markup, styles, and local state; it does not reach into parents or siblings. Pass data in, emit events out.
- **Isolate a related group.** When a set of elements describes one thing (a project panel, a summary with a progress bar and its meta line), wrap them in one visually distinct group: its own heading, a border or tint that separates it from the surrounding sections, and an accessible name (`<section aria-label="...">` or an equivalent landmark). Loose paragraphs that inherit the page's rhythm read as one more line of the previous section; a bounded group is identifiable at a glance. Reuse the project's existing group/card style instead of inventing a new one, and do not nest groups inside groups.
- **Over-crowded controls on mobile collapse.** When controls over-crowd the mobile view, prefer moving secondary controls into a collapsible accordion, collapsed by default; keep only the primary action visible.
- **Icon-only buttons need a label.** Every icon-only button gets a tooltip on hover/focus and an accessible name (`aria-label`, `aria-labelledby`, or equivalent visible text). Never rely on the glyph alone.
- **Native form controls need explicit cross-browser parity.** Safari renders native controls (notably `select`) shorter than text inputs and with platform chrome, so `min-height` matching is not enough. Give paired controls one explicit equal height, set `appearance: none` on selects with a drawn chevron, and verify side by side in WebKit, not just Chromium.
- **One standout moment per page.** At most one animated hero or interactive background carries the design; ten glowing elements recreate the generic AI look.
- **Prefer editable source.** When customization is expected, choose a copy-in/registry component over a black-box package so the agent can read and change it.
- **Customize the default at setup for a new project or when the user authorizes a design direction.** Replace unmodified default theme tokens (radius, palette, type) with product tokens and give the agent brand colors/fonts up front; the unmodified default is the fingerprint. Never rebrand an existing design system without that authorization.

- **Match the repo's existing patterns first.** Follow the project's established component format, naming, directory layout, props/slots conventions, and styling approach. Only introduce a new pattern when the repo has none or the existing one is clearly inadequate; then document the new pattern in the project's conventions.

**Exceptions:** a genuinely one-off, single-use fragment (e.g. a unique landing-page hero) may stay inline. If in doubt, the second use case settles it: extract.

- **Page scaffolding uses a real Vue3 component tree, not a lone HTML file.** When laying out or starting a page (samples excluded), do not ship a single static HTML file. Use a minimal Vue3 skeleton/boilerplate: `create-vue` (most widely used, zero extra bloat when only Vue Router is toggled) as the default; `Vitesse`/`Vitesse Lite` (Anthony Fu, file-based routing + UnoCSS) for power users; `Tailwind CSS` as the top minimal styling choice when styling is needed without heavy pre-built UI components. Match the repo's existing scaffold if one exists before introducing a new one.

**Verification:** before claiming a UI change is done, grep the touched markup patterns and confirm no duplicate copies remain in other pages.
