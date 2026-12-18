---
name: typescript
description: TypeScript 5.8 + Node 22: strict types, ES2024, tooling, testing. Use for TS apps and libraries.
compatibility: coding-agent
---

# TypeScript 5.8 + Node 22

Latest stable 2026-11: **TypeScript 5.8** (5.9 beta, 6.0 beta in preview) + **Node 22 LTS**, `strict` + `erasableSyntaxOnly` ready, `moduleResolution: bundler`.

## Quick patterns

`tsconfig.json`:

```json
{ "compilerOptions": { "target": "ES2024", "module": "ESNext", "strict": true, "erasableSyntaxOnly": false, "noUncheckedIndexedAccess": true, "moduleResolution": "bundler" } }
```

Typed + `satisfies`:

```ts
type User = { id: string; role: "admin" | "user" };
const user = { id: "1", role: "admin" } satisfies User;
function isAdmin(u: User): u is User & { role: "admin" } { return u.role === "admin"; }
```

`Async`/`Await` + `unknown` narrowing:

```ts
async function fetchUser(id: string): Promise<User> {
  const res = await fetch(`/api/users/${id}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data: unknown = await res.json();
  if (!isUser(data)) throw new Error("bad shape");
  return data;
}
```

Testing (`vitest`):

```ts
import { describe, it, expect } from "vitest";
describe("isAdmin", () => it("detects", () => expect(isAdmin({id:"1",role:"admin"})).toBe(true)));
```

## Pitfalls

- Avoid `any`/`!`: use `unknown` + narrowing, `noUncheckedIndexedAccess` catches tuple bounds.
- `erasableSyntaxOnly` forbids `enum` with runtime affect: prefer `as const` union.
- Keep `tsc --noEmit` + `eslint`/`typescript-eslint` clean; commit `package-lock.json`.
