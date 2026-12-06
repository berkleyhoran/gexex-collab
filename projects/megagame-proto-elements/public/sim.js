// Element simulation: a JavaScript port of the rules in kdizzle's Prototype 0
// (github.com/GongerNonger/voxel-engine, Engine.Core). Same materials, same reaction table,
// same tick order (cells, then heat), same active-set design. Not ported: structural
// support, rigid bodies and levistone lift (the island just sits there), sparse chunk layers
// (one flat array per layer here: 64x48x64 is only 196k cells).
//
// No DOM in this file: it runs in the browser and in Node (bench.mjs, tests).

export const TICKS_PER_SECOND = 20

const HEAT_RATE = 0.1
const WAKE_DELTA = 0.25
const SLEEP_DELTA = 0.002
const BURN_HEATING = 0.03
const FLAME_CHANCE = 0.15
const SPREAD_HEATING = 14
const BURN_STEPS = 32
const FLOW_REACH = 7
const GAS_RISE_CHANCE = 0.75
const BLAST_HEAT = 700
export const MAX_TOOL_TEMPERATURE = 4000

const SOLID = 0, POWDER = 1, LIQUID = 2, GAS = 3
const PHASES = { solid: SOLID, powder: POWDER, liquid: LIQUID, gas: GAS }
export const NONE = 0xffff

// ---------------------------------------------------------------------------- materials

function parseColor (c) {
  const n = parseInt(c.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export class Materials {
  constructor (defs) {
    const empties = defs.filter(d => d.empty)
    if (empties.length !== 1) throw new Error('exactly one material must be empty')
    const ordered = [empties[0], ...defs.filter(d => !d.empty).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)]
    this.byKey = new Map()
    this.all = ordered.map((d, i) => {
      const phase = PHASES[d.phase]
      if (phase === undefined) throw new Error(`${d.id}: unknown phase ${d.phase}`)
      const [r, g, b] = parseColor(d.color)
      const m = {
        id: i, key: d.id, name: d.name || d.id, def: d, r, g, b,
        a: Math.max(0, Math.min(255, Math.round((d.alpha ?? 1) * 255))),
        emission: Math.max(0, Math.min(1, d.emission ?? 0)),
        phase, density: d.density,
        meltingPoint: d.meltingPoint ?? NaN, boilingPoint: d.boilingPoint ?? NaN,
        meltsInto: NONE, boilsInto: NONE, freezesInto: NONE, condensesInto: NONE, burnsInto: NONE,
        latentHeat: d.latentHeat ?? 2,
        heatCapacity: d.heatCapacity, heatConductivity: d.heatConductivity ?? 0,
        flammability: d.flammability ?? 0,
        ignitionTemperature: d.ignitionTemperature ?? Infinity,
        burnTemperature: d.burnTemperature ?? 800, burnTime: d.burnTime ?? 8,
        lift: d.lift ?? 0, isEmpty: !!d.empty, isAnchor: !!d.anchor, isIndestructible: !!d.indestructible,
        viscosity: Math.max(0, Math.min(0.99, d.viscosity ?? 0)),
        spawnTemperature: d.spawnTemperature ?? NaN,
        hasHeatSource: !!d.heatSource, heatSourceTemperature: d.heatSource?.temperature ?? 0,
        heatSourcePower: d.heatSource?.power ?? 0,
        ambientCoupling: Math.max(0, Math.min(1, d.ambientCoupling ?? 0)),
        hotbar: d.hotbar
      }
      m.isSolid = phase === SOLID; m.isPowder = phase === POWDER; m.isLiquid = phase === LIQUID; m.isGas = phase === GAS
      m.isMobile = phase !== SOLID && !m.isEmpty
      m.blocksBodies = phase === SOLID || phase === POWDER
      m.isFlammable = m.flammability > 0
      this.byKey.set(m.key, m)
      return m
    })
    for (const m of this.all) {
      const d = m.def
      for (const [prop, key] of [['meltsInto', d.meltsInto], ['boilsInto', d.boilsInto], ['freezesInto', d.freezesInto],
        ['condensesInto', d.condensesInto], ['burnsInto', d.burnsInto]]) {
        if (!key) continue
        const t = this.byKey.get(key)
        if (!t) throw new Error(`${m.key}: ${prop} names unknown ${key}`)
        m[prop] = t.id
      }
    }
    const n = this.all.length
    this.count = n
    this.conductance = new Float32Array(n * n)
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) {
        const ka = this.all[a].heatConductivity, kb = this.all[b].heatConductivity
        this.conductance[a * n + b] = ka + kb > 0 ? 2 * ka * kb / (ka + kb) : 0
      }
    }
    // hot-loop copies
    this.heatCapacity = Float32Array.from(this.all, m => m.heatCapacity)
  }

  get (key) {
    const m = this.byKey.get(key)
    if (!m) throw new Error(`unknown material ${key}`)
    return m
  }

  idOf (key) { return this.get(key).id }
}

/** Pull a temperature into the range where this material can exist (Material.ClampToStable). */
function clampToStable (m, t) {
  switch (m.phase) {
    case SOLID: case POWDER:
      if (m.meltsInto !== NONE && t > m.meltingPoint) t = m.meltingPoint
      break
    case LIQUID:
      if (m.freezesInto !== NONE && t < m.meltingPoint) t = m.meltingPoint
      if (m.boilsInto !== NONE && t > m.boilingPoint) t = m.boilingPoint
      break
    case GAS:
      if (m.condensesInto !== NONE && t < m.boilingPoint) t = m.boilingPoint
      break
  }
  return t
}

// ---------------------------------------------------------------------------- reactions

export class Reactions {
  constructor (file, mats) {
    const n = mats.count
    this.self = new Array(n).fill(null)
    this.pair = new Map()
    this.reactive = new Uint8Array(n)
    this.thermalWake = new Float32Array(n).fill(Infinity)
    const groups = {}
    for (const [k, v] of Object.entries(file.groups || {})) groups[k.startsWith('@') ? k : '@' + k] = v
    const builtIn = {
      '@flammable': m => m.isFlammable, '@solid': m => m.isSolid, '@powder': m => m.isPowder,
      '@liquid': m => m.isLiquid, '@gas': m => m.isGas && !m.isEmpty
    }
    const one = t => {
      t = t.trim()
      if (t.toUpperCase() === 'UNCHANGED') return NONE
      if (t.toUpperCase() === 'EMPTY') return 0
      return mats.idOf(t.toLowerCase())
    }
    const many = t => {
      t = t.trim()
      if (!t.startsWith('@')) return [one(t)]
      if (groups[t]) return groups[t].map(one)
      if (builtIn[t.toLowerCase()]) return mats.all.filter(builtIn[t.toLowerCase()]).map(m => m.id)
      throw new Error(`unknown group ${t}`)
    }
    const mirrored = []
    for (const def of file.reactions) {
      const flags = new Set((def.flags || '').split('|').map(s => s.trim().toUpperCase()).filter(Boolean))
      const actives = many(def.materialA)
      const resultA = one(def.resultA ?? 'UNCHANGED')
      const minT = def.minTemperature ?? -Infinity
      const base = {
        probability: def.probability ?? 1000, minTemperature: minT, heat: def.heat ?? 0,
        heatLimit: def.heatLimit ?? null, explosionRadius: def.explosionRadius ?? 0
      }
      if (flags.has('SELF_ONLY')) {
        for (const a of actives) {
          if (a === 0) continue
          ;(this.self[a] ||= []).push({ ...base, resultActive: resultA, resultNeighbour: NONE, gateOnNeighbour: false })
          this.reactive[a] = 1
          if (def.minTemperature != null) this.thermalWake[a] = Math.min(this.thermalWake[a], minT)
        }
        continue
      }
      const neighbours = many(def.materialB)
      const resultB = one(def.resultB ?? 'UNCHANGED')
      for (const a of actives) {
        for (const b of neighbours) {
          if (a === b || a === 0) continue
          this._add(a, b, { ...base, resultActive: resultA, resultNeighbour: resultB, gateOnNeighbour: false })
          this.reactive[a] = 1
          if (def.minTemperature != null) this.thermalWake[a] = Math.min(this.thermalWake[a], minT)
          if (flags.has('SYMMETRIC') && b !== 0) {
            mirrored.push([b, a, { ...base, resultActive: resultB, resultNeighbour: resultA, gateOnNeighbour: true }])
          }
        }
      }
    }
    for (const [active, neighbour, rule] of mirrored) {
      if (mats.all[active].isMobile || this.reactive[active]) this._add(active, neighbour, rule)
    }
    for (const [active] of mirrored) if (mats.all[active].isMobile) this.reactive[active] = 1
  }

  _add (a, b, rule) {
    const key = (a << 16) | b
    if (!this.pair.has(key)) this.pair.set(key, [])
    this.pair.get(key).push(rule)
  }

  pairRules (a, b) { return this.pair.get((a << 16) | b) }
}

// ---------------------------------------------------------------------------- random

/** Seeded, deterministic (mulberry32). The C# version uses xorshift64*; any good PRNG will do. */
export class SimRandom {
  constructor (seed) { this.s = seed >>> 0 || 0x9e3779b9 }
  float () {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  next (max) { return (this.float() * max) | 0 }
  chance (p) { return this.float() < p }
}

// ---------------------------------------------------------------------------- the world

const FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]

/** A growable list of cell indices (the C# List<long> queues). */
class IndexList {
  constructor (cap = 1024) { this.a = new Int32Array(cap); this.n = 0 }
  push (v) {
    if (this.n === this.a.length) { const b = new Int32Array(this.a.length * 2); b.set(this.a); this.a = b }
    this.a[this.n++] = v
  }
}

/**
 * One dimension with gravity along -y. Index = (y * sz + z) * sx + x, so sorting indices
 * sorts by height, which is what "lowest first" needs.
 */
export class World {
  constructor ({ sx, sy, sz, materials, reactions, seed = 20261205, ambient = 20 }) {
    Object.assign(this, { sx, sy, sz, ambient })
    this.mats = materials
    this.reactions = reactions
    this.rng = new SimRandom(seed)
    const n = sx * sy * sz
    this.size = n
    this.mat = new Uint16Array(n)
    this.temp = new Float32Array(n).fill(ambient)
    this.burned = new Uint8Array(n)
    this.cellBit = new Uint8Array(n)
    this.heatBit = new Uint8Array(n)
    this.cellQueue = new IndexList(); this.cellSpare = new IndexList()
    this.heatQueue = new IndexList(); this.heatSpare = new IndexList()
    this.changed = new Set()
    this.dirty = true
    this.tickCount = 0
    this.stats = { cellsMs: 0, heatMs: 0, cells: 0, heat: 0 }
    this._delta = new Float32Array(1024)
    this._before = new Float32Array(1024)
  }

  idx (x, y, z) { return (y * this.sz + z) * this.sx + x }
  inBounds (x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.sx && y < this.sy && z < this.sz }
  xyz (i) {
    const x = i % this.sx, r = (i - x) / this.sx, z = r % this.sz
    return [x, (r - z) / this.sz, z]
  }

  getBlock (x, y, z) { return this.inBounds(x, y, z) ? this.mat[this.idx(x, y, z)] : 0 }
  getTemperature (x, y, z) { return this.inBounds(x, y, z) ? this.temp[this.idx(x, y, z)] : this.ambient }
  materialAt (x, y, z) { return this.mats.all[this.getBlock(x, y, z)] }

  /** Dimension.SetBlock: keeps the cell's temperature unless one is given, clamped to the new material's stable range. */
  setBlock (x, y, z, id, temperature = NaN) {
    if (!this.inBounds(x, y, z)) return false
    const i = this.idx(x, y, z)
    const old = this.mat[i]
    const m = this.mats.all[id]
    const current = this.temp[i]
    const target = clampToStable(m, Number.isNaN(temperature) ? current : temperature)
    if (old === id && target === current) return false
    if (target !== current) this.writeTemperature(i, target)
    this.wakeHeat(x, y, z)
    if (old === id) return true
    this.mat[i] = id
    this.burned[i] = 0
    this.changed.add(i)
    this.dirty = true
    this.wakeAround(x, y, z)
    return true
  }

  swapBlocks (ax, ay, az, bx, by, bz) {
    const ia = this.idx(ax, ay, az), ib = this.idx(bx, by, bz)
    const ma = this.mat[ia]; this.mat[ia] = this.mat[ib]; this.mat[ib] = ma
    const ba = this.burned[ia]; this.burned[ia] = this.burned[ib]; this.burned[ib] = ba
    const ta = this.temp[ia], tb = this.temp[ib]
    if (ta !== tb) {
      this.writeTemperature(ia, tb); this.writeTemperature(ib, ta)
      this.wakeHeat(ax, ay, az); this.wakeHeat(bx, by, bz)
    }
    this.changed.add(ia); this.changed.add(ib)
    this.dirty = true
    this.wakeAround(ax, ay, az)
    this.wakeAround(bx, by, bz)
  }

  writeTemperature (i, t) { this.temp[i] = t < -273.15 ? -273.15 : t }

  setTemperature (x, y, z, t) {
    if (!this.inBounds(x, y, z)) return
    this.writeTemperature(this.idx(x, y, z), t)
    this.wakeHeat(x, y, z)
  }

  addTemperature (x, y, z, d) {
    if (d !== 0 && this.inBounds(x, y, z)) this.setTemperature(x, y, z, this.temp[this.idx(x, y, z)] + d)
  }

  wakeCell (x, y, z) {
    if (!this.inBounds(x, y, z)) return
    const i = this.idx(x, y, z)
    const id = this.mat[i]
    if (id === 0) return
    if (!this.mats.all[id].isMobile && !this.reactions.reactive[id]) return
    if (this.cellBit[i]) return
    this.cellBit[i] = 1
    this.cellQueue.push(i)
  }

  wakeAround (x, y, z) {
    for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) this.wakeCell(x + dx, y + dy, z + dz)
  }

  wakeHeat (x, y, z) {
    if (!this.inBounds(x, y, z)) return
    const i = this.idx(x, y, z)
    if (this.heatBit[i]) return
    this.heatBit[i] = 1
    this.heatQueue.push(i)
  }

  count (key) {
    const id = this.mats.idOf(key)
    let n = 0
    for (let i = 0; i < this.size; i++) if (this.mat[i] === id) n++
    return n
  }

  // ------------------------------------------------------------------------ the tick

  tick () {
    const t0 = performance.now()
    this.cellsTick()
    const t1 = performance.now()
    this.heatTick(true)
    const t2 = performance.now()
    this.stats.cellsMs = t1 - t0
    this.stats.heatMs = t2 - t1
    this.tickCount++
  }

  /** Simulator.Initialise: heat only, nothing may melt, burn or react. */
  warmUp (ticks) { for (let i = 0; i < ticks; i++) this.heatTick(false) }

  // --- CellularSystem
  cellsTick () {
    const list = this.cellQueue
    this.cellQueue = this.cellSpare
    const n = list.n
    this.stats.cells = n
    if (n === 0) { this.cellSpare = list; return }
    const keys = list.a.slice(0, n)
    for (let k = 0; k < n; k++) this.cellBit[keys[k]] = 0
    list.n = 0
    this.cellSpare = list
    keys.sort() // Int32Array sort is numeric: lowest y first
    for (let k = 0; k < n; k++) this.cellUpdate(keys[k], false)
    for (let k = n - 1; k >= 0; k--) this.cellUpdate(keys[k], true)
  }

  cellUpdate (i, gasPass) {
    const id = this.mat[i]
    if (id === 0) return
    const m = this.mats.all[id]
    if (m.isGas !== gasPass) return
    const [x, y, z] = this.xyz(i)
    if (this.reactions.reactive[id] && this.react(x, y, z, id)) return
    if (!m.isMobile) return
    if (m.viscosity > 0 && this.rng.chance(m.viscosity)) { this.wakeCell(x, y, z); return }
    if (m.phase === POWDER) this.movePowder(x, y, z, m)
    else if (m.phase === LIQUID) this.moveLiquid(x, y, z, m)
    else if (m.phase === GAS) this.moveGas(x, y, z, m)
  }

  canSinkInto (mover, x, y, z) {
    if (!this.inBounds(x, y, z)) return false
    const t = this.mats.all[this.mat[this.idx(x, y, z)]]
    if (t.isGas) return true
    return t.isLiquid && t.id !== mover.id && t.density < mover.density
  }

  isGasAt (x, y, z) { return this.inBounds(x, y, z) && this.mats.all[this.mat[this.idx(x, y, z)]].isGas }

  movePowder (x, y, z, m) {
    if (this.canSinkInto(m, x, y - 1, z)) return this.swapBlocks(x, y, z, x, y - 1, z)
    const r = this.rng.next(4)
    for (let s = 0; s < 4; s++) {
      const [dx, , dz] = SIDES[(r + s) & 3]
      if (!this.canSinkInto(m, x + dx, y, z + dz)) continue
      if (this.canSinkInto(m, x + dx, y - 1, z + dz)) return this.swapBlocks(x, y, z, x + dx, y - 1, z + dz)
    }
  }

  moveLiquid (x, y, z, m) {
    if (this.canSinkInto(m, x, y - 1, z)) return this.swapBlocks(x, y, z, x, y - 1, z)
    const r = this.rng.next(4)
    for (let s = 0; s < 4; s++) {
      const [dx, , dz] = SIDES[(r + s) & 3]
      if (!this.isGasAt(x + dx, y, z + dz)) continue
      if (this.canSinkInto(m, x + dx, y - 1, z + dz)) return this.swapBlocks(x, y, z, x + dx, y - 1, z + dz)
    }
    const pressured = this.materialAt(x, y + 1, z).isLiquid
    let best = -1, bestDistance = Infinity
    for (let s = 0; s < 4; s++) {
      const d = (r + s) & 3
      const [dx, , dz] = SIDES[d]
      for (let t = 1; t <= FLOW_REACH; t++) {
        const cx = x + dx * t, cz = z + dz * t
        if (!this.isGasAt(cx, y, cz)) break
        if (this.canSinkInto(m, cx, y - 1, cz)) {
          if (t < bestDistance) { bestDistance = t; best = d }
          break
        }
      }
    }
    if (best < 0 && pressured) {
      for (let s = 0; s < 4; s++) {
        const d = (r + s) & 3
        if (this.isGasAt(x + SIDES[d][0], y, z + SIDES[d][2])) { best = d; break }
      }
    }
    if (best >= 0) this.swapBlocks(x, y, z, x + SIDES[best][0], y, z + SIDES[best][2])
  }

  moveGas (x, y, z, m) {
    const canRiseInto = (tx, ty, tz) => {
      if (!this.inBounds(tx, ty, tz)) return false
      const t = this.mats.all[this.mat[this.idx(tx, ty, tz)]]
      return t.isGas && t.density > m.density
    }
    if (this.rng.chance(GAS_RISE_CHANCE) && canRiseInto(x, y + 1, z)) return this.swapBlocks(x, y, z, x, y + 1, z)
    const [dx, , dz] = SIDES[this.rng.next(4)]
    if (canRiseInto(x + dx, y, z + dz)) return this.swapBlocks(x, y, z, x + dx, y, z + dz)
    this.wakeCell(x, y, z) // a gas never comes to rest
  }

  react (x, y, z, id) {
    const table = this.reactions, rng = this.rng
    let waiting = false
    let own = NaN
    const self = table.self[id]
    if (self) {
      for (const rule of self) {
        if (rule.minTemperature !== -Infinity) {
          if (Number.isNaN(own)) own = this.getTemperature(x, y, z)
          if (own < rule.minTemperature) continue
        }
        waiting = true
        if (rng.next(1000) >= rule.probability) continue
        this.applyRule(rule, x, y, z, null)
        return true
      }
    }
    const r = rng.next(6)
    for (let s = 0; s < 6; s++) {
      const [dx, dy, dz] = FACES[(r + s) % 6]
      const nx = x + dx, ny = y + dy, nz = z + dz
      if (!this.inBounds(nx, ny, nz)) continue
      const rules = table.pairRules(id, this.mat[this.idx(nx, ny, nz)])
      if (!rules) continue
      for (const rule of rules) {
        if (rule.minTemperature !== -Infinity) {
          let t
          if (rule.gateOnNeighbour) t = this.getTemperature(nx, ny, nz)
          else { if (Number.isNaN(own)) own = this.getTemperature(x, y, z); t = own }
          if (t < rule.minTemperature) continue
        }
        waiting = true
        if (rng.next(1000) >= rule.probability) continue
        this.applyRule(rule, x, y, z, [nx, ny, nz])
        return true
      }
    }
    if (waiting) this.wakeCell(x, y, z)
    return false
  }

  applyRule (rule, x, y, z, n) {
    if (n && rule.resultNeighbour !== NONE) this.setBlock(n[0], n[1], n[2], rule.resultNeighbour)
    if (rule.resultActive !== NONE) this.setBlock(x, y, z, rule.resultActive)
    else this.wakeCell(x, y, z)
    if (rule.heat !== 0) {
      this.addRuleHeat(rule, x, y, z)
      if (n) this.addRuleHeat(rule, n[0], n[1], n[2])
    }
    if (rule.explosionRadius > 0) this.detonate(x, y, z, rule.explosionRadius)
  }

  addRuleHeat (rule, x, y, z) {
    let heat = rule.heat
    if (heat > 0 && rule.heatLimit != null) heat = Math.min(heat, rule.heatLimit - this.getTemperature(x, y, z))
    if (heat > 0 || rule.heat < 0) this.addTemperature(x, y, z, heat)
  }

  // --- Explosions
  detonate (cx, cy, cz, radius) {
    const reach = radius + 1.5
    const box = Math.ceil(reach)
    for (let dy = -box; dy <= box; dy++) {
      for (let dz = -box; dz <= box; dz++) {
        for (let dx = -box; dx <= box; dx++) {
          const distance = Math.sqrt(dx * dx + dy * dy + dz * dz)
          if (distance > reach) continue
          const x = cx + dx, y = cy + dy, z = cz + dz
          if (!this.inBounds(x, y, z)) continue
          const id = this.mat[this.idx(x, y, z)]
          const m = this.mats.all[id]
          if (distance <= radius && !m.isGas && !m.isIndestructible) {
            const isVolatile = this.reactions.thermalWake[id] !== Infinity
            const destroyed = distance <= radius * 0.75 || this.rng.chance((radius - distance) / (radius * 0.25 + 0.001))
            if (!isVolatile && destroyed) this.setBlock(x, y, z, 0)
          }
          this.addTemperature(x, y, z, BLAST_HEAT * (1 - distance / reach))
        }
      }
    }
  }

  // --- HeatSystem
  heatTick (transitions) {
    const list = this.heatQueue
    this.heatQueue = this.heatSpare
    if (list.n === 0) { this.heatSpare = list; this.stats.heat = 0; return }
    const mats = this.mats, all = mats.all, nm = mats.count
    const mat = this.mat, temp = this.temp, heatBit = this.heatBit
    const sx = this.sx, sy = this.sy, sz = this.sz, plane = sx * sz

    // Pass 0: the front of a warm region moves out by one block.
    const queued = list.n
    for (let k = 0; k < queued; k++) {
      const i = list.a[k]
      const x = i % sx, z = ((i - x) / sx) % sz, y = (i - x - z * sx) / plane
      const t = temp[i]
      for (let f = 0; f < 6; f++) {
        const d = FACES[f]
        const nx = x + d[0], ny = y + d[1], nz = z + d[2]
        if (nx < 0 || ny < 0 || nz < 0 || nx >= sx || ny >= sy || nz >= sz) continue
        const j = i + d[0] + d[1] * plane + d[2] * sx
        if (heatBit[j]) continue
        if (Math.abs(temp[j] - t) <= WAKE_DELTA) continue
        heatBit[j] = 1
        list.push(j)
      }
    }

    const n = list.n
    this.stats.heat = n
    if (this._delta.length < n) { this._delta = new Float32Array(n * 2); this._before = new Float32Array(n * 2) }
    const delta = this._delta, before = this._before
    const cond = mats.conductance, cap = mats.heatCapacity

    // Pass 1: flows, from old temperatures only.
    for (let k = 0; k < n; k++) {
      const i = list.a[k]
      const x = i % sx, z = ((i - x) / sx) % sz, y = (i - x - z * sx) / plane
      const id = mat[i]
      const capacity = cap[id]
      const t = temp[i]
      let flow = 0
      for (let f = 0; f < 6; f++) {
        const d = FACES[f]
        const nx = x + d[0], ny = y + d[1], nz = z + d[2]
        if (nx < 0 || ny < 0 || nz < 0 || nx >= sx || ny >= sy || nz >= sz) continue
        const j = i + d[0] + d[1] * plane + d[2] * sx
        if (!heatBit[j]) continue
        const tn = temp[j]
        if (tn === t) continue
        const nid = mat[j]
        const g = Math.min(cond[id * nm + nid] * HEAT_RATE, Math.min(capacity, cap[nid]) / 7)
        flow += g * (tn - t)
      }
      before[k] = t
      delta[k] = flow / capacity
    }

    // Pass 2: apply, then everything that depends on the new temperature.
    const ambient = this.ambient
    for (let k = 0; k < n; k++) {
      const i = list.a[k]
      const x = i % sx, z = ((i - x) / sx) % sz, y = (i - x - z * sx) / plane
      heatBit[i] = 0
      const id = mat[i]
      const m = all[id]
      let t = temp[i] + delta[k]
      if (m.hasHeatSource && t < m.heatSourceTemperature) t = Math.min(m.heatSourceTemperature, t + m.heatSourcePower / m.heatCapacity)
      if (m.ambientCoupling > 0) {
        t += (ambient - t) * m.ambientCoupling
        if (Math.abs(t - ambient) < 0.05) t = ambient
      }
      let burning = false, burnedOut = false
      if (transitions && m.isFlammable && t >= m.ignitionTemperature) {
        const r = this.burn(x, y, z, i, m, t)
        burning = r.burning; burnedOut = r.burnedOut; t = r.t
      }
      this.writeTemperature(i, t)
      if (burning || Math.abs(temp[i] - before[k]) > SLEEP_DELTA) this.wakeHeat(x, y, z)
      if (!transitions) continue
      if (burnedOut) { this.setBlock(x, y, z, m.burnsInto === NONE ? 0 : m.burnsInto, t); continue }
      if (this.tryChangePhase(x, y, z, m, temp[i])) continue
      if (temp[i] >= this.reactions.thermalWake[id]) this.wakeCell(x, y, z)
    }
    list.n = 0
    this.heatSpare = list
  }

  burn (x, y, z, i, m, t) {
    const rng = this.rng
    let open = 0, px = 0, py = 0, pz = 0
    for (const [dx, dy, dz] of FACES) {
      const nx = x + dx, ny = y + dy, nz = z + dz
      if (!this.inBounds(nx, ny, nz) || !this.mats.all[this.mat[this.idx(nx, ny, nz)]].isEmpty) continue
      open++
      if (rng.next(open) === 0) { px = nx; py = ny; pz = nz }
    }
    if (open === 0) return { burning: false, burnedOut: false, t }
    for (const [dx, dy, dz] of FACES) {
      const nx = x + dx, ny = y + dy, nz = z + dz
      if (!this.inBounds(nx, ny, nz)) continue
      const nb = this.mats.all[this.mat[this.idx(nx, ny, nz)]]
      if (nb.isFlammable && this.getTemperature(nx, ny, nz) < nb.ignitionTemperature) this.addTemperature(nx, ny, nz, SPREAD_HEATING * nb.flammability)
    }
    if (t < m.burnTemperature) t += (m.burnTemperature - t) * BURN_HEATING
    if (m.burnsInto !== NONE && this.mats.all[m.burnsInto].isGas && rng.chance(FLAME_CHANCE)) this.setBlock(px, py, pz, m.burnsInto, m.burnTemperature)
    let burnedOut = false
    if (rng.chance(BURN_STEPS / (m.burnTime * TICKS_PER_SECOND))) {
      this.burned[i]++
      burnedOut = this.burned[i] >= BURN_STEPS
    }
    return { burning: true, burnedOut, t }
  }

  tryChangePhase (x, y, z, m, t) {
    const latent = m.latentHeat
    switch (m.phase) {
      case SOLID: case POWDER:
        if (m.meltsInto !== NONE && t >= m.meltingPoint + latent) return this.setBlock(x, y, z, m.meltsInto, Math.max(m.meltingPoint, t - latent))
        break
      case LIQUID:
        if (m.boilsInto !== NONE && t >= m.boilingPoint + latent) return this.setBlock(x, y, z, m.boilsInto, Math.max(m.boilingPoint, t - latent))
        if (m.freezesInto !== NONE && t <= m.meltingPoint - latent) return this.setBlock(x, y, z, m.freezesInto, Math.min(m.meltingPoint, t + latent))
        break
      case GAS:
        if (m.condensesInto !== NONE && t <= m.boilingPoint - latent) return this.setBlock(x, y, z, m.condensesInto, Math.min(m.boilingPoint, t + latent))
        break
    }
    return false
  }

  // ------------------------------------------------------------------------ player tools
  // (GameServer.SetBlock / ChangeTemperature / ClearArea)

  toolPlace (x, y, z, id) {
    if (!this.inBounds(x, y, z)) return
    const existing = this.materialAt(x, y, z)
    if (existing.isIndestructible) return
    const wanted = this.mats.all[id]
    if (wanted.isEmpty) { this.setBlock(x, y, z, 0); return }
    if (existing.blocksBodies) return
    this.setBlock(x, y, z, id, Number.isNaN(wanted.spawnTemperature) ? this.ambient : wanted.spawnTemperature)
  }

  toolHeat (cx, cy, cz, radius, degrees) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dz = -radius; dz <= radius; dz++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const x = cx + dx, y = cy + dy, z = cz + dz
          if (!this.inBounds(x, y, z) || this.materialAt(x, y, z).isEmpty) continue
          const t = Math.min(this.getTemperature(x, y, z) + degrees, MAX_TOOL_TEMPERATURE)
          this.setTemperature(x, y, z, t)
          this.wakeCell(x, y, z)
        }
      }
    }
  }
}
