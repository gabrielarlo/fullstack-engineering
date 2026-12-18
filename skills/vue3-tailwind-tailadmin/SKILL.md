---
name: vue3-tailwind-tailadmin
description: Vue 3 + Tailwind CSS + TailAdmin: Composition API, Vite, Pinia, routing, responsive mobile-first UI. Use for Vue frontends and TailAdmin dashboards.
compatibility: coding-agent
---

# Vue 3 + Tailwind + TailAdmin

## Quick patterns

Component (Composition API):

```vue
<script setup lang="ts">
import { ref } from 'vue'
const count = ref(0)
</script>
<template>
  <button class="px-4 py-2 rounded bg-blue-600 text-white" @click="count++">
    {{ count }}
  </button>
</template>
```

Tailwind mobile-first: base styles for phone, then `sm:`/`md:`/`lg:`.

TailAdmin layout: sidebar + header + content; collapse sidebar on mobile.

State with Pinia:

```ts
export const useUserStore = defineStore('user', () => {
  const user = ref<User | null>(null)
  return { user }
})
```

## Pitfalls

- Follow mobile-first UI gate: no horizontal scroll at 390px; tables become cards below `md`.
- Touch targets ≥44px; stack buttons with `w-full sm:w-auto`.
- Avoid prop drilling; use Pinia or provide/inject.
- Lazy-load routes for large apps.
- Keep Tailwind purge/content paths correct so classes aren't dropped.
