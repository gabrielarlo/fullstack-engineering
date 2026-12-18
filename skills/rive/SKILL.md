---
name: rive
description: Rive interactive animations for web and apps: Rive runtime (web, React, Vue, Flutter, iOS, Android), state machines, data binding, .riv files, and ready-made animations from rive.app/marketplace. Use when the user mentions Rive, .riv, interactive animations, state machines, or wants ready-to-use motion from the Rive marketplace.
compatibility: coding-agent
---

# Rive

Rive is a real-time interactive animation tool. Export a `.riv` file and drive it with a runtime (web, React, Vue, Flutter, iOS, Android) via state machines and data binding.

## Finding ready-made animations

Before building from scratch, check the Rive marketplace for a `.riv` you can drop in:

- https://rive.app/marketplace — browse, preview, download `.riv` files.
- Search by keyword (e.g. "loading", "button", "onboarding", "character", "icon").
- Prefer files with state machines and inputs already defined; inspect inputs in the Rive editor before wiring.
- License: marketplace items are typically free to use; verify the item's license note before shipping in a commercial app.

## Runtime install

Web (vanilla):

```bash
pnpm add @rive-app/canvas
```

React:

```bash
pnpm add @rive-app/react-canvas
```

Vue:

```bash
pnpm add @rive-app/vue
```

Flutter:

```yaml
dependencies:
  rive: ^0.13.0
```

## Minimal web usage

```js
import { Rive } from '@rive-app/canvas';

const rive = new Rive({
  src: '/anim.riv',
  canvas: document.getElementById('canvas'),
  autoplay: true,
  stateMachines: 'State Machine 1',
  onLoad: () => rive.resizeDrawingSurfaceToCanvas(),
});
```

## State machines and inputs

- Drive animation via inputs: `rive.setInputStateValue('State Machine 1', 'isHover', true)`.
- Listen to events: `rive.on('statechange', ...)` / Rive event listeners for triggers.
- Prefer state machines over timeline playback for interactive UI.

## Sizing and performance

- Call `resizeDrawingSurfaceToCanvas()` on load and on resize.
- Use `fit: 'cover'`/`'contain'` and `alignment` to control layout.
- Keep `.riv` small: flatten unused artboards, avoid huge textures.
- Lazy-load the runtime + file; do not block initial render.

## Checklist before reporting done

- `.riv` loads without console errors at 390px and 1200px widths.
- State machine inputs wired and verified by interacting.
- No layout shift; canvas sized to container.
- Marketplace license checked if using a downloaded `.riv`.