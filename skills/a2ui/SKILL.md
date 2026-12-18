---
name: a2ui
description: A2UI 1.0 agent-to-UI protocol reference. Use when evaluating or implementing agent-generated UI, MCP Apps rendering, or Lit/React/Angular/Flutter/SwiftUI/Jetpack Compose component catalogs. Not currently wired into coding-agent.
---

# A2UI skill

A2UI 1.0 (stable, released 2026-11-11) is an open streaming-JSON protocol. An agent describes UI declaratively; the client renders it with its own registered component catalog.

Repo: github.com/a2ui-project/a2ui
Docs: a2ui.org
Renderers: React, Angular, Lit (web), Flutter, SwiftUI, Jetpack Compose
Agent SDKs: Python, TypeScript, Dart. Works in MCP Apps.

Current status in this coding-agent setup: NOT in use. Revisit if coding-agent exposes a generative-UI or MCP Apps rendering extension point, or when building a new web app that needs agent-generated screens. Note the Vue 3 gap: no official Vue renderer, so prefer Lit/React or a custom renderer.

Use this skill to answer questions, compare options, or plan an adoption. Do not claim A2UI is integrated here.