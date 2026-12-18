---
name: gpui
description: Build GPU-accelerated desktop UIs in Rust with GPUI (from Zed) and GPUI Kit: views, entities, Tailwind-style styling, actions and key bindings, elements, async work, testing, and platform setup. Use when the user mentions GPUI, gpui.rs, GPUI Kit, GPUI Component, gpui-base, Zed-style Rust UI, or wants to build a native Rust desktop app.
compatibility: coding-agent
---

# GPUI

## What it is

- Hybrid immediate + retained mode, GPU-accelerated UI framework for Rust, by Zed Industries. Powers Zed and Delta.
- Since Dec 2026 it lives in its own repo (`zed-industries/gpui`), version 0.3.0 on crates.io, Apache-2.0. Still pre-1.0: pin versions, breaking changes land often.
- It draws its own UI on the GPU. No browser, no native widgets, no Virtual DOM, no hooks.
- Backends: Metal (macOS), DirectX 11 (Windows), wgpu + X11/Wayland (Linux), WebAssembly (web), experimental iOS.
- Frame budget target is 120 FPS (~8 ms), scene compiled into GPU shader data each frame.

## Dependency rule (strict)

1. **Shipping an application UI**: depend on `gpui-kit` only. Use `gpui_kit::*` (which is GPUI), `gpui_kit::component` for styled controls, `gpui_kit::base` for unstyled behavior. Never list `gpui` alongside it.
2. **Learning, experiments, or a feature newer upstream than Kit pins**: depend on `gpui` + `gpui_platform` only.
3. **Never mix `gpui` and `gpui-kit` in one crate**: two framework copies, incompatible entity/context/element types.
4. **Kit is a foundation, not a look**: always define your own tokens and restyle or wrap its components. Its default theme is not acceptable output under the anti-slop mandate.

## Companion skills

- `gpui-kit`: upstream normative Coding Guides plus the full component catalog (import paths, stateless vs stateful components, theme tokens, overlays, DataTable/List/Tree, UI integration testing, driver screenshots). Load it for any gpui-kit application code.
- `gpui-kit-design-guides`: upstream normative Design Guides for layout, spacing, hierarchy, color, density, interaction states, overlays, motion, interface copy, data-heavy views, accessibility. Load it before designing or reviewing any GPUI Kit screen.
- This skill remains the entry point for the standalone GPUI core and the dependency decision. For kit work, read those guides first instead of trusting memory or the default theme.

## Install

Standalone GPUI:

```toml
gpui = { version = "*" }
gpui_platform = { version = "*", features = ["font-kit", "wayland", "x11"] }
```

- macOS: Metal is always available, but text needs `font-kit`; without it glyphs are laid out and not drawn.
- Windows: MSVC toolchain (not GNU), Windows SDK, CMake on PATH.
- Linux: Vulkan driver plus Wayland/X11 dev libraries; `libasound2-dev` only for the `speech` feature.

GPUI Kit (batteries included: 75+ styled components, themes, data tables, dock layout, code editor, AccessKit accessibility, UI integration testing):

```toml
gpui-kit = "0.13"
```

- `use gpui_kit::*;` is GPUI. Layers: `gpui_kit::base`, `gpui_kit::component`, `gpui_kit::assets`, `gpui_kit::platform`.
- Kit pins the matching GPUI crates, so an app never lists `gpui` itself.
- The `gpui-pre` dependency name is just Kit's pinned GPUI snapshot, not a different framework.
- `gpui-fast` feature selects the GPUI Fast backend without changing imports; default uses upstream GPUI.

### WebAssembly

- Target `wasm32-unknown-unknown`: `rustup target add wasm32-unknown-unknown`.
- Both GPUI and GPUI Kit support the web target; Delta ships in the browser.
- Bundle and serve with the project's chosen wasm tooling (trunk or wasm-pack), following gpui.rs / gpui-kit.com setup for the pinned version rather than guessing flags.
- Verify in a browser (browser MCP first), not with a native `cargo run`. Native window tests do not validate wasm behavior.

## Minimal app (GPUI)

```rust
use gpui::prelude::*;
use gpui::{
    div, px, rgb, size, App, Application, Bounds, Context, SharedString, Window,
    WindowBounds, WindowOptions,
};

struct HelloWorld { text: SharedString }

impl Render for HelloWorld {
    fn render(&mut self, _window: &mut Window, _cx: &mut Context<Self>) -> impl IntoElement {
        div()
            .flex().flex_col().gap_3()
            .bg(rgb(0x505050)).size(px(500.0))
            .justify_center().items_center()
            .text_xl().text_color(rgb(0xffffff))
            .child(format!("Hello, {}!", &self.text))
    }
}

fn main() {
    Application::new().run(|cx: &mut App| {
        cx.open_window(
            WindowOptions {
                window_bounds: Some(WindowBounds::Windowed(Bounds::centered(
                    None, size(px(500.), px(500.)), cx,
                ))),
                ..Default::default()
            },
            |_, cx| cx.new(|_| HelloWorld { text: "World".into() }),
        ).unwrap();
    });
}
```

With `gpui_platform`, start from `gpui_platform::application().run(...)` instead of `Application::new()`.

## Minimal app (GPUI Kit)

```rust
use gpui_kit::component::{
    button::{Button, ButtonVariants},
    label::Label,
};
use gpui_kit::*;

struct HelloWorld;

impl Render for HelloWorld {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        div()
            .flex().flex_col().size_full()
            .items_center().justify_center().gap_2()
            .child(Label::new("Hello, World!"))
            .child(Button::new("hello").primary().label("Click me")
                .on_click(|_, _, _| println!("Clicked!")))
    }
}

fn main() {
    application()
        .with_assets(assets::Assets)
        .run(|cx| {
            init(cx);
            open_window(WindowOptions::default(), cx, |_, cx| cx.new(|_| HelloWorld))
                .expect("Failed to open window");
        });
}
```

## GPUI Kit components: look up, never guess

- The component API changes between Kit releases. Before writing a component, read its page on gpui-kit.com/component or docs.rs/gpui-kit for the pinned version.
- Import from the exact module: `use gpui_kit::component::button::{Button, ButtonVariants};`. Variant traits (like `ButtonVariants`) must be in scope for `.primary()` and friends to exist.
- Boot the kit before rendering: `application().with_assets(assets::Assets).run(|cx| { init(cx); ... })`.
- Prefer kit components over hand-rolled ones: `component` for styled controls, `base` for behavior and infrastructure.
- Prove it: compile a minimal app and run `cargo build` or a `#[gpui_kit::test]` before reporting success. A component that does not compile or render is not implemented.

## Core model

- `Application` -> `App` owns all state. Everything starts from `Application::run(|cx| ...)`.
- **Entity**: app-owned state handed out as an `Rc`-like smart pointer. Create with `cx.new(|cx| MyState { .. })`.
- **View**: an Entity that implements `Render`. `render(&mut self, window, cx) -> impl IntoElement`.
- **Element**: low-level imperative building block. Use for virtualized lists, custom layout, editor-style rendering.
- Mutate a plain Rust struct, then call `cx.notify()`. GPUI re-renders. Changing a field alone draws nothing.
- Contexts: `App`, `Window`, `Context<T>`, `AsyncApp`, `TestAppContext`. Event handlers get `&mut self` back through `cx.listener(|this, event, window, cx| ...)`.

## Layout and styling

Tailwind-like method chains on `div()`:

```rust
div()
    .flex().flex_col().gap_3().p_4()
    .bg(rgb(0x1e1e1e)).text_color(rgb(0xffffff))
    .rounded_md().border_1().border_color(rgb(0x333333))
    .child("hi")
```

- Flexbox layout: `flex()`, `flex_col()`, `justify_center()`, `items_center()`, `gap_2()`.
- Sizing: `px()`, `size()`, `size_full()`, `w_full()`, `h()`, `min_w_0()`.
- Responsive: `container_query` (CSS-inspired) switches layout by container width.
- Colors: `rgb()`, `hsla()`, plus theme colors in Zed/Kit. There are no CSS files; styling is Rust.

## Responsive grids: no horizontal scroll

- **Narrow first**: build the single-column layout, then add columns at container breakpoints with `container_query`. The `grid_layout` example in the GPUI repo shows a five-column grid collapsing to stacked flex; copy the exact API names from it for your pinned version.
- **Fixed column counts cause overflow.** A grid that is always N columns overflows as soon as the window narrows. Reduce columns or stack before the content stops fitting.
- **Let children shrink.** Put `min_w_0()` on flex/grid children that hold long text or tables. Without it a child keeps its intrinsic width and pushes the row wider than the window.
- **Long text truncates inside a `min_w_0` container**; a label must never dictate row width.
- **Fixed `px()` widths only for genuinely fixed things** (icons, avatars). Use `w_full()` / `flex_1()` for the flexible remainder.
- **Tables become cards below the breakpoint**, the same rule as the global mobile-first gate. For gpui-kit data tables, check the component docs for its column and sizing API first.
- **Scroll is deliberate.** Vertical scrolling for long lists; never horizontal scroll as a band-aid for a layout that should reflow.
- **Verify by resizing**: in a `#[gpui::test]` or manually, cross the breakpoints and confirm content width never exceeds the window width.

## Actions and key bindings

```rust
actions!(myapp, [Quit, Increment]);

// bind
cx.bind_keys([KeyBinding::new("cmd-q", Quit, None)]);

// handle
div().on_action(cx.listener(|this, _: &Increment, window, cx| {
    this.count += 1;
    cx.notify();
}))
```

- Actions are typed structs, dispatchable by key or menu.
- In Zed, keymaps are JSON config; in apps, `bind_keys` at startup.

## Async, focus, subscriptions

- Spawn work with `cx.spawn(async move |this, cx| { ... })` (foreground) or `cx.background_spawn(...)` (off the UI thread). Both return `Task`.
- Subscribe to another entity: `cx.subscribe(&entity, |this, emitter, event, cx| ...)`.
- Focus: `FocusHandle` / `TrackedFocusHandle`, `window.focus(&handle)`, `on_key_down` handlers on focused elements.
- Do not hold a context borrow across `.await`; re-acquire through the spawned closure's `cx`.

## Testing

- GPUI: `#[gpui::test]` with `TestAppContext`. Open windows with `cx.add_window_view(...)`, drive input and focus, assert state, layout and accessibility.
- GPUI Kit: `#[gpui_kit::test]`, `TestWindowExt` for render/input/assert, and `.test_support()` for snapshots that read native accessibility properties.
- Run one example/test: `cargo run -p gpui --example hello_world`, `cargo test -p gpui --test ...`.

## Using with `/make-it-better --focus=ui`

The command's UI tail is web-centric. Adapt it for GPUI instead of forcing it:

- **Skip the Tailwind skill**: GPUI styles with Rust method chains, so there is no tailwind config or utility classes in scope.
- **Treat `modern-web-guidance` as low relevance**: it covers HTML/CSS/client-side JS, not GPUI's Rust styling API. The design review, hierarchy, spacing, typography, interaction-state and accessibility parts of `ui-ux-pro-max` still apply.
- **Native target (default)**: do not run the browser viewport gate (390x844 / 1200x900, `scrollWidth === clientWidth`, cards-vs-table). Use:
  - `cargo build` and `cargo test`, including `#[gpui::test]` window tests;
  - resize the window across `container_query` breakpoints to check responsive layout;
  - keyboard/focus walkthrough of every interactive control;
  - accessibility check through AccessKit where gpui-kit is used;
  - report browser checks as not applicable rather than faking them.
- **WebAssembly target**: browser MCP verification is legitimate (Delta runs in the browser), minus the Tailwind assumptions.
- **When raw GPUI fights you** (mismatched crate versions, missing widgets, text or asset plumbing, window setup), fall back to gpui-kit rather than fighting it. It pins a compatible GPUI set behind one dependency, provides `application()`, `init()`, 75+ components, default assets, themes and testing helpers (`#[gpui_kit::test]`, `TestWindowExt`). Do not mix raw `gpui` and `gpui-kit` imports in the same crate.

## Design direction: stunning, not generic

GPUI apps default to looking like a plain div stack. Aim for a distinctive product look:

- **Define identity before components.** Pick a color ramp, type scale, spacing rhythm, radii and shadow set as named constants or theme tokens first. Never ship an unmodified gpui-component default theme.
- **One standout moment per screen.** A hero, a custom-painted background, an animated detail or a signature interaction. Ten glowing elements recreate the generic AI look.
- **Use GPUI's custom-rendering strength.** Elements and custom paint let you draw exact visuals (charts, editor decorations, bespoke backgrounds) instead of assembling generic cards. Prefer a custom element over three nested styled divs when the visual matters.
- **Typography carries the design.** A real scale, consistent line height, deliberate weight contrast and optical alignment. Do not rely on default text sizes.
- **Rhythm and restraint.** Consistent 4/8px spacing, deliberate density, aligned edges. Remove before adding.
- **Motion is purposeful.** Animate state changes and entrances sparingly, keep focus and clickability intact, and respect reduced-motion preferences.
- **gpui-kit as behavior, not appearance.** Use its components for interaction and accessibility, then restyle or wrap them. Choose `gpui_kit::base` when you want to own the entire visual system.
- **Load the design skills** (`ui-ux-pro-max`, and `anti-ui-slop` when available) for any design-heavy task. Compare 2-3 real screens, reject generic gradients, lorem text and placeholder controls.
- **Accessibility is part of beauty**: contrast, visible focus, 44px targets, semantics. A stunning UI that fails keyboard use is not done.
- **Verify visually.** Snapshot or screenshot the running window at multiple sizes before calling a design done.

## Pitfalls

- Forgetting `cx.notify()` after mutating state: UI stays stale.
- Capturing `self` in plain closures: use `cx.listener` so GPUI hands `&mut self` back.
- macOS text missing: add the `font-kit` feature.
- Pre-1.0 churn: pin exact versions and check gpui.rs / gpui-kit.com docs for that version.
- Don't cache element trees; rebuild them per frame, they are cheap.
- Window and GPU setup is platform-specific; use `gpui_platform::application()` or `gpui_kit::application()` rather than wiring backends by hand.

## References

- https://gpui.rs (docs, examples, showcase)
- https://github.com/zed-industries/gpui (README, `docs/contexts.md`, `docs/key_dispatch.md`, `examples/`)
- https://zed.dev/blog/gpui-ownership (ownership and data flow)
- https://gpui-kit.com and https://docs.rs/gpui-kit
- https://github.com/longbridge/gpui-kit
