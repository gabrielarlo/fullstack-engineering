---
name: ui-ux-pro-max
description: Review and improve UI layout, visual hierarchy, interaction, accessibility, and responsive behavior for web, mobile, and desktop. Use for concrete UI/UX weaknesses, requested polish, or design work; preserve existing design systems unless a new direction is authorized.
compatibility: coding-agent
---

# UI/UX Improvement

Deliver coherent, production-quality interfaces within the calling task's scope.

Meaningful enhancement is allowed even when no functional bug exists.
Optimize for usability, clarity, consistency, and polish: not minimum diff size.

## 1. Operating Contract

- Follow repository instructions, the calling workflow, and permission gates.
- Preserve existing user work and intended functional behavior.
- Respect the approved edit scope; related files may be inspected without
  automatically becoming editable.
- Apply Ponytail/YAGNI to unnecessary complexity and speculative functionality,
  not to necessary polish, accessibility, or complete interaction states.
- Prefer existing components, design tokens, fonts, icons, and dependencies.
- Do not add dependencies or generate design-system files without authorization.
- Treat local search results as guidance, not authority over project requirements.
- Distinguish web, mobile web, native mobile, and desktop before applying guidance.
- Treat numeric design heuristics as contextual defaults, not universal
  compliance requirements.

For an existing product:
- improve its current design language before proposing a different one;
- use nearby well-executed screens/components as evidence of conventions;
- avoid unrelated redesigns.

For a new page or explicitly authorized redesign:
- establish a coherent direction before implementation;
- explain major departures and their tradeoffs.

This skill provides UI/UX expertise.
The calling workflow owns scope, Laya/Jev routing, approvals, and final status.
When SVG icons, logos, illustrations, or diagrams are needed for the UI, suggest/loading svg-creator skill alongside this skill.

## 2. Inspect Before Designing

Inspect:
- the target interface and relevant implementation;
- existing design-system documentation and shared components;
- representative nearby screens;
- available screenshots or rendered states;
- relevant interaction tests.

Identify the platform, users, primary task, and constraints.
Separate observed weaknesses from assumptions.

When rendered access is unavailable, state the limitation.
Do not claim visual problems or improvements were observed in a browser/device
when only source inspection was performed.

For each selected improvement, define:
- the current weakness;
- the intended user benefit;
- the relevant states/viewports;
- how the result will be verified.

A label such as "modern" or "premium" is not a sufficient acceptance criterion.

## 3. Review Priorities

Use the following default order.
Adjust when the task or evidence makes another issue more consequential.

### 1. Accessibility and Input
Domains: ux

Review:
- semantic structure, accessible names, labels, and associations;
- keyboard access, visible focus, and sensible focus movement;
- readable contrast and alternatives to color-only meaning;
- touch-target size and separation appropriate to the platform;
- reduced-motion preferences and assistive-technology behavior.

Avoid:
- hover-only essential actions;
- inaccessible custom controls;
- hidden focus indicators;
- assuming one target-size rule establishes compliance.

### 2. Task Flow, Navigation, and Feedback
Domains: ux

Review:
- clear primary actions and predictable navigation;
- relevant loading, empty, error, success, and disabled states;
- feedback for asynchronous actions;
- recovery from errors;
- duplicate-action prevention where harmful.

Avoid:
- fake success or silently swallowed errors;
- ambiguous actions and unexpected navigation;
- disabled controls without understandable context.

### 3. Layout and Responsiveness
Domains: ux

Review:
- hierarchy, grouping, alignment, spacing, and content order;
- relevant viewport sizes and content lengths;
- overflow, wrapping, safe areas, and zoom behavior;
- intentional handling of dense content.

Avoid:
- accidental horizontal overflow;
- fixed dimensions that break supported layouts;
- hiding essential content to make screenshots look cleaner.

Intentional scrolling regions may be appropriate for relevant content.

### 4. Forms and Validation
Domains: ux

Review:
- visible labels and appropriate input types;
- required/optional cues and useful helper text;
- field-level errors and form-level summaries when appropriate;
- pending/submitting behavior and recovery;
- preservation of entered data after errors.

Avoid:
- placeholder-only labeling;
- client-only security assumptions;
- generic errors that do not help users recover.

### 5. Visual Style and Consistency
Domains: style, product

Review:
- product-appropriate styling;
- visual hierarchy and component consistency;
- icon family, stroke/weight, and alignment;
- consistent surface, border, radius, and elevation usage.

Prefer the existing icon system.
Do not introduce emoji as replacement UI icons unless explicitly required
by the product's established design language.

Avoid:
- random stylistic mixing;
- new component variants without a current need;
- decoration that competes with the primary task.

### 6. Typography and Color
Domains: typography, color

Review:
- readable type scale, line height, and line length;
- clear heading/body/supporting-text hierarchy;
- semantic color usage and existing tokens;
- supported light/dark themes and relevant states.

Avoid:
- arbitrary raw values where project tokens already exist;
- low-contrast secondary text;
- unnecessary font changes or downloads.

### 7. Data Display and Charts
Domains: chart

Review:
- suitable representation for the user's question;
- units, labels, legends, and contextual explanation;
- empty, loading, error, and large-data states;
- accessible alternatives to color-only encoding;
- keyboard/touch access where interaction is required.

Avoid:
- decorative charts without informational value;
- misleading scales or unexplained aggregation;
- essential information available only on hover.

### 8. Motion and Transitions
Domains: ux, gsap

Review:
- whether motion communicates state, relationship, or continuity;
- interruption and repeated interaction behavior;
- reduced-motion handling;
- rendering cost and platform fit.

Prefer existing motion patterns.
Do not add animation simply to make the result appear more polished.

Immediate state changes may be appropriate.
Choose timing and animation properties according to the interaction rather
than applying blanket rules.

## 4. Local Reference Search

Use the existing local search implementation only after confirming its
documented entry point, working directory, runtime, and supported arguments.

Discover these from the skill's bundled documentation or files.
Do not guess executable paths, scripts, or flags.

Known search modes described by this skill:
- --design-system: new-page or system-wide visual direction.
- --domain: a targeted design concern.
- --stack: implementation guidance for a known stack.

Optional direction controls, if supported by the local implementation:
- --style;
- --motion;
- --density.

Verify support before using any option.
Determine whether a command only returns results or also writes files.
Obtain authorization before using a mode that persists artifacts.

### Query Contract

Build a query around:
- one dominant intent;
- 2–5 meaningful terms;
- one useful product, platform, or interaction constraint.

Choose the narrowest useful search:
- targeted component concern → explicit domain;
- known implementation concern → stack;
- new page or authorized broad direction → design-system mode.

Verify:
- returned domain/category;
- top result identity;
- fit with the product, platform, and existing design language.

Retry once with a narrower query if results are empty or off-topic.
Do not repeatedly search without changing an implementation decision.

If the tool/dataset is unavailable:
- disclose the limitation;
- use available references and project conventions;
- never claim a local search was performed.

## 5. Progressive Reference Loading

Read references on demand rather than loading all material by default.

- references/quick-reference.md:
  Detailed category guidance and rationale.
- references/pro-rules.md:
  Additional polish rules and its native/mobile delivery checklist.

Check that referenced files exist.
Do not invent their contents.

For web/desktop work:
- apply relevant common guidance;
- do not present the native/mobile checklist as complete platform coverage;
- supplement with repository-specific requirements and the checks below.

## 6. Existing Design-System Retrieval

Locate the project's actual design-system directory.
Do not assume a path containing an undefined or empty project segment.

If present:
1. Read the relevant MASTER.md.
2. Read an applicable pages/<page>.md override.
3. Apply explicit page overrides to the relevant rules.
4. Use master rules for everything not overridden.

If no documented system exists:
- infer conventions from existing components and representative screens;
- avoid inventing a new system for a small enhancement.

Generate or persist design-system documentation only when requested.
Use the project's established directory and naming conventions.

## 7. Enhancement Depth

Default mode:
- preserve product identity and intended behavior;
- make coordinated changes when needed for a complete improvement;
- allow markup, styles, composition, and interaction-state changes within scope;
- prefer established components and tokens.

Do not reduce a structural or interaction weakness to superficial CSS changes.

When the calling task authorizes --wild or a redesign:
- explore alternative composition, hierarchy, or interaction patterns;
- explain the chosen direction and tradeoffs;
- retain accessibility, functional completeness, and verification requirements.

Neither mode authorizes unrelated features, dependency changes, or scope expansion.

## 8. Implementation Quality

Where relevant:
- handle real content lengths rather than only ideal sample text;
- preserve localization and formatting conventions;
- preserve business logic and data contracts;
- handle missing images/data and relevant loading/error states;
- keep interactive states visually and behaviorally consistent;
- avoid layout shifts and obvious rendering regressions;
- ensure visual polish does not obscure actionable feedback.

Use actual project assets and supported APIs.
Do not fabricate backend functionality to make the interface look complete.

If the desired UX requires a backend or shared-component change outside scope,
report the dependency and request approval through the calling workflow.

## 9. Verification and Delivery

Before delivery:
- inspect the resulting diff for unrelated changes;
- run applicable component, integration, static, and build checks;
- exercise the primary interaction and relevant failure states;
- inspect rendered UI when tools are available;
- check relevant viewport sizes and content extremes;
- check keyboard/focus behavior and relevant accessibility requirements;
- verify supported themes when affected.

For web:
- use available browser tooling;
- use Playwright when available and appropriate;
- inspect screenshots/rendered states for material visual changes.

For native/mobile:
- read the relevant pro-rules.md guidance;
- use platform-appropriate simulator/device tooling when available;
- check relevant safe-area, keyboard, navigation, and touch behavior.

Automated accessibility checks do not replace all manual interaction checks.
Screenshots alone do not prove functional correctness.

If verification cannot run:
- report exactly what was checked;
- identify what remains unverified;
- do not claim full visual or interaction verification.

Return to the calling workflow:
- improvements delivered and their intended benefits;
- affected files;
- observed verification results;
- remaining limitations or required approvals.

Follow the calling workflow's final response format.

## Animation resources (check before building from scratch)

When motion/animation is requested, prefer ready-made assets and runtimes before hand-coding:

Ready-made free web animations:
- Rive Marketplace (rive.app/marketplace): free .riv files, many CC BY 4.0; inspect state machines, remix in editor.
- LottieFiles (lottiefiles.com/free-animations): 200k+ free JSON/.lottie assets; dotLottie player supports basic state machines.
- useAnimations (useanimations.com): MIT-licensed UI micro-interactions (loaders, checkmarks, toggles, menus, buttons).
- Lordicon (lordicon.com): animated UI icons reacting to hover/click/morph; free tier with attribution.

Create-your-own alternatives to Rive:
- ExodeUI (exodeui.com): visual editor with state machines, springs, node logic; exports open .exode JSON; free Community plan, no watermarks.
- Lottie Creator + dotLottie: visual timeline state machines; run via MIT-licensed @dotlottie/player-component.
- Glaxnimate (glaxnimate.org): 100% free/open-source (GPLv3) desktop vector animation; exports Lottie JSON and animated SVG.
- Spline (spline.design): interactive 3D web animations with states, hover/click, scroll; free plan embeds.

Rule: check these sources first; only build custom motion if no suitable asset exists. Respect each asset's license (attribution, commercial use).
