---
name: topcoat
description: Topcoat full-stack Rust web framework (Tokio): module routing, view! templates, components, shards, signals, server-rendered reactivity, Tailwind UI, sessions, assets. Use when building or debugging Topcoat apps, or when the user mentions Topcoat, topcoat-cli, view! or module_router!.
compatibility: coding-agent
---

# Topcoat (full-stack Rust)

The full full-stack framework for Rust, from the Tokio team. Async components render HTML on the server; `$(...)` runtime expressions are type-checked Rust evaluated on the server for the first render and translated to JavaScript for instant browser updates. No WASM, no client build step.

**Early-stage and experimental (0.x as of late 2026): expect breaking changes.** Verify APIs against the installed version before writing code: `docs.rs/topcoat`, the crate source, or the agent-oriented `llms.txt` in the repo.

## Ground truth first

Before writing Topcoat code, fetch the current docs instead of relying on memory:

- `https://raw.githubusercontent.com/tokio-rs/topcoat/refs/heads/main/llms.txt` - agent-facing API and convention summary (best starting point).
- `docs.rs/topcoat` for the exact version's API, `github.com/tokio-rs/topcoat` for guides (`docs/`), runnable `examples/<feature>/` and the complete `demos/admin/` app.

## Setup

```bash
cargo install topcoat-cli
topcoat new app --recommended   # Toasty/SQLite todo example; --minimal for no DB models
cd app
topcoat dev                     # build, bundle assets, live reload
```

Manual setup: `cargo new app && cd app && cargo add topcoat && cargo add tokio --features rt-multi-thread,macros`.

Minimal entry point (serves `127.0.0.1:3000`; override `HOST`/`PORT`):

```rust
use topcoat::{Result, context::Cx, router::{module_router, page}, view::{View, view}};

#[tokio::main]
async fn main() {
    topcoat::start(module_router!().build()).await.unwrap();
}

#[page]
async fn home(cx: &Cx) -> Result<impl View> {
    Ok(view! {
        <!DOCTYPE html>
        <html><head>topcoat::dev::script()</head><body><h1>"Hello"</h1></body></html>
    })
}
```

## Routing

- `module_router!()` maps the enclosing module to `/`; child modules add kebab-case segments (`mod about;` -> `/about`). `_group` modules scope layouts/layers without a URL segment. No filesystem scan; declare children with `mod`.
- `#[page] async fn ... -> Result<impl View>` serves GET. `#[route(POST)]` serves any method; return `T: AsyncIntoResponse`. Methods may be `[GET, POST]` or `*`.
- Every handler and component macro takes `cx: &Cx` as the first parameter, even when unused, then one optional `FromRequest` argument (e.g. `Form(input): Form<Input>`).
- `#[layout] async fn shell(cx: &Cx, slot: Slot<'_>) -> Result<impl View>` wraps pages via `(slot)`. `#[layer] async fn wrap(cx: &Cx, body: Body, next: Next<'_>)` calls `next.run(cx, body).await`.
- Path params: `path_param!(pub post_id: u64 else bad_request)` or `module_param!(post_id: u64)` (also sets the module URL segment); read with `post_id(cx)?`. Queries: `#[query_params(error = bad_request)] struct Query { page: Option<u32> }` + `query_params::<Query>(cx)?`.
- Internal links/redirects: always `href!(handler, post_id: id)` (path to a param module from elsewhere). `.resolve(cx)` when a string is needed.
- `#[route(GET "/health")]` absolute paths need `.route(handler)`/`.page(handler)` or `.discover()`; `module_router!()` alone misses them.
- Context: `cx` holds values by exact Rust type; `context::<T>(cx)` panics when absent, `try_context::<T>(cx)` returns Option, `cx.with(value)` shadows in a child context. Attach static per-route values with `#[page("/about", with(Title("About")))]`.
- Errors: `RouterErrorExt` provides `ok_or_not_found()?` etc.; `Ok(see_other(href!(page).resolve(cx)))` is POST/Redirect/GET (303), `redirect` is 307. `not_found!()` adds a catch-all page.

## Views and components

```rust
view! { <p>"text " (expr)</p> }          // HTML-first; quoted text, (expr) interpolates
view! { <nav> for item in items { <a href=(item.url)> (item.label) </a> } </nav> }  // if/for/match/let
```

- `#[component] async fn panel(cx: &Cx, title: &str, #[default] child: Child<'_>) -> Result<impl View>`; call as `panel(title: "Hi", <p>"Child"</p>)` (named props, comma, then children without commas). Calls omit `cx`.
- Props: `#[default]`/`#[default(expr)]`/`#[into]`, or `#[derive(Props)]` for the same builder behavior.
- `view!` lazily captures by move, including `cx` (owned `Cx` moves, `&Cx` borrows). Components run concurrently; output stays in source order.
- `disabled=(bool)` includes/omits a boolean attribute; `title=(Option<T>)` omits `None`. Literal `disabled="false"` is still present.
- Classes: `class=(class!("base", optional, "on" if active else "off"))`; spread `attributes!` with `<div (attrs)>`.
- `#[key(item.id)] for item in items { ... }` gives stateful components/shards/live regions identity. `view::element_id(cx)` links labels to inputs.
- `(StatusCode::NOT_FOUND)` / `(HeaderMap)` in markup set response metadata (first in markup order wins).
- Non-live HTML: `view.single().await?.html`.

## Reactivity

- `$(...)` = `runtime::expr!(...)`: `@click=$` handlers, `:hidden=$` attribute bindings. Expression vocabulary is limited (numbers, bool, strings, Option/Result, collections, tuples, signals, if/closures); not arbitrary Rust. Captures clone browser-visible snapshots: never capture secrets.
- Signals: `let open = signal(cx, || false);` then `open.get()` / `open.set(...)`.
- `#[shard] async fn results(cx: &Cx, query: String) -> Result<impl View>` re-renders on the server when a `$(...)` argument changes and swaps the HTML in place. Shard/procedure endpoints bypass page/layout guards: authorize inside each one and validate all inputs.
- `#[procedure] async fn save(cx: &Cx, value: String) -> Result<String>` is called from browser handlers (omit `cx`) for explicit server calls.
- Runtime setup: `.discover().assets(AssetBundle::load()?).layer(RuntimeLayer::new())` and `topcoat::runtime::script()` in `<head>`.
- Streaming: `live! { emit! { "Loading" }?; let x = fetch().await?; emit! { (x) } }`; `suspense` and `error_boundary` cover loading/errors.

## Common services

Enable features via Cargo features; install services with builder calls (import the `RouterBuilder*Ext` traits).

- Assets: `asset!("./image.png")` renders a hashed URL; the bundler scans the binary and serves with aggressive caching. Deploy binary and asset bundle together.
- Tailwind: `topcoat::tailwind` (build.rs `BuildConfig`), `<link rel="stylesheet" href=(topcoat::tailwind::stylesheet!())>`.
- UI: `topcoat ui init`, `topcoat ui add button` copies editable shadcn-style Tailwind components into `src/components`.
- Cookies/sessions: `.layer(CookieLayer::new())`, `cookies(cx)`, `session::{start, stop, rotate}`; store token hashes, never raw tokens.
- Mail, l10n (Fluent `t!`), metadata (`Metadata` + `topcoat::metadata::tags()`), icons/fonts: see docs.
- Optional integrations: `sse`, `websocket`, `multipart`, `tower`, `openapi`, `htmx`, `datastar`, `fs` static dirs.

## Conventions and pitfalls

- Always `cargo fmt` **and** `topcoat fmt` (formats macro bodies such as `view!`); `--check` for CI.
- Prefer components over helper functions returning views (`card(item: item)`, not `(card(cx, item))`).
- Mutations use POST; cross-origin mutations are blocked by the default `OriginPolicy`.
- `#[memoize] fn helper(cx: &Cx, ...)` caches per request (Hash args, owned Send + Sync output, returns `&T`).
- Tests can construct `Cx::new()` without a router.
- `client_ip(cx)` ignores forwarding headers unless `.trusted_proxies(...)` is configured.
- `topcoat::start` is just a default host; `serve(listener, router)` / `Router::handle(request)` for custom hosting (Cloudflare Workers drops `serve`).

## Related

For general Rust language questions (ownership, async, Cargo), use the `rust` skill instead.
