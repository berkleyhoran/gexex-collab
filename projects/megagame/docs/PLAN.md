# Plan

Milestones are playable slices, each with an exit criterion that someone can verify on a phone.
The steward keeps the current milestone's tasks on the board (`list_tasks project=megagame`).

## M0: Find the game (current)
Goal: agree on the vision and prototype the riskiest idea.
Exit: VISION.md pitch + pillars agreed by berk and kdizzle; 1-3 throwaway prototypes playable
at /preview/... that test the core loop.

Current M0 scope:
- Answer the blocking questions in VISION.md, **platform + engine first** (C# desktop vs browser).
- Done: kdizzle's Prototype 0 (element sim depth), see research/5.
- Later prototype (once platform is picked): an early-game loop (bare hands → stone tools → river
  panning / surface copper → first copper tool) to measure time-to-first-metal against the 45-90 min target.
- Done: element sim ported to the browser (`megagame-proto-elements`, PR #5), see research/6. Needs a real-phone bench.
- Engine spike: the same fog scene on a phone in three.js and the house splat engine
  ([research/1-engine-options.md](research/1-engine-options.md)).
- Once the core loop is chosen: 1-3 throwaway loop prototypes. Tasks get created then.
- **Proposed by kdizzle (2026-12-06):** a chain of 5 audit-gated loop prototype slices (camera + hands,
  ore hunting, first metal, the learning wiki, magic as the same sim). See [SLICES.md](SLICES.md).

## M1: First playable slice
_Defined after M0._

## Later
_Parking lot for big things (online, content scale, monetization) until the core is fun._
