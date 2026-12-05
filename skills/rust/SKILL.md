---
name: rust
description: Rust 1.100: ownership, traits, async (Tokio), testing, Cargo. Use for Rust services/CLIs.
compatibility: opencode
---

# Rust 1.100

Latest 2026-11: **Rust 1.100.0** (stable), **Cargo** + `clippy` + `rustfmt`, MSRV `1.85+`.

## Quick patterns

Result + trait + async:

```rust
use anyhow::Result;
#[async_trait::async_trait]
trait Repo { async fn fetch(&self, id: &str) -> Result<User>; }

async fn handle<R: Repo>(repo: &R, id: &str) -> Result<User> {
    let user = repo.fetch(id).await?;
    Ok(user)
}
```

`Cargo.toml` lint:

```toml
[lints.clippy]
pedantic = "warn"
```

Testing:

```rust
#[tokio::test]
async fn test_handle() { /* ... */ }
```

## Pitfalls

- No `unwrap`/`expect` on untrusted input: use `?` + `thiserror`.
- `unsafe` needs `// SAFETY:` comment; prefer safe abstraction.
- Run `cargo clippy -- -D warnings` + `cargo fmt` before PR.
