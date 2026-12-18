---
name: tailadmin
description: TailAdmin 2.4 + Vue 3.5 + Tailwind 4.1: admin dashboard template, layout, components, charts, routing. Use for TailAdmin dashboards.
compatibility: coding-agent
---

# TailAdmin 2.4 + Vue 3.5 + Tailwind 4.1

Latest 2026-11: **TailAdmin Vue 2.4.0** (free): **Vue 3.5**, **Vite 6**, **Tailwind CSS 4.1** (v4 engine, `@import "tailwindcss"`), **Pinia 2**, `vue-router` 4.5, ApexCharts + FullCalendar + Flatpickr. Also available as Next.js/Laravel variants.

## Quick patterns

Install (recommended clone):

```bash
git clone https://github.com/TailAdmin/vue-tailwind-admin-dashboard.git
cd vue-tailwind-admin-dashboard && pnpm install && pnpm run dev
# or use existing project:
pnpm add tailadmin # check tailadmin.com/docs/installation/vue
```

Layout (sidebar + header + content, collapses on mobile):

```vue
<script setup lang="ts">
import Sidebar from '@/components/layout/Sidebar.vue'
import Header from '@/components/layout/Header.vue'
</script>
<template>
  <div class="flex min-h-screen bg-gray-50 dark:bg-gray-900">
    <Sidebar class="hidden md:flex w-72 shrink-0" />
    <div class="flex flex-1 flex-col min-w-0">
      <Header />
      <main class="flex-1 p-4 md:p-6"><slot /></main>
    </div>
  </div>
</template>
```

Component reuse (do not recreate):

```vue
<!-- use built-in TailAdmin components first: Card, Table, Chart, Modal -->
<Card class="p-6">
  <Chart :options="chartOptions" />
</Card>
<!-- tables: cards on mobile, table on md -->
<div class="md:hidden space-y-3"><Card v-for="row in rows" :key="row.id">{{ row.name }}</Card></div>
<table class="hidden md:table w-full"><!-- ... --></table>
```

Dark mode (TailAdmin `useDarkMode`):

```ts
// respects .dark class on <html>, Tailwind dark:
<html class="dark"> <!-- toggled via localStorage -->
```

## Pitfalls

- **Reuse first:** TailAdmin already ships Card/Table/Chart/Sidebar/Header/Modal: never duplicate markup; extract only when second use appears per `rules/ui-components.md`.
- **Tailwind v4:** entry is `@import "tailwindcss"` + `@theme` tokens: no `tailwind.config.js` `content` needed; purge is automatic. Don't use v3 `content` globs.
- **Mobile-first gate:** base = phone, then `sm:`/`md:`; at 390px `scrollWidth===clientWidth`, touch targets ≥44px, `w-full sm:w-auto` for buttons, `truncate`/`min-w-0`.
- **Charts/Calendar:** ApexCharts `options` must be reactive `computed`; FullCalendar needs `ref` wrapper: avoid direct DOM mutation.
- **Vite:** TailAdmin expects `vite.config.ts` with `server.allowedHosts` for OrbStack (`<service>.<project>.orb.local`); don't remove Tailscale pin.
- **Versioned assets:** `pnpm run build` hashed filenames, long-cache headers; keep `dist/` gitignored.
