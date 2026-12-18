---
name: vue
description: Vue 3.5 + Vite 6 + Pinia 2: Composition API, SFC, router, TailAdmin. Use for Vue frontends.
compatibility: coding-agent
---

# Vue 3.5 + Vite 6 + Pinia 2

Latest 2026-11: **Vue 3.5.45** (3.6 rc), **Vite 6**, **Pinia 2.2**, `vue-router` 4.5, `vue-tsc` 2.x.

## Quick patterns

SFC `<script setup lang="ts">`:

```vue
<script setup lang="ts">
import { ref, computed } from 'vue'
const count = ref(0)
const doubled = computed(() => count.value * 2)
defineProps<{ title: string }>()
defineEmits<{ (e: 'update', v: number): void }>()
</script>
<template>
  <button class="px-4 py-2 rounded bg-blue-600 text-white" @click="count++">{{ title }}: {{ doubled }}</button>
</template>
```

Pinia + Router:

```ts
export const useUserStore = defineStore('user', () => {
  const user = ref<User | null>(null)
  return { user }
})
const router = createRouter({ history: createWebHistory(), routes: [{ path: '/', component: Home }] })
```

Mobile-first gate (390px no scroll, cards below `md`):

```vue
<div class="md:hidden"><!-- card list --></div>
<div class="hidden md:block"><!-- table --></div>
```

## Pitfalls

- No prop mutation: `defineProps` readonly; emit instead.
- Missing `key` on `v-for` breaks reconciliation; avoid `v-if` + `v-for` together.
- Lazy-load routes (`() => import('./View.vue')`) for large apps; keep `vite` `allowedHosts` for OrbStack.
