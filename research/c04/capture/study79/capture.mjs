// C04 weathering study captures (docs/79): one headless Chrome, one simulation. The page is /habitat/ahab12 with
// ?weatherLook=12:4; its lifecycles are frozen as they mount, then stepped here in lockstep (as `?at=` steps them),
// and each frame is the scene rendered directly from a fixed camera (no page UI). MODE:
//   probe   load, check the state and the renderer, render the camera candidates
//   stages  same-camera stills at chosen times after the contour's end, current drawing and study look
//   record  an accelerated sequence of frames (speeds given per segment), study look
// Env: BASE, OUT, AT (load at, s), MODE, W, H, CDPPORT.
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
const BASE = process.env.BASE ?? 'http://127.0.0.1:4197'
const OUT = process.env.OUT
const MODE = process.env.MODE ?? 'probe'
const AT = +(process.env.AT ?? 1800)
const W = +(process.env.W ?? 1280), H = +(process.env.H ?? 720)
const PORT = +(process.env.CDPPORT ?? 9390)
mkdirSync(OUT, { recursive: true })
const flags = (process.env.GPU ?? '1') === '1' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader']
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/profile-${Date.now()}`, `--window-size=${W},${H}`, '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--mute-audio', ...flags, 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let list = null
for (let i = 0; i < 80 && !list; i++) { try { list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json() } catch { await sleep(250) } }
const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0; const pend = new Map()
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } })
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result?.result?.value }
await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false })
// Freeze the lifecycles the moment they mount: what is captured is the lockstep state, stepped only from here.
await send('Page.addScriptToEvaluateOnNewDocument', { source: `
  window.__freeze = setInterval(() => {
    const L = window.__habitat && window.__habitat.lifecycles
    if (L && L.length) { L.forEach((l) => l.setPaused(true)); window.__frozen = L.map((l) => l.t); clearInterval(window.__freeze) }
  }, 20)` })
const t0 = Date.now()
await send('Page.navigate', { url: `${BASE}/habitat/ahab12?at=${AT}&weatherLook=12:4` })
for (let i = 0; i < 1200; i++) { if (await ev('!!window.__frozen && window.__presence && window.__presence.phase === "inside"').catch(() => false)) break; await sleep(500) }
const loadS = (Date.now() - t0) / 1000
// Helpers in the page: lockstep stepping, the target, a fixed camera, a direct render.
await ev(`(() => {
  const H = window.__habitat
  window.__lives = H.lifecycles
  window.__target = () => { const l = window.__lives.find((x) => x.colony.index === 12); return { l, r: l.residents.find((r) => r.id === 4) } }
  window.__now = () => window.__lives[0].worldStep * 0.1
  window.__project = (x, y, z) => { const v = new H.camera.position.constructor(x, y, z).project(H.camera); return [Math.round((v.x * 0.5 + 0.5) * ${W}), Math.round((-v.y * 0.5 + 0.5) * ${H}), +v.z.toFixed(3)] }
  window.__step = (seconds) => { const n = Math.round(seconds / 0.1); for (let k = 0; k < n; k++) for (const l of window.__lives) l.stepOnce() }
  window.__cam = null
  window.__aim = (p, at) => { const dx = at[0] - p[0], dy = at[1] - p[1], dz = at[2] - p[2]; return { p, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) } }
  window.__shot = (q) => { const c = window.__cam; if (c) { window.__presence.body.place(c.p, c.yaw, c.pitch); H.camera.position.set(...window.__presence.body.p); H.camera.quaternion.setFromEuler(new H.camera.rotation.constructor(window.__presence.body.pitch, window.__presence.body.yaw, 0, 'YXZ')) }
    H.gl.render(H.scene, H.camera); return H.gl.domElement.toDataURL('image/jpeg', q ?? 0.92) }
  // The drawing's clock: frozen (stills compare exactly), advanced only by __tick (a recording's frames).
  { const c = H.clock; c.autoStart = false; let pending = 0; c.getDelta = () => { const d = pending; pending = 0; c.elapsedTime += d; return d }; window.__tick = (d) => { pending = d } }
  // The visitor held where each shot places it (its step, even at no time passed, moves it a display frame).
  window.__presence.body.step = () => {}
  window.__frames = (n) => new Promise((res) => { let k = 0; const f = () => (++k >= n ? res(true) : requestAnimationFrame(f)); requestAnimationFrame(f) })
  return true
})()`)
const state = async () => ev(`(() => { const { l, r } = window.__target(); const W = l.weather; const st = r ? (W && W.slow ? (r.stable ?? Math.min(r.contour, W.keeps * r.contour0)) : null) : null
  let alive = 0, res = 0, cont = 0; for (const x of window.__lives) { for (const q of x.residents) { if (q.stage !== 'ended') alive++; else cont += q.contour } for (const v of x.residual) res += v }
  return { now: +window.__now().toFixed(1), t: +l.t.toFixed(1), stage: r && r.stage, contour: r && +r.contour.toFixed(5), contour0: r && +r.contour0.toFixed(5), stable: st && +st.toFixed(5), weather: W, renderer: (() => { const g = window.__habitat.gl.getContext(); const e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown' })(), alive, residue: +res.toFixed(4), contours: +cont.toFixed(4), at: r && r.desc.p.map((v) => +v.toFixed(3)), lean: r && +r.desc.lean.toFixed(3), height: r && +r.desc.height.toFixed(3) } })()`)
const grab = async (name, q) => { const url = await ev(`window.__shot(${q ?? 0.92})`); writeFileSync(`${OUT}/${name}.jpg`, Buffer.from(url.split(',')[1], 'base64')) }
// A new camera: the visitor placed there at once, and a few frames for what is drawn by the camera to follow it.
const setCam = async (p, at) => { await ev(`(window.__cam = window.__aim(${JSON.stringify(p)}, ${JSON.stringify(at)}), window.__shot(), true)`); await ev('window.__frames(4)') }
const look = async (on) => { await ev(`(window.__weatherLook.on = ${on}, true)`); await ev('window.__frames(3)') }
const log = (o) => { console.log(JSON.stringify(o)); return o }
log({ loadS, ...(await state()) })

// The contour: its foot and where it lies (0.45 × height along its lean); a ground height read from the world.
const S0 = await state()
const ground = async (x, z) => ev(`(() => { const w = window.__habitat.ground; return null })()`)
const lie = [S0.at[0] + Math.cos(S0.lean) * 0.45 * S0.height, S0.at[2] + Math.sin(S0.lean) * 0.45 * S0.height]
const gy = S0.at[1]
const CAMS = JSON.parse(process.env.CAMS ?? 'null') ?? {
  close: { p: [lie[0] + 1.35, gy + 0.85, lie[1] + 0.55], at: [lie[0], gy + 0.12, lie[1]] },
  mid: { p: [lie[0] + 2.6, gy + 1.45, lie[1] + 1.2], at: [lie[0], gy + 0.2, lie[1]] },
  context: { p: [lie[0] + 4.8, gy + 1.5, lie[1] + 2.6], at: [lie[0] - 0.5, gy + 0.45, lie[1] - 0.3] },
}
if (MODE === 'probe') {
  for (const [name, c] of Object.entries(CAMS)) {
    await setCam(c.p, c.at)
    const s = Date.now(); await look(true); await grab(`probe_${name}_study`)
    const px = await ev(`(() => { window.__shot(); return [window.__project(${S0.at[0]}, ${S0.at[1]}, ${S0.at[2]}), window.__project(${lie[0]}, ${gy + 0.05}, ${lie[1]})] })()`)
    log({ cam: name, renderMs: Date.now() - s, foot: px[0], lie: px[1] })
    await look(false); await grab(`probe_${name}_now`)
  }
}
if (MODE === 'selftest') {
  const c = CAMS.close
  await setCam(c.p, c.at)
  await look(true); await grab('self_a')
  await ev('window.__frames(5)'); await grab('self_b')
  await ev('window.__frames(5)'); await look(false); await grab('self_c')
}
// The target's meshes: the only ones whose material has the study's uniform.
const probeTarget = async () => ev(`(() => { const out = []; window.__habitat.scene.traverse((o) => { const u = o.material && o.material.uniforms; if (u && u.uWeather) out.push({ vis: o.visible, n: o.geometry && o.geometry.attributes.position.count, fade: +u.uFade.value.toFixed(3), grow: +u.uGrowth.value.toFixed(3), w: u.uWeather.value.toArray().map((v) => +v.toFixed(3)), edge: u.uEdgeGlow ? +u.uEdgeGlow.value.toFixed(3) : null }) }); return out })()`)
const isolate = async (name) => { await ev(`(() => { const hid = []; window.__habitat.scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine) { const u = o.material && o.material.uniforms; if (!(u && u.uWeather) && o.visible) { o.visible = false; hid.push(o) } } }); window.__hid = hid; return true })()`)
  await grab(name); await ev('(window.__hid.forEach((o) => (o.visible = true)), true)') }
if (MODE === 'isolate') {
  const END = 1838.7
  const c = CAMS.close
  await setCam(c.p, c.at)
  for (const after of JSON.parse(process.env.STAGES ?? '[35, 900, 14400]')) {
    const s = await state()
    if (END + after > s.now) await ev(`(window.__step(${(END + after - s.now).toFixed(1)}), true)`)
    await ev('window.__frames(4)')
    for (const on of [false, true]) { await look(on); log({ stage: after, on, meshes: await probeTarget() }); await isolate(`iso_${after}_${on ? 'study' : 'now'}`) }
  }
}
if (MODE === 'context') {
  // Walking height, the contour in front and its colony behind: from the colony's residents' centre through the
  // contour, out to D, at eye height h; looking a third of the way back toward the colony.
  const C = await ev(`(() => { const { l } = window.__target(); let x = 0, z = 0, n = 0; for (const q of l.residents) { x += q.desc.p[0]; z += q.desc.p[2]; n++ } return [x / n, z / n, n] })()`)
  const T = lie
  const dx = T[0] - C[0], dz = T[1] - C[1], dl = Math.hypot(dx, dz) || 1
  const view = (D, h, turn) => { const a = Math.atan2(dz, dx) + turn; return { p: [T[0] + Math.cos(a) * D, gy + h, T[1] + Math.sin(a) * D], at: [T[0] + (C[0] - T[0]) * 0.35, gy + 0.3, T[1] + (C[1] - T[1]) * 0.35] } }
  const V = { w1: view(2.4, 1.15, 0), w2: view(3.2, 1.45, 0.45), w3: view(2.8, 1.3, -0.5) }
  log({ colonyCentre: C, lie: T, dist: +dl.toFixed(2), V })
  const END = 1838.7
  for (const after of JSON.parse(process.env.STAGES ?? '[35, 5400]')) {
    const s = await state()
    if (END + after > s.now) await ev(`(window.__step(${(END + after - s.now).toFixed(1)}), true)`)
    await ev('window.__frames(4)')
    for (const [name, c] of Object.entries(V)) { await setCam(c.p, c.at); await look(true); await grab(`ctx_${after}_${name}_study`); await look(false); await grab(`ctx_${after}_${name}_now`) }
  }
}
if (MODE === 'stages') {
  // Times after its end (s); the contour ended at world 1838.7 s (headless, seed 0).
  const END = 1838.7
  const STAGES = JSON.parse(process.env.STAGES ?? '[-60, 35, 150, 900, 5400, 14400, 28800]')
  for (const after of STAGES) {
    const target = END + after
    const s = await state()
    if (target > s.now) await ev(`(window.__step(${(target - s.now).toFixed(1)}), true)`)
    await ev('window.__frames(4)')
    const st = log({ stage: after, ...(await state()) })
    for (const name of (process.env.STAGECAMS ?? 'close').split(',')) {
      const c = CAMS[name]
      await setCam(c.p, c.at)
      await look(false); await grab(`stage_${after}_${name}_now`)
      await look(true); await grab(`stage_${after}_${name}_study`)
    }
    writeFileSync(`${OUT}/stage_${after}.json`, JSON.stringify(st))
  }
}
if (MODE === 'record') {
  const cam = CAMS[process.env.CAM ?? 'close']
  await setCam(cam.p, cam.at)
  await look(true)
  // Segments: [seconds of world per frame, frames]; the frame list is written with its world time for labelling.
  const SEG = JSON.parse(process.env.SEG ?? '[[4, 240], [60, 330]]')
  const meta = []
  let f = 0
  for (const [dt, n] of SEG) {
    for (let k = 0; k < n; k++) {
      await ev(`(window.__step(${dt}), window.__tick(1 / 30), true)`)
      await ev('window.__frames(2)')
      const s = await ev(`(() => { const { l, r } = window.__target(); const W = l.weather; return [+window.__now().toFixed(1), r.stage, +r.contour.toFixed(6), r.stage === 'ended' ? +(r.stable ?? Math.min(r.contour, W.keeps * r.contour0)).toFixed(6) : null, +r.contour0.toFixed(6)] })()`)
      await grab(`f_${String(f).padStart(5, '0')}`, 0.93)
      meta.push({ f, t: s[0], stage: s[1], contour: s[2], stable: s[3], contour0: s[4], speed: dt * 30 })
      f++
      if (f % 50 === 0) console.log(JSON.stringify({ f, t: s[0], contour: s[2], s: ((Date.now() - t0) / 1000).toFixed(0) }))
    }
  }
  writeFileSync(`${OUT}/frames.json`, JSON.stringify(meta))
}
console.log(JSON.stringify({ done: MODE, totalS: (Date.now() - t0) / 1000 }))
ws.close(); chrome.kill('SIGTERM')
