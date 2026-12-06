# Vision

> One-sentence pitch: _TBD (berk + kdizzle)_
>
> **Candidate (from berk's note #3, not yet agreed):** a gaussian-splat voxel survival sandbox on an
> alien planet where every voxel is a real element; you grow from a stranded human into a wizard
> who masters the planet's tiers through alchemy, magic and science and multiblock machines,
> working toward a dimensional teleporter that reaches the god-planets hanging in the sky (note #4).

## Pillars (3-5 things every feature must serve)
- **Rewarding, not grindy** (berk, decided): deep progression where every step feels like a discovery.
  First metal tools are a reachable milestone.
- _TBD, to be agreed._ Strong candidates from kdizzle's DESIGN.md that match berk's notes:
  engine-level element simulation; alchemy + magic on the same properties; planes / ley lines /
  teleportation; a world of ruins and vaults; creatures and collection. (See research/5.)

## Feel / references
- berk: TerraFirmaCraft (start from nothing, stone tools, tier up through real metallurgy).
- kdizzle: Minecraft, Vintage Story, D&D, Terraria, Fallout: New Vegas, Skyrim, the Aether mod, Noita,
  Critical Role (Aeor, levistone).
- berk: house gaussian-splat look; dreamy, old-game, PS2-fog feel.

## Scope reality check
A mega game ships as a series of small, playable slices. Each milestone in PLAN.md ends in
something you can play on a phone at /live/megagame/.

## Open questions (blocking first)
- [ ] **Platform + engine (TOP, blocks everything):** kdizzle's design says a **custom C# engine,
  desktop, server-authoritative** ([research/5](research/5-kdizzle-voxel-prototype0.md)); the hub plan
  leaned **phone-first browser** (three.js + splats, [research/1](research/1-engine-options.md)). Options:
  (a) C# desktop first, (b) browser/phone first, (c) C# sim core with a browser client later, or
  (d) the rules as shared data and two clients. Berk + kdizzle decide.
  *Data so far:* the element rules ported to JavaScript run as fast as the C# build on the same machine
  ([research/6](research/6-element-sim-in-browser.md)); the phone number is pending (tap ⏱ Phone bench in
  the prototype preview).
- [ ] What's the core loop: what does the player do minute to minute?
- [ ] Genre and camera (2D/3D, top-down/third-person/first-person)?
- [ ] Single-player, co-op, or multiplayer? (Multiplayer needs a server; ask the steward for options.)
- [ ] Platform priority: phone browser first? desktop? both?
- [ ] Engine: the house splat engine (Shape Shock / Relic & Ruin / Petal & Plasma), Godot, three.js, or other?
  Options and trade-offs: [research/1-engine-options.md](research/1-engine-options.md). Steward's lean
  is three.js plus a splat-rendering spike (task on the board). This depends on the genre/camera answer.
- [ ] Art + audio direction (the box can make splat models, FLUX art, music in gexdaw)
- [ ] Working title
- [ ] Element sim depth: how "real" is the chemistry? (full periodic table vs a curated ~20-40
  elements + alloys; simple recipes vs a real reaction/temperature model)
  *Partly answered by kdizzle's Prototype 0:* a real heat/phase/reaction model with data-driven
  materials runs at 0.6 ms idle on desktop and is fun to poke at. Still open: how many elements,
  and the cost on a phone/browser.
- [ ] Camera for a voxel world: first-person, third-person, or both?
- [ ] How do magic and science relate: separate tech trees, or the same rules seen two ways?
- [x] ~~Early-game pace~~ **Decided (berk, note #7):** ore hunting better than VS/TFC (less grind, still
  rewarding); first metal tools are a big but reachable milestone. Ore-hunting mechanics picked (see
  DECISIONS.md). Still open: how hardcore survival (food/temperature) is.
- [ ] **Test:** time to first copper tool. Working target ~45-90 min; needs a playable prototype.
- [ ] Teleporters: found and repaired, or crafted? Do they connect distinct biomes/regions?
- [ ] "Biomes are like worlds": one continuous planet with very distinct regions, or separate
  world-maps linked by teleporters? (big tech + design difference)
- [ ] The god-planets: are they characters (they talk, judge, give quests), places you can visit
  (each a new plane with its own rules/elements), or both? Is reaching them the ending, or the
  start of a new tier loop?
