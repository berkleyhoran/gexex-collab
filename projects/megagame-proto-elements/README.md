# megagame prototype: element sim in the browser

**Throwaway prototype** (research phase). It answers one question: *can kdizzle's element
simulation (Prototype 0, C#) run in a phone browser, and what does it cost?*

It is a line-by-line JavaScript port of the rules in
[kdizzle's voxel-engine](https://github.com/GongerNonger/voxel-engine) `Engine.Core`: heat
conduction with active sets and sleep thresholds, phase changes with latent heat, fire with
per-block fuel and spread heating, falling powders, flowing liquids, rising gases, the JSON
reaction table (groups, SYMMETRIC, SELF_ONLY, temperature gates, heat, explosions), and the
same 64x64x48 test scene. Materials and reactions are copied verbatim into `public/data.js`.

**Not ported:** structural support, rigid bodies, levistone lift (the island sits still).

## Try it

Open the preview on a phone. Drag to orbit, pinch to zoom, tap to use the tool (heat, cool,
place, remove). Buttons run the original scenarios: pour water on lava, burn the hut, blast,
melt the beam. **⏱ Phone bench** runs kdizzle's `--bench all` scenarios in a worker with no
rendering and gives you text to paste into chat.

## Results so far

Same scenarios as `dotnet run -c Release -- --bench all` (ms per tick, 20 ticks/s budget = 50 ms):

| scenario | C# desktop (kdizzle) | JS, Node 26 on the GB10 | JS, headless Chrome on the GB10 | phone |
|---|---|---|---|---|
| idle | ~0.6 | 0.73 | 0.61 | _tap bench_ |
| burn | | 1.28 avg, 3.8 worst | 2.37 avg, 4.4 worst | |
| all at once | ~3.5 peak | 1.97 avg, 3.5 worst | 3.44 avg, 4.4 worst | |

So the port runs at about the same speed as the C# build on the same class of hardware. Even
if a phone is 5-10x slower, the worst case is ~20-45 ms, inside the 50 ms budget. **The phone
number is the missing piece.**

## Behaviour checks

`node --test tests/` replays kdizzle's scene tests against the port: the scene stays still,
water on lava makes obsidian + steam that rises and rains, iron melts and runs off its pillars
without losing any, the hut burns down and the fire dies, blastpowder chain-detonates the pen,
and the same seed gives the same world.

`node bench.mjs [scenario] [--ticks N]` prints the bench table from Node.

## Files

- `public/sim.js`: the simulation (no DOM; runs in browser, worker, Node)
- `public/data.js`: materials + reactions from Prototype 0
- `public/scene.js`: the test scene and bench scenarios
- `public/app.js`, `index.html`: WebGL2 renderer, touch controls, phone bench UI
