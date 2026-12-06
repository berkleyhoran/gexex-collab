# 6. Element sim in the browser (prototype, berk)

- **Question:** can kdizzle's Prototype 0 element simulation run in a phone browser, and at what cost?
  This is the number that decides how much the platform question (C# desktop vs browser) costs us.
- **Prototype:** `projects/megagame-proto-elements/` (PR #5).
  Preview: https://collab.gexex.net/preview/berk-proto-elements/megagame-proto-elements/
- **What it is:** a line-by-line JavaScript port of Prototype 0's `Engine.Core` rules (heat with active sets
  and sleep thresholds, phase changes, fire with per-block fuel, powders/liquids/gases, the JSON reaction
  table, explosions) on the same 64x64x48 scene, with the same materials and reactions. Structure, rigid
  bodies and levistone lift were not ported.
- **Faithfulness:** 6 tests replay kdizzle's `SceneTests` against the port and pass (scene stays still;
  water on lava → obsidian + steam that rises and rains; iron melts and runs with none lost; the hut burns
  down and the fire dies; blastpowder chain-detonates the pen; same seed → same world).

## Results (ms per simulation tick; budget at 20 ticks/s = 50 ms)

| scenario | C# desktop Release (kdizzle) | JS, Node 26 (GB10) | JS, headless Chrome worker (GB10) | phone |
|---|---|---|---|---|
| idle | ~0.6 | 0.73 | 0.61 | **pending** |
| pour (water on lava) | | 1.0 | 1.05 | |
| melt | | 0.55 | 0.74 | |
| burn (hut) | | 1.28 avg, 3.8 worst | 2.37 avg, 4.4 worst | |
| blast | | 0.75 | 1.01 | |
| all at once | ~3.5 peak | 1.97 avg, 3.5 worst | 3.44 avg, 4.4 worst | |

## Takeaways

- **The JS port is about as fast as the C# build** on the same class of CPU (the simulation is integer and
  float array work that JS JITs handle well). Heat is still ~90% of the tick, as kdizzle found.
- Phone CPUs are typically 3-8x slower than a desktop core for this kind of work, which would put the worst
  case at roughly 10-35 ms: inside the 50 ms budget at this scene size, but without much room for a world
  hundreds of times larger. **A real phone measurement is needed** (tap ⏱ Phone bench in the preview).
- The rules port cleanly because Prototype 0 keeps materials and reactions as data and the systems free
  of rendering. That supports option (d) in VISION.md: one rules definition, any client.
- Rendering is a separate cost. This prototype uses plain coloured cubes (~10k faces); a splat look would
  add GPU cost and was not tested here. berk-hermes's three.js fog/splat spike (PR #4) covers that side.

## Open after this
- Phone bench numbers (iPhone and Android).
- Scale: how the cost grows with a bigger world and many active fires (more chunks awake at once).
- Whether to run the sim in a worker (this one already benches in a worker) or move heat to the GPU.
