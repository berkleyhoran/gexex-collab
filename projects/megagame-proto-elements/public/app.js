// Interactive view: a tiny WebGL2 voxel renderer (visible faces only, rebuilt when blocks
// change), touch orbit/zoom, the player tools from Prototype 0, and the phone bench.
import { TICKS_PER_SECOND } from './sim.js'
import { buildScene, applyScenario, SX, SY, SZ } from './scene.js'

const canvas = document.getElementById('c')
const gl = canvas.getContext('webgl2', { antialias: true })
const $ = id => document.getElementById(id)
if (!gl) { $('stats').textContent = 'WebGL2 not available on this browser'; throw new Error('no webgl2') }

let world = buildScene()
const M = world.mats

// ------------------------------------------------------------------------------ GL

const VS = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec4 aCol; layout(location=2) in float aShade;
uniform mat4 uVP; out vec4 vCol; out float vShade; out float vDist;
void main(){ gl_Position = uVP * vec4(aPos,1.0); vCol = aCol; vShade = aShade; vDist = gl_Position.w; }`
const FS = `#version 300 es
precision mediump float; in vec4 vCol; in float vShade; in float vDist; out vec4 o;
uniform vec3 uFog; uniform vec2 uFogRange;
void main(){
  vec3 c = vCol.rgb * vShade;
  float f = clamp((vDist - uFogRange.x) / (uFogRange.y - uFogRange.x), 0.0, 1.0) * 0.85;
  o = vec4(mix(c, uFog, f), 1.0);
}`
function shader (type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
  return s
}
const prog = gl.createProgram()
gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog)
const uVP = gl.getUniformLocation(prog, 'uVP'), uFog = gl.getUniformLocation(prog, 'uFog'), uFogRange = gl.getUniformLocation(prog, 'uFogRange')
const vao = gl.createVertexArray(), vbo = gl.createBuffer()
gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
// x y z (f32) | r g b a (u8 norm) | shade (f32)  = 20 bytes
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0)
gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 20, 12)
gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16)
gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE)

// face corners (counter-clockwise seen from outside) and a fixed light per face
const FACE = [
  { d: [1, 0, 0], v: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], s: 0.78 },
  { d: [-1, 0, 0], v: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]], s: 0.62 },
  { d: [0, 1, 0], v: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]], s: 1.0 },
  { d: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], s: 0.45 },
  { d: [0, 0, 1], v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], s: 0.88 },
  { d: [0, 0, -1], v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], s: 0.7 }
]
const ORDER = [0, 1, 2, 0, 2, 3]
let buf = new ArrayBuffer(20 * 6 * 200000), f32 = new Float32Array(buf), u8 = new Uint8Array(buf)
let vertCount = 0, meshMs = 0
let view = 'materials'

function heatColor (t) {
  // cold blue -> ambient grey -> red -> yellow -> white
  if (t < 20) { const k = Math.min(1, (20 - t) / 60); return [140 - 100 * k, 150 - 60 * k, 170 + 85 * k] }
  const k = Math.min(1, (t - 20) / 1800)
  if (k < 0.33) { const q = k / 0.33; return [140 + 115 * q, 150 - 110 * q, 170 - 140 * q] }
  if (k < 0.66) { const q = (k - 0.33) / 0.33; return [255, 40 + 180 * q, 30] }
  const q = (k - 0.66) / 0.34; return [255, 220 + 35 * q, 30 + 225 * q]
}

function solidFor (id) { const m = M.all[id]; return !m.isEmpty && m.a === 255 }
function rebuildMesh () {
  const t0 = performance.now()
  const mat = world.mat, temp = world.temp, all = M.all
  let v = 0
  const push = (x, y, z, r, g, b, a, s) => {
    if ((v + 1) * 20 > buf.byteLength) { const nb = new ArrayBuffer(buf.byteLength * 2); new Uint8Array(nb).set(u8); buf = nb; f32 = new Float32Array(buf); u8 = new Uint8Array(buf) }
    const o = v * 5; f32[o] = x; f32[o + 1] = y; f32[o + 2] = z
    const b8 = v * 20 + 12; u8[b8] = r; u8[b8 + 1] = g; u8[b8 + 2] = b; u8[b8 + 3] = a
    f32[o + 4] = s; v++
  }
  for (let y = 0; y < SY; y++) {
    for (let z = 0; z < SZ; z++) {
      for (let x = 0; x < SX; x++) {
        const i = (y * SZ + z) * SX + x
        const id = mat[i]
        if (id === 0) continue
        const m = all[id]
        let r = m.r, g = m.g, b = m.b
        if (view === 'temperature') [r, g, b] = heatColor(temp[i])
        else if (m.emission > 0) { const e = 1 + m.emission * 0.35; r = Math.min(255, r * e); g = Math.min(255, g * e); b = Math.min(255, b * e) }
        const glow = m.emission > 0.5 && view !== 'temperature'
        const opaque = solidFor(id)
        for (const f of FACE) {
          const nx = x + f.d[0], ny = y + f.d[1], nz = z + f.d[2]
          let nid = 0
          if (nx >= 0 && ny >= 0 && nz >= 0 && nx < SX && ny < SY && nz < SZ) nid = mat[(ny * SZ + nz) * SX + nx]
          if (nid === id) continue
          if (nid !== 0 && solidFor(nid)) continue
          if (!opaque && nid !== 0 && !solidFor(nid) && !all[nid].isEmpty) continue
          const s = glow ? 1.15 : f.s
          for (const k of ORDER) { const c = f.v[k]; push(x + c[0], y + c[1], z + c[2], r, g, b, 255, s) }
        }
      }
    }
  }
  vertCount = v
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
  gl.bufferData(gl.ARRAY_BUFFER, u8.subarray(0, v * 20), gl.DYNAMIC_DRAW)
  meshMs = performance.now() - t0
}

// ------------------------------------------------------------------------------ camera

const cam = { yaw: 0.785, pitch: 0.62, dist: 92, target: [32, 8, 32] }
{ const a = innerWidth / innerHeight; if (a < 1) cam.dist = Math.min(155, 92 / (a + 0.12)) }
function viewProj () {
  const w = canvas.width, h = canvas.height
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch)
  const eye = [cam.target[0] + cam.dist * cp * Math.sin(cam.yaw), cam.target[1] + cam.dist * sp, cam.target[2] + cam.dist * cp * Math.cos(cam.yaw)]
  const f = norm(sub(cam.target, eye)), s = norm(cross(f, [0, 1, 0])), u = cross(s, f)
  const viewM = [s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dot(s, eye), -dot(u, eye), dot(f, eye), 1]
  const fov = 50 * Math.PI / 180, a = w / h, n = 0.5, fa = 400, t = 1 / Math.tan(fov / 2)
  const proj = [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0]
  return { vp: mul(proj, viewM), eye, f, s, u, t, a }
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
function mul (a, b) {
  const o = new Array(16).fill(0)
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]
  return o
}

/** The block under a screen point and the empty cell in front of it (voxel DDA). */
function pick (px, py) {
  const { eye, f, s, u, t, a } = viewProj()
  const nx = (px / canvas.clientWidth) * 2 - 1, ny = 1 - (py / canvas.clientHeight) * 2
  const dir = norm([f[0] + s[0] * nx * a / t + u[0] * ny / t, f[1] + s[1] * nx * a / t + u[1] * ny / t, f[2] + s[2] * nx * a / t + u[2] * ny / t])
  let x = Math.floor(eye[0]), y = Math.floor(eye[1]), z = Math.floor(eye[2])
  const step = dir.map(Math.sign)
  const tDelta = dir.map(d => d === 0 ? Infinity : Math.abs(1 / d))
  const tMax = [0, 1, 2].map(k => {
    const p = eye[k], c = [x, y, z][k]
    return dir[k] > 0 ? (c + 1 - p) * tDelta[k] : dir[k] < 0 ? (p - c) * tDelta[k] : Infinity
  })
  let prev = null
  for (let i = 0; i < 400; i++) {
    if (world.inBounds(x, y, z)) {
      const id = world.getBlock(x, y, z)
      if (id !== 0 && !M.all[id].isGas) return { hit: [x, y, z], before: prev }
    }
    prev = [x, y, z]
    const k = tMax[0] < tMax[1] ? (tMax[0] < tMax[2] ? 0 : 2) : (tMax[1] < tMax[2] ? 1 : 2)
    if (k === 0) { x += step[0]; tMax[0] += tDelta[0] } else if (k === 1) { y += step[1]; tMax[1] += tDelta[1] } else { z += step[2]; tMax[2] += tDelta[2] }
  }
  return null
}

// ------------------------------------------------------------------------------ UI

const TOOLS = [['heat', '🔥 Heat'], ['cool', '❄️ Cool'], ['place', '➕ Place'], ['dig', '⛏ Remove']]
let tool = 'heat', placeId = M.idOf('water'), paused = false
function btn (parent, html, onClick, on = false) {
  const b = document.createElement('button'); b.innerHTML = html; b.onclick = onClick; if (on) b.classList.add('on'); parent.append(b); return b
}
function renderBar () {
  const tools = $('tools'), mats = $('mats'), acts = $('acts')
  tools.innerHTML = mats.innerHTML = acts.innerHTML = ''
  for (const [k, label] of TOOLS) btn(tools, label, () => { tool = k; renderBar() }, tool === k)
  btn(tools, view === 'temperature' ? '🌡 Temp view' : '🎨 Material view', () => { view = view === 'temperature' ? 'materials' : 'temperature'; world.dirty = true; renderBar() })
  const placeable = M.all.filter(m => m.hotbar != null).sort((a, b) => a.hotbar - b.hotbar)
  for (const m of placeable) btn(mats, `<span class="sw" style="background:rgb(${m.r},${m.g},${m.b})"></span>${m.name}`, () => { placeId = m.id; tool = 'place'; renderBar() }, tool === 'place' && placeId === m.id)
  btn(acts, '💧 Pour on lava', () => applyScenario(world, 'pour'))
  btn(acts, '🏠 Burn hut', () => applyScenario(world, 'burn'))
  btn(acts, '💥 Blast', () => applyScenario(world, 'blast'))
  btn(acts, '🔩 Melt beam', () => { meltTicks = 160 })
  btn(acts, paused ? '▶ Resume' : '⏸ Pause', () => { paused = !paused; renderBar() })
  btn(acts, '↺ Reset', () => { world = buildScene(); meltTicks = 0 })
  btn(acts, '⏱ Phone bench', startBench)
}
renderBar()

let meltTicks = 0
function useTool (px, py) {
  const p = pick(px, py)
  if (!p) return
  const [x, y, z] = p.hit
  if (tool === 'heat') world.toolHeat(x, y, z, 1, 250)
  else if (tool === 'cool') world.toolHeat(x, y, z, 1, -120)
  else if (tool === 'dig') world.toolPlace(x, y, z, 0)
  else if (tool === 'place' && p.before) world.toolPlace(...p.before, placeId)
}

// touch: one finger drags to orbit (or taps to use the tool), two fingers pinch to zoom
const pointers = new Map()
let downAt = null, moved = false, pinch0 = 0, dist0 = 0
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, [e.clientX, e.clientY])
  if (pointers.size === 1) { downAt = [e.clientX, e.clientY]; moved = false }
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); dist0 = cam.dist; moved = true }
})
canvas.addEventListener('pointermove', e => {
  if (!pointers.has(e.pointerId)) return
  const last = pointers.get(e.pointerId)
  pointers.set(e.pointerId, [e.clientX, e.clientY])
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()]
    const d = Math.hypot(a[0] - b[0], a[1] - b[1])
    cam.dist = Math.max(25, Math.min(160, dist0 * pinch0 / Math.max(d, 1)))
    return
  }
  if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8) moved = true
  if (moved) {
    cam.yaw -= (e.clientX - last[0]) * 0.008
    cam.pitch = Math.max(0.08, Math.min(1.45, cam.pitch + (e.clientY - last[1]) * 0.006))
  }
})
const up = e => {
  if (pointers.size === 1 && !moved && downAt) useTool(e.clientX, e.clientY)
  pointers.delete(e.pointerId)
  if (pointers.size === 0) downAt = null
}
canvas.addEventListener('pointerup', up)
canvas.addEventListener('pointercancel', e => { pointers.delete(e.pointerId); downAt = null })
canvas.addEventListener('wheel', e => { e.preventDefault(); cam.dist = Math.max(25, Math.min(160, cam.dist * (1 + Math.sign(e.deltaY) * 0.1))) }, { passive: false })

// ------------------------------------------------------------------------------ loop

let acc = 0, last = performance.now(), frames = 0, fps = 0, fpsT = last, tickMs = 0, lastMesh = 0
let simSpent = 0, simTicks = 0
const TICK = 1000 / TICKS_PER_SECOND
function frame (now) {
  const dt = Math.min(250, now - last); last = now
  if (!paused) {
    acc += dt
    let n = 0
    while (acc >= TICK && n < 3) {
      if (meltTicks > 0) {
        const b = world.layout.beam
        world.toolHeat(b.minX + 1, b.minY, b.minZ, 1, 60); world.toolHeat(b.maxX - 2, b.minY, b.minZ, 1, 60); meltTicks--
      }
      const t0 = performance.now(); world.tick(); simSpent += performance.now() - t0; simTicks++
      acc -= TICK; n++
    }
    if (n === 3) acc = 0 // falling behind: drop time rather than spiral
  }
  if (world.dirty && now - lastMesh > (view === 'temperature' ? 150 : 100)) { world.dirty = false; world.changed.clear(); rebuildMesh(); lastMesh = now }
  if (view === 'temperature' && world.heatQueue.n > 0) world.dirty = true

  const dpr = Math.min(devicePixelRatio || 1, 2)
  const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr)
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
  gl.viewport(0, 0, w, h)
  gl.clearColor(0.043, 0.051, 0.086, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
  gl.useProgram(prog); gl.uniformMatrix4fv(uVP, false, viewProj().vp); gl.uniform3f(uFog, 0.043, 0.051, 0.086); gl.uniform2f(uFogRange, cam.dist + 10, cam.dist + 90)
  gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, vertCount)

  frames++
  if (now - fpsT > 500) {
    fps = frames * 1000 / (now - fpsT); frames = 0; fpsT = now
    if (simTicks >= 10) { tickMs = simSpent / simTicks; simSpent = 0; simTicks = 0 }
    $('stats').textContent = `${fps.toFixed(0)} fps · sim ${tickMs.toFixed(2)} ms/tick (avg of last ${TICKS_PER_SECOND / 2}+ ticks)\n` +
      `active: ${world.stats.cells} cells, ${world.stats.heat} heat · mesh ${meshMs.toFixed(0)} ms, ${(vertCount / 6) | 0} faces`
  }
  requestAnimationFrame(frame)
}
rebuildMesh()
requestAnimationFrame(frame)

// ------------------------------------------------------------------------------ bench

let benchText = ''
function startBench () {
  paused = true; renderBar()
  const out = $('benchOut')
  $('benchPanel').style.display = 'block'
  const ua = navigator.userAgent
  benchText = `megagame proto-elements phone bench\n${ua}\ncores: ${navigator.hardwareConcurrency || '?'}  screen: ${screen.width}x${screen.height}@${devicePixelRatio}\n\n`
  out.textContent = benchText + 'running…'
  const worker = new Worker(new URL('./bench-worker.js', import.meta.url), { type: 'module' })
  const summary = []
  worker.onmessage = e => {
    const m = e.data
    if (m.type === 'row') {
      out.textContent = benchText + summary.join('\n') + `\n${m.name}: ticks ${m.row.to}  avg ${m.row.avg.toFixed(2)} ms  heat cells ${m.row.activeHeat}`
    } else if (m.type === 'done') {
      summary.push(`${m.name.padEnd(6)} avg ${m.avg.toFixed(2)} ms/tick, worst ${m.worst.toFixed(2)} ms (scene ${m.buildMs.toFixed(0)} ms)`)
      out.textContent = benchText + summary.join('\n')
    } else if (m.type === 'all-done') {
      benchText += summary.join('\n') + '\n(budget at 20 ticks/s: 50 ms; desktop C#: ~0.6 ms idle, ~3.5 ms peak)'
      out.textContent = benchText
      worker.terminate()
    }
  }
  worker.onerror = e => { out.textContent = benchText + 'bench failed: ' + e.message }
  worker.postMessage({ scenarios: ['idle', 'pour', 'melt', 'burn', 'blast', 'all'], ticks: 600 })
}
$('benchCopy').onclick = () => navigator.clipboard?.writeText(benchText).then(() => { $('benchCopy').textContent = 'Copied ✓' })
$('benchClose').onclick = () => { $('benchPanel').style.display = 'none'; paused = false; renderBar() }
