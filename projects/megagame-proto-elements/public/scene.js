// The 64x64x48 test scene from Prototype 0 (Engine.Server/Scenes/TestScene.cs), block for
// block, plus the bench scenarios (Sandbox/Bench.cs) as the same player tool actions.
import { Materials, Reactions, World } from './sim.js'
import { MATERIALS, REACTIONS } from './data.js'

export const SX = 64, SY = 48, SZ = 64
export const GROUND = 4
export const WARM_UP_TICKS = 600
const LIFT_CEILING = 64

export function buildScene ({ warmUp = true, seed = 20261205 } = {}) {
  const materials = new Materials(MATERIALS)
  const reactions = new Reactions(REACTIONS, materials)
  const w = new World({ sx: SX, sy: SY, sz: SZ, materials, reactions, seed })
  const set = (x, y, z, key) => {
    const m = materials.get(key)
    w.setBlock(x, y, z, m.id, Number.isNaN(m.spawnTemperature) ? w.ambient : m.spawnTemperature)
  }
  const fill = (x0, y0, z0, x1, y1, z1, key) => {
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) set(x, y, z, key)
  }

  fill(0, 0, 0, SX - 1, 0, SZ - 1, 'bedrock')
  fill(0, 1, 0, SX - 1, GROUND - 1, SZ - 1, 'stone')

  const hx = 8, hz = 44
  for (let y = GROUND; y < GROUND + 5; y++) {
    for (let i = 0; i < 7; i++) {
      set(hx + i, y, hz, 'wood'); set(hx + i, y, hz + 6, 'wood')
      set(hx, y, hz + i, 'wood'); set(hx + 6, y, hz + i, 'wood')
    }
  }
  fill(hx + 3, GROUND, hz + 6, hx + 3, GROUND + 1, hz + 6, 'air')
  set(hx, GROUND + 2, hz + 3, 'air'); set(hx + 6, GROUND + 2, hz + 3, 'air')
  fill(hx - 1, GROUND + 5, hz - 1, hx + 7, GROUND + 5, hz + 7, 'wood')
  fill(hx + 1, GROUND + 6, hz + 1, hx + 5, GROUND + 6, hz + 5, 'wood')
  const hutWall = [hx + 6, GROUND + 1, hz + 5]

  const pond = { minX: 22, minY: GROUND - 2, minZ: 42, maxX: 32, maxY: GROUND, maxZ: 51 }
  fill(pond.minX, pond.minY, pond.minZ, pond.maxX - 1, pond.maxY - 1, pond.maxZ - 1, 'water')
  const lava = { minX: 46, minY: GROUND - 2, minZ: 42, maxX: 54, maxY: GROUND, maxZ: 50 }
  fill(lava.minX, lava.minY, lava.minZ, lava.maxX - 1, lava.maxY - 1, lava.maxZ - 1, 'lava')

  fill(35, GROUND, 30, 35, GROUND + 3, 30, 'stone')
  fill(40, GROUND, 30, 40, GROUND + 3, 30, 'stone')
  const beam = { minX: 35, minY: GROUND + 4, minZ: 30, maxX: 41, maxY: GROUND + 5, maxZ: 31 }
  fill(beam.minX, beam.minY, beam.minZ, beam.maxX - 1, beam.maxY - 1, beam.maxZ - 1, 'iron')

  for (let layer = 0; layer < 4; layer++) {
    const r = 3 - layer
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dz) <= r) set(14 + dx, GROUND + layer, 28 + dz, 'sand')
  }

  fill(22, GROUND, 20, 22, GROUND + 4, 20, 'quartz')
  fill(23, GROUND, 21, 23, GROUND + 2, 21, 'quartz')
  fill(21, GROUND, 21, 21, GROUND + 1, 21, 'quartz')
  fill(22, GROUND, 19, 22, GROUND + 1, 19, 'quartz')

  const px = 50, pz = 20
  for (let i = 0; i < 5; i++) {
    fill(px + i, GROUND, pz, px + i, GROUND + 1, pz, 'stone')
    fill(px + i, GROUND, pz + 4, px + i, GROUND + 1, pz + 4, 'stone')
    fill(px, GROUND, pz + i, px, GROUND + 1, pz + i, 'stone')
    fill(px + 4, GROUND, pz + i, px + 4, GROUND + 1, pz + i, 'stone')
  }
  const powder = { minX: px + 1, minY: GROUND, minZ: pz + 1, maxX: px + 4, maxY: GROUND + 2, maxZ: pz + 4 }
  fill(powder.minX, powder.minY, powder.minZ, powder.maxX - 1, powder.maxY - 1, powder.maxZ - 1, 'blastpowder')
  set(px + 2, GROUND + 2, pz + 2, 'blastpowder')

  // The floating island, placed at its balance height like the original. It doesn't move
  // here: structure and rigid bodies were not ported.
  const cells = []
  const box = (x0, y0, z0, x1, y1, z1, k) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) cells.push([x, y, z, k]) }
  box(-1, 0, -1, 1, 0, 1, 'levistone'); box(-2, 1, -2, 2, 1, 2, 'levistone'); box(-3, 2, -3, 3, 2, 3, 'stone')
  box(-1, 3, -1, 1, 3, 1, 'stone'); box(0, -1, 0, 0, -1, 0, 'stone'); box(-1, -2, -1, 1, -2, 1, 'stone')
  box(0, -3, 0, 0, -3, 0, 'stone'); box(4, 2, 0, 5, 2, 0, 'stone'); box(6, 1, 0, 7, 2, 0, 'levistone'); box(6, 1, 1, 7, 2, 1, 'stone')
  let mass = 0, lift = 0, moment = 0
  for (const [, dy, , k] of cells) { const m = materials.get(k); mass += m.density; lift += m.lift; moment += m.density * (dy + 0.5) }
  const baseY = Math.round(LIFT_CEILING * (1 - mass / lift) - moment / mass)
  for (const [dx, dy, dz, k] of cells) set(32 + dx, baseY + dy, 16 + dz, k)

  if (warmUp) w.warmUp(WARM_UP_TICKS)
  w.layout = { hutWall, pond, lava, beam, powder }
  w.changed.clear()
  return w
}

export const SCENARIOS = ['idle', 'pour', 'melt', 'burn', 'blast', 'all']

/** Bench.cs Scenarios.Apply: one-off actions at the start. */
export function applyScenario (w, name) {
  const L = w.layout, all = name === 'all'
  if (name === 'pour' || all) {
    const water = w.mats.idOf('water')
    for (let y = GROUND + 3; y < GROUND + 6; y++) {
      for (let x = L.lava.minX + 2; x < L.lava.maxX - 2; x++) for (let z = L.lava.minZ + 2; z < L.lava.maxZ - 2; z++) w.toolPlace(x, y, z, water)
    }
  }
  if (name === 'burn' || all) w.toolHeat(...L.hutWall, 1, 500)
  if (name === 'blast' || all) w.toolHeat(L.powder.minX + 1, L.powder.minY + 1, L.powder.minZ + 1, 0, 400)
}

/** Bench.cs Scenarios.Hold: the heat tool held on the iron beam for 160 ticks. */
export function holdScenario (w, name, tick) {
  if ((name !== 'melt' && name !== 'all') || tick > 160) return
  const b = w.layout.beam
  w.toolHeat(b.minX + 1, b.minY, b.minZ, 1, 60)
  w.toolHeat(b.maxX - 2, b.minY, b.minZ, 1, 60)
}

/**
 * Runs a scenario with no rendering and returns timings, like `--bench`. `onWindow` gets a
 * row every `window` ticks. Async so a page can stay responsive between windows.
 */
export async function runBench (name, { ticks = 1000, window = 100, onWindow, yieldEvery = 25 } = {}) {
  const t0 = performance.now()
  const w = buildScene()
  const buildMs = performance.now() - t0
  w.tick() // the original's first RunTick before the scenario
  applyScenario(w, name)
  // Browsers coarsen performance.now() (to 0.1-1 ms), so a single tick can't be timed
  // reliably. The average comes from one timer around each window of ticks; per-tick max
  // and the cells/heat split are only as precise as the clock.
  const rows = []
  let max = 0, cells = 0, heat = 0, aCells = 0, aHeat = 0, total = 0, worst = 0, windowStart = performance.now()
  for (let i = 1; i <= ticks; i++) {
    holdScenario(w, name, i)
    const s = performance.now()
    w.tick()
    const ms = performance.now() - s
    max = Math.max(max, ms); worst = Math.max(worst, ms)
    cells += w.stats.cellsMs; heat += w.stats.heatMs; aCells += w.stats.cells; aHeat += w.stats.heat
    if (i % window === 0) {
      const windowMs = performance.now() - windowStart
      total += windowMs
      const row = { from: i - window + 1, to: i, avg: windowMs / window, max, cellsMs: cells / window, heatMs: heat / window, activeCells: Math.round(aCells / window), activeHeat: Math.round(aHeat / window) }
      rows.push(row); onWindow?.(row)
      max = cells = heat = aCells = aHeat = 0
      if (yieldEvery) await new Promise(resolve => setTimeout(resolve, 0))
      windowStart = performance.now()
    }
  }
  return { scenario: name, buildMs, ticks, avg: total / (rows.length * window || 1), worst, rows, world: w }
}
