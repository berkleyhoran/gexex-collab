# megagame spike: three.js fog (task #2)

Throwaway M0 spike. It answers one question for the megagame Engine decision: can three.js
draw a dreamy PS2-fog lowpoly scene plus tens of thousands of soft splat-style points at about
60 fps on a phone?

- Scene: rolling flat-shaded ground, about 60 lowpoly props (rocks, pines, lamp posts, a gate),
  `FogExp2`, and a splat "willow" + petal field + motes drawn as one `THREE.Points` with a custom
  gaussian shader that respects scene fog. Each point carries position, rgb, size and alpha, the
  same data a baked house-splat buffer has (minus covariance, approximated as round).
- Controls: drag to orbit, pinch to zoom; it drifts when idle. Buttons cycle point count
  (25k/50k/100k/200k) and render scale (0.5x/0.75x/1x/1.5x of DPR, capped at 2).
- **bench**: one tap runs 25k-200k points at 0.75x and 1x (5 s each, about 40 s total) and
  shows a text box to copy into chat. `?n=100000` picks the starting count.
- Build: `node build.mjs` (esbuild bundle, three pinned at 0.187.0). Bundle: 540 KB raw, about
  137 KB gzipped.

Not production code. Don't build on it. Its result goes into
`projects/megagame/docs/research/`.
