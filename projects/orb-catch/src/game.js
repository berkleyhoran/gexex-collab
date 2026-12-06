const c = document.getElementById('c'), g = c.getContext('2d')
const $ = id => document.getElementById(id)
let W, H, dpr, orbs = [], sparks = [], score = 0, lives = 3, playing = false, last = 0, spawnT = 0
function resize () { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0) }
addEventListener('resize', resize); resize()
const hues = [190, 280, 320, 150, 45]
function spawn () {
  const r = 22 + Math.random() * 16
  orbs.push({ x: r + Math.random() * (W - 2 * r), y: -r, r, vy: 60 + Math.random() * 40 + score * 2.5, h: hues[(Math.random() * hues.length) | 0], t: Math.random() * 6 })
}
function burst (o) { for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, s = 60 + Math.random() * 160; sparks.push({ x: o.x, y: o.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, h: o.h }) } }
function start () { orbs = []; sparks = []; score = 0; lives = 3; spawnT = 0; playing = true; $('msg').style.display = 'none'; hud() }
function hud () { $('score').textContent = score; $('lives').textContent = '● '.repeat(lives).trim() || '–' }
c.addEventListener('pointerdown', e => {
  if (!playing) return start()
  for (let i = orbs.length - 1; i >= 0; i--) {
    const o = orbs[i]
    if (Math.hypot(e.clientX - o.x, e.clientY - o.y) < o.r + 18) { burst(o); orbs.splice(i, 1); score++; hud(); return }
  }
})
function frame (t) {
  const dt = Math.min((t - last) / 1000 || 0, 0.05); last = t
  g.fillStyle = 'rgba(11,13,22,0.35)'; g.fillRect(0, 0, W, H)
  if (playing) {
    spawnT -= dt
    if (spawnT <= 0) { spawn(); spawnT = Math.max(0.35, 1.1 - score * 0.02) }
    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i]; o.y += o.vy * dt; o.t += dt
      if (o.y - o.r > H) { orbs.splice(i, 1); lives--; hud(); if (lives <= 0) { playing = false; const m = $('msg'); m.style.display = ''; m.querySelector('h1').textContent = 'Score ' + score; m.querySelector('p').textContent = 'tap to play again' } }
    }
  }
  for (const o of orbs) {
    const r = o.r * (1 + Math.sin(o.t * 4) * 0.05)
    const grd = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, r * 1.8)
    grd.addColorStop(0, `hsla(${o.h},100%,80%,1)`); grd.addColorStop(0.45, `hsla(${o.h},90%,60%,.8)`); grd.addColorStop(1, `hsla(${o.h},90%,50%,0)`)
    g.fillStyle = grd; g.beginPath(); g.arc(o.x, o.y, r * 1.8, 0, 6.29); g.fill()
  }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 200 * dt; s.life -= dt * 1.6
    if (s.life <= 0) { sparks.splice(i, 1); continue }
    g.fillStyle = `hsla(${s.h},100%,75%,${s.life})`; g.fillRect(s.x - 2, s.y - 2, 4, 4)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
