---
name: awesome-button
description: Give buttons the raised 3D "awesome button" look from rcaferati/vue-awesome-button using pure CSS, a face sitting on a darker edge that presses down on click. Use when styling buttons, adding press feedback, or porting the vue-awesome-button design into a non-Vue project.
---

# Awesome Button

## Purpose
Reproduce the signature mechanic of `vue-awesome-button` (https://github.com/rcaferati/vue-awesome-button) in plain HTML/CSS, keeping the host project's own palette and component conventions. The reference is a Vue 3 component, so port the design, do not add it as a dependency to a non-Vue app.

## The mechanic
- A face (the button surface) sits `--raise` pixels above a darker edge.
- On press the face translates down by `--raise` and the edge collapses, so the button looks physically pushed.
- Hover only shifts the face color or border, it does not move the face.
- The edge is the face color darkened, never an arbitrary gray.

## CSS recipe
```css
button {
  --btn-face: #fffdf7;
  --btn-edge: #d9cbb4; /* darker than the face */
  position: relative;
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--btn-face);
  color: var(--ink);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 3px 0 var(--btn-edge);
  transform: translateY(0);
  transition: transform .12s ease, box-shadow .12s ease, background-color .12s ease;
}
button:hover:not(:disabled) { background: #fff; }
button:active:not(:disabled) { transform: translateY(3px); box-shadow: 0 0 0 var(--btn-edge); }
button:disabled { opacity: .55; cursor: not-allowed; }
@media (prefers-reduced-motion: reduce) { button { transition: none; } }
```

## Rules
- Keep the host project's colors, radius and typography. The raise, the edge and the press are the parts to port, not the blue theme.
- Fill variants: tint the edge from the face color. Keep `warn`/`danger` readable: colored text on a light face, tinted edge.
- Icon-only buttons get the same raise at a smaller size, and always keep an accessible name (`aria-label` plus `title`).
- Never remove the focus ring: `:focus-visible` needs a visible outline with offset.
- Keep the pressed shift at 2 to 4px. More looks broken, less is invisible.
- Do not animate on hover beyond color and border. The reference's pointer skew needs JS, skip it unless the project already has that motion.
- Respect `prefers-reduced-motion` and keep disabled, loading and error states distinct.
- One button component or one shared rule per project, not per-page copies.

## Verify
- Touch target at least 44px tall for text buttons, icon buttons per the project convention.
- Keyboard: Tab reaches every button, Enter and Space activate it, focus ring is visible.
- Both breakpoints render without horizontal scroll, and the pressed state does not clip inside its container.
