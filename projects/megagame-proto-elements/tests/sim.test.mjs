// Behaviour checks: the port must reproduce Prototype 0's scene tests (Engine.Tests/SceneTests.cs)
// before its timings mean anything. Run: node --test tests/
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildScene, GROUND, SX, SY, SZ } from '../public/scene.js'

function find (w, key, box = {}) {
  const id = w.mats.idOf(key)
  const b = { minX: 0, minY: 0, minZ: 0, maxX: SX, maxY: SY, maxZ: SZ, ...box }
  const out = []
  for (let y = b.minY; y < b.maxY; y++) for (let z = b.minZ; z < b.maxZ; z++) for (let x = b.minX; x < b.maxX; x++) if (w.getBlock(x, y, z) === id) out.push([x, y, z])
  return out
}
function runUntil (w, done, max) { for (let i = 0; i < max; i++) { if (done()) return true; w.tick() } return done() }

test('the scene stands still until someone touches it', () => {
  const w = buildScene()
  const watched = ['stone', 'wood', 'water', 'lava', 'iron', 'sand', 'quartz', 'levistone', 'blastpowder', 'bedrock']
  const before = Object.fromEntries(watched.map(k => [k, w.count(k)]))
  for (const k of watched) assert.ok(before[k] > 0, k)
  for (let i = 0; i < 2000; i++) w.tick()
  for (const k of watched) assert.equal(w.count(k), before[k], k)
  assert.equal(w.count('steam'), 0)
  assert.equal(w.count('fire'), 0)
  assert.equal(w.cellQueue.n, 0, 'nothing should be moving')
})

test('scenario 1: water on lava makes obsidian and steam that rises and condenses', () => {
  const w = buildScene()
  const pool = w.layout.lava
  const water = w.mats.idOf('water')
  const pourY = GROUND + 3
  for (let x = pool.minX + 2; x < pool.minX + 5; x++) for (let z = pool.minZ + 2; z < pool.minZ + 5; z++) w.toolPlace(x, pourY, z, water)
  let highest = 0, rain = false
  runUntil(w, () => {
    for (const p of find(w, 'steam')) highest = Math.max(highest, p[1])
    rain ||= find(w, 'water', { minY: pourY + 4, minX: pool.minX - 8 }).length > 0
    return rain && highest > 0 && w.count('obsidian') > 0
  }, 1200)
  assert.ok(w.count('obsidian') >= 5, `only ${w.count('obsidian')} obsidian`)
  assert.ok(highest >= pourY + 6, `steam only rose to ${highest}`)
  assert.ok(rain, 'the steam never condensed back to water')
})

test('scenario 2: heated iron melts and flows off the pillars, none lost', () => {
  const w = buildScene()
  const b = w.layout.beam
  assert.equal(w.count('iron'), 6)
  const molten = runUntil(w, () => {
    w.toolHeat(b.minX + 1, b.minY, b.minZ, 1, 60)
    w.toolHeat(b.maxX - 2, b.minY, b.minZ, 1, 60)
    return w.count('molten_iron') >= 3
  }, 600)
  assert.ok(molten, 'the iron never melted')
  for (let i = 0; i < 400; i++) w.tick()
  const fallen = find(w, 'iron', { maxY: b.minY }).length + find(w, 'molten_iron', { maxY: b.minY }).length
  assert.ok(fallen >= 2, 'molten iron should have flowed down')
  assert.equal(w.count('iron') + w.count('molten_iron'), 6)
})

test('scenario 3: the hut burns down and the fire dies', () => {
  const w = buildScene()
  const wood = w.count('wood')
  w.toolHeat(...w.layout.hutWall, 1, 500)
  let mostFire = 0
  const burned = runUntil(w, () => { mostFire = Math.max(mostFire, w.count('fire')); return w.count('wood') <= wood / 20 }, 12000)
  assert.ok(burned, `${w.count('wood')} of ${wood} wood left after ten minutes`)
  assert.ok(mostFire > 20, `only ${mostFire} flames at once`)
  assert.ok(runUntil(w, () => w.count('fire') === 0, 3000), 'the fire should die out')
})

test('scenario 4: blastpowder chain-detonates and breaks the pen', () => {
  const w = buildScene()
  const p = w.layout.powder
  const powder = w.count('blastpowder')
  const penBox = { minX: p.minX - 1, minY: GROUND, minZ: p.minZ - 1, maxX: p.maxX + 1, maxY: GROUND + 2, maxZ: p.maxZ + 1 }
  const pen = find(w, 'stone', penBox).length
  w.toolHeat(p.minX + 1, p.minY + 1, p.minZ + 1, 0, 400)
  assert.ok(runUntil(w, () => w.count('blastpowder') === 0, 400), `${w.count('blastpowder')} of ${powder} powder left`)
  assert.ok(find(w, 'stone', penBox).length < pen / 2, 'the pen should be mostly gone')
})

test('deterministic: same seed, same edits, same world', () => {
  const run = () => {
    const w = buildScene()
    w.toolHeat(...w.layout.hutWall, 1, 500)
    for (let i = 0; i < 300; i++) w.tick()
    let h = 0
    for (let i = 0; i < w.size; i++) h = (h * 31 + w.mat[i]) | 0
    return h
  }
  assert.equal(run(), run())
})
