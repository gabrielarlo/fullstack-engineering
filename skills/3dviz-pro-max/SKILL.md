---
name: 3dviz-pro-max
description: Agent skill for creative 3D visualization: turn an idea into a Three.js/Blender scene worth exploring. Use for 3D scenes, Three.js, WebGL, models, animation, capture.
---

# 3Dviz Pro Max (coding-agent adaptation)

Source: https://github.com/viettranx/3dviz-pro-max

Use this skill when the user asks for a 3D scene, Three.js visualization, Blender model, or interactive 3D study.

Core workflow: intent -> object reasoning -> grounding representation -> construction routing (reuse kit / adapt / author / source) -> quality targets -> first view -> meaningful behavior -> run and inspect -> refine -> honest report.

Prefer runnable starting points from the repo templates. Capture real frames with Playwright when possible. Be honest about unrendered recipes and missing tiers.

For full data, recipes, and kits, clone the repository and copy the `skills/3dviz-pro-max/` folder here. This stub keeps the skill discoverable in coding-agent.