---
name: sculta
description: Headless polyhedral 3D modeling with Sculta (formerly Forma), a pure-Rust Blender alternative for AI agents. Use when a task needs to generate, edit, inspect, render or export 3D meshes or CAD parts (GLB, STEP, STL, OBJ, 3MF, SVG, PNG) from code, or when the user mentions Sculta, Forma, Sculta-Pipe, sculta-3d or sculta-mcp.
---

# Sculta (formerly Forma)

Pure-Rust headless 3D polyhedral modeling engine built for AI agents as a replacement for headless Blender's mesh-modeling, boolean and studio-preview workflow. Single ~1.7 MB binary or ~0.8 MB WASM, with a CLI, npm package, MCP server and zero-GPU renderer.

- Repo: `github.com/wrong-nebula/sculta`
- npm: `sculta-3d`
- Older name: Forma

## When to use

- Generate or edit a 3D mesh or mechanical part from code.
- Export GLB, STEP, STL, OBJ, 3MF, SVG or PNG.
- Inspect, lint or render an existing mesh.

Do not use it for animation, rigging, simulation, sculpting, full PBR scenes or interactive editing: it has no editor UI.

## Quick start

WASM via npm, no install:

```bash
npx -y sculta-3d eval --strict --out flange.glb --render flange.png --draw flange.svg <<'EOF'
flange = box(4, 2, 0.4)
  | cut(cyl(0.5, 1))
section(flange, 0.0)
EOF
```

Native: clone the repo, `cargo build --release`, then use `./target/release/sculta`.

## Core loop

1. Write the model to `script.sculta`.
2. `sculta eval --strict --out out.glb script.sculta` (transactional; `--critique` adds the clean-build lint).
3. `sculta lint --json script.sculta` for geometric lint plus the assembly contact graph.
4. `sculta render --out preview.png script.sculta` for the 4-view studio PNG (no GPU).
5. `sculta draw --out blueprint.svg script.sculta` for a dimensioned vector blueprint.
6. `sculta inspect part.stl` for invariants and compiled CAD facts.

Run `sculta spec` before inventing syntax: it prints the compact language reference.

## Language essentials

- Chain primitives and operations with `|`: `box(4,2,0.4) | bevel | shell | cut(cyl(0.5,1))`.
- Select by meaning, not indices: `vertical`, `top_rim`, `bottom_rim`, `outer_rim`, `top`, `sides`.
- Operations documented in the README: `bevel`, `shell`, `cut`, `pipe`, `loft` (segs 8..128), `thread`, `sweep`, `text3d`, `pattern_linear`, `pattern_radial`, `decimate(0.5)`, `unwrap`, `mat(...)`.
- Placement and queries: `| on(base)`, `| align(axis, min|center|max, val)`, `clearance(a,b)`, `section(part, z)`, `features(part)`.
- Import with `load("item.glb")` (.glb, .obj, .stl).
- Units: `units("mm")` in the script or `--unit mm`; default is metres.

## MCP server

```json
{"mcpServers":{"sculta":{"command":"npx","args":["-y","-p","sculta-3d","sculta-mcp"]}}}
```

Four tools: `eval`, `inspect`, `tx`, `export`.

## Formats

- Import: .glb, .obj, .stl.
- Export: .glb (PBR factors + generated UVs), .step (AP214), .3mf, .stl, .obj, .svg, .png.
- .blend export only through the optional local Blender bridge.

## Limits

- Polyhedral mesh modeling only: no animation, rigging, simulation, sculpting or full PBR rendering.
- STEP lifts analytic surfaces when it can and falls back to watertight planar facets for deformed or imported meshes, so it is not always analytic CAD geometry.
- The project is young and moves fast. Prefer `sculta spec` and `--help` over assuming a flag still exists.

## Verify before claiming done

A successful exit code is not proof the part is right. Render a preview and run `inspect` or `lint`, then check dimensions or section output before reporting the model as correct.
