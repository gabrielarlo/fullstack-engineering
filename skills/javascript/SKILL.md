---
name: javascript
description: JavaScript ES2024 + Node 22: ESM, async, linting, testing. Use for JS apps where TS not used.
compatibility: coding-agent
---

# JavaScript ES2024 + Node 22

Latest: **Node 22 LTS**, **ES2024** (`Array.fromAsync`, `Object.groupBy`, `Promise.withResolvers`), ESM-only, `eslint` flat config.

## Quick patterns

ESM + `Promise.withResolvers`:

```js
export async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
const { promise, resolve, reject } = Promise.withResolvers();
```

Flat `eslint.config.js`:

```js
import js from "@eslint/js";
export default [js.configs.recommended];
```

Testing (`node --test` or `vitest`):

```js
import { test } from "node:test";
import assert from "node:assert/strict";
test("ok", () => assert.equal(1, 1));
```

## Pitfalls

- No `var`, no `==`, no `eval`; use `===` + `const` + `let`.
- Unhandled rejections crash Node 22: always `await` or `.catch`.
- Prefer `node --test` or `vitest`; lock `package-lock.json`.
