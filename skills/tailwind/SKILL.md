---
name: tailwind
description: Tailwind CSS 4.1: v4 engine, @import, tokens, mobile-first, TailAdmin. Use for Tailwind styling.
compatibility: coding-agent
---

# Tailwind CSS 4.1

Latest 2026-11: **Tailwind 4.1** (v4.0+ uses CSS `@import "tailwindcss"` engine, no `tailwind.config.js` required), **TailAdmin** tokens.

## Quick patterns

v4 entry (`app.css`):

```css
@import "tailwindcss";
@theme { --color-brand: #3b82f6; }
```

Usage:

```html
<button class="w-full sm:w-auto rounded-lg bg-brand px-4 py-2.5 text-white hover:bg-brand/90">Save</button>
```

Mobile-first + no-scroll gate:

```html
<!-- phone: cards, desktop: table -->
<div class="md:hidden space-y-3"><!-- cards --></div>
<table class="hidden md:table w-full">…</table>
```

Content detection automatic in v4 (no `content` globs); still verify dynamic `class` not purged.

## Pitfalls

- v4: `tailwind.config.js` is optional: prefer CSS `@theme`; don't mix v3 `purge` with v4.
- Conflicting utilities (`p-4` + `px-2`) on same element: last wins unpredictably.
- Touch targets ≥44px, `truncate` + `min-w-0` for long text; `print-hide` on chrome.
