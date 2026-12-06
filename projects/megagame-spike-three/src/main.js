// megagame M0 spike (task #2): dreamy PS2-fog scene + splat-style points in three.js.
// Throwaway code. It answers one question: can three.js draw a foggy lowpoly scene with
// tens of thousands of soft splat points at ~60 fps on a phone?
import {
  WebGLRenderer, Scene, PerspectiveCamera, FogExp2, Color, Mesh, MeshLambertMaterial,
  PlaneGeometry, IcosahedronGeometry, ConeGeometry, CylinderGeometry, BoxGeometry,
  HemisphereLight, DirectionalLight, BufferGeometry, Float32BufferAttribute, Points,
  ShaderMaterial, AdditiveBlending, NormalBlending, Group, MathUtils, UniformsUtils, UniformsLib,
} from 'three'

const FOG = new Color(0x9a93ad)          // dusty lavender-grey haze
const params = new URLSearchParams(location.search)
const COUNTS = [25000, 50000, 100000, 200000]
let countIdx = Math.max(0, COUNTS.indexOf(+params.get('n') || 50000))
const RES = [0.5, 0.75, 1, 1.5]          // render scale presets (0.5 = chunky PS2)
let resIdx = 1

// deterministic rng so every phone sees the same scene
let seed = 1337
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

const renderer = new WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
renderer.setClearColor(FOG)
document.body.appendChild(renderer.domElement)

const scene = new Scene()
scene.fog = new FogExp2(FOG, 0.045)
const camera = new PerspectiveCamera(60, 1, 0.1, 200)

scene.add(new HemisphereLight(0xd8d0f0, 0x3a3348, 1.6))
const sun = new DirectionalLight(0xffe6c8, 1.2)
sun.position.set(-5, 10, 4)
scene.add(sun)

// ---- ground: gently rolling, flat-shaded ----
function heightAt(x, z) {
  return Math.sin(x * 0.18) * 0.6 + Math.cos(z * 0.21) * 0.5 + Math.sin((x + z) * 0.07) * 0.9
}
const ground = new PlaneGeometry(120, 120, 60, 60)
ground.rotateX(-Math.PI / 2)
const gp = ground.attributes.position
for (let i = 0; i < gp.count; i++) gp.setY(i, heightAt(gp.getX(i), gp.getZ(i)))
ground.computeVertexNormals()
scene.add(new Mesh(ground.toNonIndexed(), new MeshLambertMaterial({ color: 0x6f6a82, flatShading: true })))

// ---- lowpoly props: rocks, pines, lamp posts, a gate ----
const props = new Group()
const rockMat = new MeshLambertMaterial({ color: 0x8a8296, flatShading: true })
const pineMat = new MeshLambertMaterial({ color: 0x4d5a5a, flatShading: true })
const woodMat = new MeshLambertMaterial({ color: 0x5a4a48, flatShading: true })
const lampMat = new MeshLambertMaterial({ color: 0xffe3a8, emissive: 0xffc870, emissiveIntensity: 1 })
const rockGeo = new IcosahedronGeometry(1, 0)
const pineGeo = new ConeGeometry(0.9, 3.2, 6)
const postGeo = new CylinderGeometry(0.06, 0.08, 2.6, 5)
const bulbGeo = new IcosahedronGeometry(0.18, 0)
for (let i = 0; i < 40; i++) {
  const x = (rnd() - 0.5) * 70, z = (rnd() - 0.5) * 70
  if (Math.hypot(x, z) < 5) continue
  const m = new Mesh(rnd() < 0.45 ? rockGeo : pineGeo, rnd() < 0.45 ? rockMat : pineMat)
  const s = 0.5 + rnd() * 1.3
  m.scale.set(s, s * (0.7 + rnd() * 0.8), s)
  m.rotation.y = rnd() * 6.28
  m.position.set(x, heightAt(x, z) + (m.geometry === pineGeo ? 1.5 * m.scale.y : 0.2), z)
  props.add(m)
}
for (let i = 0; i < 8; i++) {               // a lamp-lit path curving into the fog
  const z = -3 - i * 4, x = Math.sin(i * 0.6) * 3 + (i % 2 ? 1.4 : -1.4)
  const post = new Mesh(postGeo, woodMat)
  post.position.set(x, heightAt(x, z) + 1.3, z)
  const bulb = new Mesh(bulbGeo, lampMat)
  bulb.position.set(x, heightAt(x, z) + 2.7, z)
  props.add(post, bulb)
}
{                                           // a lone gate at the end of the path
  const gz = -36, gy = heightAt(0, gz)
  for (const gx of [-1.6, 1.6]) {
    const p = new Mesh(new BoxGeometry(0.35, 4, 0.35), woodMat)
    p.position.set(gx, gy + 2, gz)
    props.add(p)
  }
  const beam = new Mesh(new BoxGeometry(4.4, 0.35, 0.45), woodMat)
  beam.position.set(0, gy + 4.1, gz)
  props.add(beam)
}
scene.add(props)

// ---- splat-style points: soft gaussian discs with per-point colour/size/alpha ----
// Stand-in for baked house-splat assets: a big drifting willow-like tree, a petal field, and
// floating motes. Each point = position + rgb + size + alpha, which is the same data a baked
// splat buffer carries (minus covariance, which we approximate as round).
const splatMat = new ShaderMaterial({
  uniforms: UniformsUtils.merge([UniformsLib.fog, { uTime: { value: 0 }, uScale: { value: 300 } }]),
  vertexShader: /* glsl */`
    attribute vec3 color;
    attribute vec2 sa;          // size, alpha
    uniform float uTime, uScale;
    varying vec3 vColor;
    varying float vAlpha;
    #include <fog_pars_vertex>
    void main() {
      vec3 p = position;
      p.x += sin(uTime * 0.6 + p.y * 1.3 + p.z) * 0.05 * p.y * 0.2;   // slow sway
      vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      gl_PointSize = clamp(sa.x * uScale / -mvPosition.z, 1.0, 48.0);
      vColor = color;
      vAlpha = sa.y;
      #include <fog_vertex>
    }`,
  fragmentShader: /* glsl */`
    varying vec3 vColor;
    varying float vAlpha;
    #include <fog_pars_fragment>
    void main() {
      vec2 d = gl_PointCoord - 0.5;
      float g = exp(-dot(d, d) * 18.0);        // gaussian falloff
      if (g < 0.02) discard;
      gl_FragColor = vec4(vColor, g * vAlpha);
      #include <fog_fragment>
    }`,
  fog: true, transparent: true, depthWrite: false, blending: NormalBlending,
})

let splats = null
function buildSplats(n) {
  if (splats) { scene.remove(splats); splats.geometry.dispose() }
  seed = 4242
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sa = new Float32Array(n * 2)
  const tree = Math.floor(n * 0.55), field = Math.floor(n * 0.35)
  const tx = 4, tz = -10, ty = heightAt(tx, tz)
  for (let i = 0; i < n; i++) {
    let x, y, z, r, g, b, s, a
    if (i < tree) {                       // willow: trunk + drooping canopy strands
      const t = rnd()
      if (t < 0.12) {
        const h = rnd() * 5, ang = rnd() * 6.28, rr = 0.35 * (1 - h / 7)
        x = tx + Math.cos(ang) * rr; z = tz + Math.sin(ang) * rr; y = ty + h
        r = 0.35; g = 0.28; b = 0.32; s = 0.18; a = 0.9
      } else {
        const ang = rnd() * 6.28, rad = Math.sqrt(rnd()) * 4.2, drop = rnd() * rnd() * 4.5
        x = tx + Math.cos(ang) * rad; z = tz + Math.sin(ang) * rad
        y = ty + 5.4 - (rad * rad) * 0.09 - drop
        const k = rnd()
        r = 0.78 + k * 0.2; g = 0.62 + k * 0.25; b = 0.86; s = 0.12 + rnd() * 0.12; a = 0.55
      }
    } else if (i < tree + field) {         // petal field hugging the ground
      x = (rnd() - 0.5) * 40; z = (rnd() - 0.5) * 40 - 8; y = heightAt(x, z) + rnd() * 0.25
      const k = rnd()
      r = 0.95; g = 0.75 + k * 0.2; b = 0.8 + k * 0.15; s = 0.05 + rnd() * 0.06; a = 0.7
    } else {                               // floating motes
      x = (rnd() - 0.5) * 50; z = (rnd() - 0.5) * 50 - 8; y = 0.5 + rnd() * 9
      r = 1; g = 0.92; b = 0.75; s = 0.06 + rnd() * 0.1; a = 0.7
    }
    pos.set([x, y, z], i * 3); col.set([r, g, b], i * 3); sa.set([s, a], i * 2)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new Float32BufferAttribute(col, 3))
  geo.setAttribute('sa', new Float32BufferAttribute(sa, 2))
  splats = new Points(geo, splatMat)
  splats.frustumCulled = false
  scene.add(splats)
}
buildSplats(COUNTS[countIdx])

// ---- camera: slow auto-orbit, drag to look/orbit, pinch to zoom ----
let yaw = 0.3, pitch = 0.2, dist = 20, lastInput = -1e9
const target = { x: 2, y: 2.5, z: -10 }
const pointers = new Map()
let pinch0 = 0, dist0 = dist
const canvas = renderer.domElement
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, [e.clientX, e.clientY]); if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); dist0 = dist } })
canvas.addEventListener('pointermove', e => {
  if (!pointers.has(e.pointerId)) return
  const [px, py] = pointers.get(e.pointerId)
  pointers.set(e.pointerId, [e.clientX, e.clientY])
  lastInput = performance.now()
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()]
    dist = MathUtils.clamp(dist0 * pinch0 / Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])), 5, 40)
  } else {
    yaw -= (e.clientX - px) * 0.005
    pitch = MathUtils.clamp(pitch + (e.clientY - py) * 0.004, -0.05, 1.1)
  }
})
const up = e => pointers.delete(e.pointerId)
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up)
canvas.addEventListener('wheel', e => { dist = MathUtils.clamp(dist * (1 + e.deltaY * 0.001), 5, 40); lastInput = performance.now() }, { passive: true })

// ---- HUD buttons ----
const $ = id => document.getElementById(id)
function resize() {
  const w = innerWidth, h = innerHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * RES[resIdx])
  renderer.setSize(w, h, false)
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px'
  camera.aspect = w / h; camera.updateProjectionMatrix()
  splatMat.uniforms.uScale.value = h * renderer.getPixelRatio() * 0.9
  $('res').textContent = 'res ' + RES[resIdx] + 'x'
}
addEventListener('resize', resize)
$('pts').onclick = () => { countIdx = (countIdx + 1) % COUNTS.length; buildSplats(COUNTS[countIdx]); $('pts').textContent = (COUNTS[countIdx] / 1000) + 'k pts'; resetStats() }
$('res').onclick = () => { resIdx = (resIdx + 1) % RES.length; resize(); resetStats() }
$('pts').textContent = (COUNTS[countIdx] / 1000) + 'k pts'
resize()

// ---- bench: one tap runs every points x res combo for 4 s each and prints a table to paste ----
let bench = null
$('bench').onclick = () => {
  if (bench) return
  const steps = []
  for (const r of [1, 2]) for (let c = 0; c < COUNTS.length; c++) steps.push([c, r])   // res 0.75x and 1x
  bench = { steps, i: -1, t: 0, rows: [] }
  $('out').style.display = 'none'
  nextBench()
}
function nextBench() {
  if (bench.i >= 0) bench.rows.push(`${COUNTS[countIdx] / 1000}k @${RES[resIdx]}x: avg ${(avgSum / Math.max(1, avgN)).toFixed(0)} fps`)
  bench.i++
  if (bench.i >= bench.steps.length) {
    const ua = navigator.userAgent.replace(/^Mozilla\/5.0 /, '').slice(0, 90)
    $('out').value = `three.js fog spike bench (dpr ${devicePixelRatio}, ${innerWidth}x${innerHeight})\n${ua}\n${$('load').textContent}\n` + bench.rows.join('\n')
    $('out').style.display = 'block'
    $('bench').textContent = 'bench'
    bench = null
    return
  }
  ;[countIdx, resIdx] = bench.steps[bench.i]
  buildSplats(COUNTS[countIdx]); resize(); resetStats()
  $('pts').textContent = (COUNTS[countIdx] / 1000) + 'k pts'
  $('bench').textContent = `${bench.i + 1}/${bench.steps.length}`
  setTimeout(() => { resetStats(); setTimeout(nextBench, 4000) }, 1000)   // 1 s warmup, 4 s measure
}

// ---- fps stats: rolling 1 s fps + worst frame, plus time-to-first-frame ----
let frames = 0, acc = 0, worst = 0, fpsShown = 0, avgSum = 0, avgN = 0
function resetStats() { frames = 0; acc = 0; worst = 0; avgSum = 0; avgN = 0 }
const t0 = performance.now()
let first = true, last = t0
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  if (now - lastInput > 2500) yaw += dt * 0.06               // drift when idle
  const cx = target.x + Math.sin(yaw) * Math.cos(pitch) * dist
  const cz = target.z + Math.cos(yaw) * Math.cos(pitch) * dist
  const cy = Math.max(heightAt(cx, cz) + 0.8, target.y + Math.sin(pitch) * dist)
  camera.position.set(cx, cy, cz)
  camera.lookAt(target.x, target.y, target.z)
  splatMat.uniforms.uTime.value = now / 1000
  renderer.render(scene, camera)

  if (first) {
    first = false
    // navigationStart -> first rendered frame
    $('load').textContent = 'first frame ' + (performance.now() / 1000).toFixed(2) + ' s'
  }
  frames++; acc += dt; worst = Math.max(worst, dt)
  if (acc >= 1) {
    fpsShown = frames / acc; avgSum += fpsShown; avgN++
    $('fps').textContent = fpsShown.toFixed(0) + ' fps  (avg ' + (avgSum / avgN).toFixed(0) + ', worst ' + (worst * 1000).toFixed(0) + ' ms)'
    window.__spike = { fps: fpsShown, avg: avgSum / avgN, worstMs: worst * 1000, points: COUNTS[countIdx], res: RES[resIdx], pr: renderer.getPixelRatio(), calls: renderer.info.render.calls }
    frames = 0; acc = 0; worst = 0
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
