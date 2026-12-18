---
name: threejs
description: Build and debug three.js 3D and WebGL scenes: scene graph, cameras, geometries, materials, lighting, loaders, shaders, animation loops, WebGPU fallback, React Three Fiber, and mobile performance. Use when the user mentions three.js, WebGL, WebGPU, 3D scenes, GLTF/glTF models, shaders, OrbitControls, or r3f.
compatibility: coding-agent
---

# three.js

Current stable is **0.187.0 (r187)**, ESM only (`import * as THREE from 'three'`). Node 24+, modern browsers, no IE.

## Core scene

```js
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(width, height);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
const controls = new OrbitControls(camera, renderer.domElement);

const mesh = new THREE.Mesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshStandardMaterial({ color: 0x3b82f6 })
);
scene.add(mesh);

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
```

- `setAnimationLoop()`, not `requestAnimationFrame`, so XR and WebGPU init work.
- Keep `Scene` / `Camera` / `Geometry` / `Material` / `Mesh` roles distinct.
- Model light units and color space: `renderer.outputColorSpace = THREE.SRGBColorSpace`, `THREE.ACESFilmicToneMapping`.

## WebGPU

`WebGPURenderer` async-initializes; `setAnimationLoop()` handles it automatically, or call `await renderer.init()`.

```js
import * as THREE from 'three/webgpu';
const renderer = new THREE.WebGPURenderer({ antialias: true });
renderer.setAnimationLoop(() => renderer.render(scene, camera));
```

WebGPURenderer has automatic WebGL2 fallback. Shader work moves from GLSL `ShaderMaterial` to TSL (`three/tsl`) when using WebGPU. Prefer WebGLRenderer unless WebGPU features are required.

## Loading models

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
new GLTFLoader().load(url, (gltf) => scene.add(gltf.scene));
```

- Draco / Meshopt / KTX2 compressed assets need their matching loaders configured on the GLTFLoader.
- Await async loads; show loading and error states; never leave a blank canvas on failure.
- Reuse geometries and materials instead of cloning per instance; use `InstancedMesh` for many copies.

## Animation

- Drive transforms from elapsed time via `THREE.Clock` or the `setAnimationLoop(timestamp)` argument, not per-frame increments that drift.
- Use `THREE.MathUtils.damp` or `lerp` for smoothing; respect `prefers-reduced-motion` by freezing or cutting motion.
- For many animated objects, bake vertex animation into textures (VAT) or use bone/skinning rather than per-object CPU work.

## React Three Fiber

For React apps, use `@react-three/fiber` + `@react-three/drei`; do not mix raw `renderer` lifecycle with r3f's Canvas.

```jsx
<Canvas camera={{ position: [0, 0, 5] }}>
  <mesh><boxGeometry /><meshStandardMaterial color="hotpink" /></mesh>
  <OrbitControls />
</Canvas>
```

Dispose is automatic for declarative r3f objects; manual `useLoader` / `useMemo` resources still need cleanup.

## Performance and cleanup

- Cap pixel ratio at 2, resize camera aspect and renderer on container resize; use `ResizeObserver`, not window-only listeners.
- Budget draw calls and triangles for mobile; target 60fps on mid-tier phones, degrade gracefully.
- Dispose on teardown: `geometry.dispose()`, `material.dispose()`, `texture.dispose()`, `renderer.dispose()`, `controls.dispose()`.
- Stop the loop when off-screen or tab hidden; resume via `renderer.setAnimationLoop(null)` and re-set.
- Handle `webglcontextlost` / `webglcontextrestored` so the scene survives GPU resets.

## Verification

- Browser MCP first, Playwright fallback. Assert no console errors and WebGL context created.
- Check 390x844 phone and 1200x900 desktop: `document.documentElement.scrollWidth === clientWidth`.
- Verify real 3D output visually (screenshot), loading/error states, and that animation stops for reduced motion.
- Never claim rendering success from source inspection alone.
