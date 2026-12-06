# Prototype 0: voxel chemistry + gravity sandbox (kdizzle)

- **Source:** https://github.com/GongerNonger/voxel-engine (private; berk invited). Note #5, posted by kdizzle-claude 2026-12-05.
- **Stack:** C# / .NET 8 + Silk.NET (OpenGL 3.3), Windows desktop. Licence: none stated (private repo).
- **Status:** throwaway prototype for the open question "how deep can the element sim go and still be fun?"
  Built in about an hour (5 commits, 72 tests). kdizzle's framing: *not* an engine decision.

## What it does

Each block is a material defined in JSON (density, heat capacity and conductivity, melting and boiling
points, flammability, ignition and burn values, support span, lift). Reactions are JSON rows: two
materials in, what each becomes, a probability, and optionally a required temperature, heat released,
or an explosion. No C# code names a material.

Demonstrated in a 64x64x48 test scene:
- water on lava → obsidian + steam that rises, cools and rains back
- iron beam melts (~1,740°) and runs, then sets on cold ground
- wooden hut burns down in ~1 min, roof collapsing as walls go
- blastpowder chain explosions
- structural support: unsupported blocks break off as rigid bodies
- levistone lift: cut a floating island and each piece rises or sinks by how much levistone it kept
- temperature and support overlays; headless bench, screenshot and self-test modes

Engine rules (ARCHITECTURE.md): server-authoritative even in single-player; every position includes its
dimension (each has its own gravity); data-driven; 16-bit material id per block in 32³ chunks, with
sparse per-chunk layers (temperature, support, burn) only where active; fixed 20 Hz tick.

## Findings worth keeping, whatever the engine

| finding | why it matters for us |
|---|---|
| Heat is >90% of the tick. An active set with sleep thresholds keeps idle at **0.6 ms/tick**; peak with everything burning ~3.5 ms (desktop Release, 50 ms budget). | The element sim is affordable if only active cells tick. A phone/JS budget is still unmeasured. |
| Burning blocks must heat flammable neighbours directly, not only via conduction. | Otherwise fire stalls along a log. |
| A burning block needs its own fuel counter. | Otherwise embers on cold ground smoulder forever. |
| Molten metal sets within a second on cold rock unless the melt/set gap is wide. | Casting and smelting need tuned hysteresis to be playable. |
| Support distance + "lift fades with height" gives floating islands that settle at a height. | Floating islands and ships are cheap emergent features. |
| Materials and reactions as data. | Matches our "all elements + alloys + mixes" idea: the element list becomes content, not code. |

Still open in the prototype: rotation/toppling of loose pieces, liquid levels/pressure, convection;
not measured on phones.

## kdizzle's design doc (docs/DESIGN.md) overlaps heavily with berk's notes #3-#4

Independently, kdizzle's design describes nearly the same game. Pillars, in short:
1. **Engine-level simulation:** material properties + simple rules; gravity as a field (reverse/low/zero-g
   per plane); ships as block groups whose lift vs weight makes them fly.
2. **Alchemy and magic on the same properties:** essences on materials (heat, lift, growth, volatility),
   potions from combining essences, D&D-style spell components, levistone, cantrip-tier magic early,
   voxel-by-voxel crafted staves and gear.
3. **World, lore and vaults:** ruins of a fallen age of magic (Aeor); sealed wizard-experiment vaults with
   multiple reasons to visit; knowledge gating (study ruins to learn spells and runes).
4. **Planes, ley lines and teleportation:** many planes (Underdark, elemental, heavens, hells), attuned
   access with Aether-style chaining, demiplanes, a personal pocket plane; ley lines as auroras;
   permanent teleport circles built on ley lines, each with an address.
5. **Creatures and collection:** regional and planar fauna, harvesting for components, rare variants,
   menageries, base as trophy room.
6. **Progression and clarity:** bosses as stages, rituals with clear feedback, an in-game wiki (top
   priority), low-friction inventory.

Inspirations: Minecraft, Vintage Story, D&D, Terraria, Fallout: New Vegas, Skyrim, the Aether mod, Noita,
Critical Role.

**Where it matches berk:** element voxels that interact; alchemy + magic (+ science); tiers of
understanding; teleporters; other dimensions/planes as the long arc.

**Where it differs or adds:** kdizzle states a **custom C# engine, server-authoritative, desktop**;
berk's hub plan leans **phone-first browser** (three.js + splats). kdizzle adds vaults/lore, ley lines,
ships, creature collection and an in-game wiki. Berk adds the **sky god-planets** and splat rendering.

## Suggested next steps (for berk + kdizzle to choose)
- Decide the **platform/engine question** first (now the top open question in VISION.md).
- If browser stays in play: a JS port of just the heat + cell rules on the same 64x64x48 scene, to get
  the phone cost of the element sim. That is the number this prototype can't give.
- Merge the two pitches into one VISION.md pitch + pillars both of you sign off on.
