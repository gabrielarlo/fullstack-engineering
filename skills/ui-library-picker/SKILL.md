---
name: ui-library-picker
description: Picks a UI component library from a short inline list for a specific component need and explains the choice in one sentence. Use when an agent is about to hand-roll a toast, drawer, command menu, animated number, dialog, or form control, or when choosing a foundation library for a new Vue 3/Tailwind/TailAdmin project.
---

# UI Library Picker

## Purpose
Make a routing decision only: which library or existing component to use for one component need. Never regenerate a design system and never redesign a page. Hierarchy, tokens, accessibility, and verification stay with `ui-ux-pro-max`.

## Scope and gates
- Follow `laya-first.md` for this decision like any other design choice.
- Inspect the project's existing components first; reuse before choosing anything new.
- Add no dependency and install no package without explicit user approval.
- If the choice would change an existing design system, stop and ask instead.

## Inline short list
- Foundation: the project's own component library or TailAdmin first. Reka UI / shadcn-vue only when behavior primitives are missing.
- Toast, drawer, command menu, animated number: prefer a maintained specialist (Sonner-style toast, Vaul-style drawer, cmdk-style menu, NumberFlow-style number) or the project's existing wrapper. Never hand-roll stacking, drag/flick, or keyboard navigation.
- Designed and AI components: treat streaming text, approval cards, diff views, and agent screens as a state checklist, not a React import. Verify a Vue port exists before naming one.
- Delivery: prefer copy-in or registry components when customization is expected, so the agent can read and edit the source.

## Output
One line: "Use X for Y because Z". Add a short caveat when a dependency or Vue port still needs verification. Hand the choice back to the calling workflow; do not start implementing unless that workflow asks.

## Steps
1. Identify the single component need from the task.
2. Check the project's existing component library and wrappers.
3. Pick from the inline short list above and emit the one-line output.
