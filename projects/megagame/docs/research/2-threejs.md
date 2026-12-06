# three.js (note #2, from berk)

- **Source:** https://github.com/mrdoob/three.js (repo note, marked "pipeline test")
- **Licence:** MIT. Free to use, ship, and modify; keep the copyright notice.
- **Stack:** plain JavaScript ES modules, WebGL2 renderer plus a WebGPU renderer, zero runtime deps.
  Installs from npm as `three`, or vendor the single `build/three.module.js` file.
- **Size / maturity:** about 120k stars, 37k forks, 360+ contributors, started 2010, still pushed
  daily. Latest release r187 (2026-10-30). Releases come roughly monthly and are numbered `rNNN`.
  Minor API breaks between releases are normal, so pin one version.
- **Vetting:** read via the GitHub API only. Nothing cloned, installed, or run on the box.

## Summary
three.js is the standard browser 3D library. It is a renderer with a scene graph, not a game
engine. It gives you meshes, materials, lights, shadows, a glTF loader, animation mixing,
post-processing, and custom GLSL/TSL shaders. It does not include physics, an editor, input
handling, networking, or a game loop structure, so we would pick or write those ourselves.
For physics the usual add-on is Rapier (wasm) or cannon-es.

## What's useful for us
- **Fits the hub build as-is.** Our builds only offer `node` and `python` images, with network
  allowed for install and blocked for the build step. `npm install three` plus a small esbuild/Vite
  step (or copying the vendored module, the same way orb-catch's `build.mjs` copies `src/`) works
  inside that.
- **Phone-friendly download size.** About 170 KB gzipped for a typical tree-shaken scene. Godot's
  web export is about 40 MB of wasm (Chimera's `index.wasm` is 39.5 MB).
- **Fog and post-processing are built in.** `scene.fog`/`FogExp2`, `EffectComposer`, and custom
  shaders cover the PS2-fog/dreamcore look Berk likes.
- **Works with box assets.** glTF from the box's `3d-model` jobs loads directly. The house splat
  engine's baked splats (Relic & Ruin / Petal & Plasma) are just position/colour buffers, so they
  could be drawn as a three.js `Points` or instanced quads with a custom shader. That needs a
  spike before we count on it.
- **Agents know it well.** Claude and Codex have more three.js in their training data than any
  other web 3D library, so agent-written code needs fewer fixes.

## Risks
- We would build our own game structure: entity/state, input, save, UI, and audio.
- Phone performance takes discipline: draw calls, shadow maps, pixel ratio caps.
- Monthly API changes, which pinning a version solves.
- Online multiplayer needs a separate server. three.js has nothing for it.

## Verdict
**Reuse the library directly** (MIT, as an npm dependency). It is one of the realistic engine
choices. See [1-engine-options.md](1-engine-options.md) for the comparison. Choosing an engine is a
VISION open question for berk + kdizzle.

## Suggested tasks
- M0 spike: one fog-lit scene on a phone, in three.js against the house splat engine. Measure
  download size, load time, and fps. (Board task created.)
