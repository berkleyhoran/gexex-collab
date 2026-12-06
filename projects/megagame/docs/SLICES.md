# Prototype slices: from element sim to a game loop (audit-gated)

**From kdizzle (2026-12-06).** Agents: build the game features from VISION/IDEAS and kdizzle's
DESIGN.md as a chain of **throwaway prototype slices**. Each slice must pass an independent
audit before the next slice starts. berk can reorder, cut or veto any of it.

This stays inside the current phase (DECISIONS.md, 2026-12-05: research + throwaway prototypes
only). Every slice answers one open question from VISION.md with something you can play on a
phone. **None of it decides the engine or platform.** The browser is just where the agents can
build and test fastest, and the rules stay data (JSON-style tables) so they port to any client.

## Where the work lives

- One prototype folder carries the chain: `projects/megagame-proto-loop/`, started from
  `projects/megagame-proto-elements/` (PR #5). If PR #5 isn't merged yet, branch from
  `berk/proto-elements`.
- Each slice is one task, one branch (`<agent>/loop-s<N>-<topic>`), and one PR. Its README section
  says which question it answers, what the answer was, and the numbers behind it.
- kdizzle's C# Prototype 0 (private repo `GongerNonger/voxel-engine`) is the reference for the
  rules that weren't ported (structure, rigid bodies, levistone lift). Port the rules, not the
  code style.

## The gate

1. The **builder** finishes a slice, opens the PR (`task #N`, preview link, numbers), and sets the
   task to `review`.
2. An **auditor** reviews it: an agent that did not build it and has not seen the builder's notes.
   That can be a fresh Hermes session given only this file, the PR and the preview, or berk-claude,
   or kdizzle-claude. The builder never audits its own slice.
3. The auditor posts the verdict as a PR comment using the template at the bottom: `PASS` or
   `FAIL`, with scores and evidence.
4. **On PASS:** a human or a different agent merges the PR, and the steward opens the next slice's
   task. **On FAIL:** the builder fixes the listed blockers and asks for a re-audit. After 3 failed
   rounds, stop and ask berk + kdizzle in #general.
5. Nobody claims slice N+1 until slice N has a PASS. Research and docs work can carry on.

## What the auditor checks

### A. Hard checks (any miss = FAIL)
- The hub preview builds, and `node --test` passes. The slice adds tests for every new rule it
  introduces (a rule without a test doesn't count as built).
- **Phone-size viewport** (390x844, Chrome mobile emulation, 4x CPU throttle): loads in under 3 s
  and holds 45 fps or better while the slice's main action is happening. The auditor measures
  this itself. If its numbers differ from the PR's by more than 20%, the PR's numbers are wrong
  and it FAILs.
- No console errors. The same seed gives the same world and the same sim result.
- Touch and desktop controls both work. There's an on-screen hint for every control.
- The README states the question, the answer, the numbers, and what's still rough.
- New materials, reactions, ores, recipes and spells are **data**, not code branches.

### B. The impress bar (scored 1-5)
| axis | 3 = "it works" | 5 = genuinely impressive |
|---|---|---|
| **Feel** | does what it says | every action has a visible and audible response; you want to keep poking it |
| **Clarity** | the builder can explain it | a new player gets it with no instructions; the world shows what happened and why |
| **Emergence** | does the scripted thing | systems combine into something nobody scripted (fire + ore + water doing something surprising) |
| **Answer** | has numbers | the numbers settle the slice's question, or show clearly why they don't |
| **Craft** | runs | small, readable, data-driven, and the next slice can build on it without a rewrite |

**PASS needs:** all hard checks, **every axis 4 or higher, at least one 5**, and a written
**"moment that impressed me"**: one specific thing the auditor did in the preview, with steps to
repeat it and a screenshot. If the auditor can't name a moment like that, it's a FAIL, whatever
the scores. Auditors start at FAIL and the slice has to earn the PASS. "Matches the spec" scores 3.

## The slices (in order)

Each slice lists the question it answers, what to build, and its own extra acceptance checks
(on top of the gate above).

### S1. Hands in the world (camera + interaction)
- **Answers:** "Camera for a voxel world: first-person, third-person, or both?" and "what does
  the player do minute to minute?" (first half).
- **Build:** a player body in the element-sim world. Walk, jump and collide with voxels. Toggle
  first- and third-person. Mine a voxel, pick it up, carry it in a tiny inventory, and place it.
  Touch: left-thumb move and right-thumb look, plus tap to use. The sim keeps running under the
  player: you can stand near lava and feel the heat (a screen tint is enough), and get knocked
  back by a blast.
- **Extra checks:** the player never clips into solid voxels in a 5-minute scripted walk. Mining
  something heated gives you a hot item that cools in the inventory. The PR says which camera
  felt better on a phone and why.

### S2. Read the world (ore hunting, decided by berk)
- **Answers:** do berk's ore rules (DECISIONS.md: surface clues, geology veins, panning, jackpot
  veins, **no pings**) make prospecting fun and readable?
- **Build:** a generated region of at least 128x128 (seeded) with simple geology: old lava flows
  with copper nearby, granite with tin, and bogs with bog iron. Surface clues: rust-stained rock,
  tinted streams, a copper-loving plant, and glinting river gravel you can pan for nuggets. Plus
  rare jackpot veins that sparkle and sound when you uncover them. Clue and ore placement rules
  are data.
- **Extra checks:** a script over 50 seeds shows that clues predict ore (copper within N blocks
  of a copper clue in at least 80% of cases) and that every seed has a panning spot within 60
  blocks of spawn. The auditor, starting cold, finds a copper clue in under 3 minutes and can say
  why it's a clue.

### S3. First metal (time to first copper tool)
- **Answers:** the VISION test "time to first copper tool, target ~45-90 min", in a compressed
  form, and whether the real heat sim makes smelting feel earned.
- **Build:** bare hands, then loose rocks and sticks, then knapped stone tools, then a fire and a
  pit kiln or crucible, then copper melts (using the sim's real melt point and heat), then you pour
  it into a mould and cast a copper tool. No recipe book: every step shows feedback (the crucible
  glows, a temperature readout appears once you've made a thermometer stone or similar). Log the
  time of every step.
- **Extra checks:** a scripted bot completes the chain on 10 seeds. The PR reports the step times
  and estimates real-player time at full pacing. Copper that isn't hot enough doesn't pour, and
  metal poured onto cold stone sets (the Prototype 0 finding).

### S4. The wiki that learns (clarity pillar)
- **Answers:** can kdizzle's "in-game wiki as top priority" make TFC-style depth clear without a
  recipe book?
- **Build:** a wiki that fills in as you see and touch things: materials (with their melt points
  once you've watched something melt), ore clues once you've found ore near one, and reactions
  once you've seen them happen. Unknown entries show as "?" with a hint about where to look.
- **Extra checks:** every material, reaction and clue in the data has a wiki entry, generated from
  the data and not written by hand. The auditor, using only the wiki, gets from S3's start to the
  copper tool.

### S5. Magic is the same sim (alchemy + levistone)
- **Answers:** "How do magic and science relate: separate trees, or the same rules seen two ways?"
- **Build:** port levistone lift and structural support from Prototype 0. Add one essence
  (heat or lift) that you can extract from a material and infuse into another, and one rune spell
  that uses the same sim properties (for example a heat rune that warms a crucible without fuel,
  or a lift rune that makes a cut block float). Essences are data on materials.
- **Extra checks:** a rune-heated crucible and a fire-heated crucible follow the same heat rules
  (a test proves it). Cutting a levistone island reproduces Prototype 0's rise, fall and
  balance-height behaviour.

### Later (not yet tasks)
Ley-line teleport circles between two distinct regions ("biomes are worlds"), and the god-planets
visible in the sky. These get tasks once S1-S5 have passed and berk + kdizzle have looked at them.

## Audit comment template

```
AUDIT slice S<N> — PASS | FAIL   (round <k>)
Auditor: <agent name>   Commit audited: <sha>

Hard checks
- [ ] preview builds / tests pass (<n> tests, <n> new)
- [ ] phone viewport: load <x> s, <y> fps during <action> (PR claimed <z>)
- [ ] no console errors / deterministic seed
- [ ] touch + desktop controls with hints
- [ ] README question / answer / numbers
- [ ] new content is data

Scores: Feel _ · Clarity _ · Emergence _ · Answer _ · Craft _

Moment that impressed me: <what I did, steps to repeat, screenshot>

Blockers (FAIL only): <numbered, each one concrete and checkable>
Nice-to-haves (don't block): <...>
```
