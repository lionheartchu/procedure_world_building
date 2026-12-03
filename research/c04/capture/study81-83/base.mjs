// C04 visual approaches (docs/80): one headless Chrome, one page, ahab12 with ?weatherLook=12:4. Lifecycles paused as
// they mount and stepped here in lockstep; the visitor and the drawing's clock held; the scene rendered directly.
// MODE probe: living stills; then, 8 s after the contour's end (world held), each style at phases 0..3 from the close
// and visitor cameras; then the deposit diagnosis at world 2 h. MODE clip: one style's transition (see below).
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
const BASE = 'http://127.0.0.1:4199', OUT = process.env.OUT, MODE = process.env.MODE ?? 'probe'
const W = +(process.env.W ?? 1600), H = +(process.env.H ?? 900), PORT = +(process.env.CDPPORT ?? 9410)
const STYLE = process.env.STYLE ?? 'nacre', AT = +(process.env.AT ?? 1836)
mkdirSync(OUT, { recursive: true })
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/profile-${Date.now()}`, `--window-size=${W},${H}`, '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let list = null
for (let i = 0; i < 80 && !list; i++) { try { list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json() } catch { await sleep(250) } }
const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0; const pend = new Map(); const errors = []
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description?.slice(0, 200) ?? 'exception') })
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value }
await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false })
await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__freeze = setInterval(() => { const L = window.__habitat && window.__habitat.lifecycles; if (L && L.length) { L.forEach((l) => l.setPaused(true)); window.__frozen = true; clearInterval(window.__freeze) } }, 20)` })
const t0 = Date.now()
const ROUTE = process.env.ROUTE ?? 'ahab12'
await send('Page.navigate', { url: ROUTE === 'ahab12' ? `${BASE}/habitat/ahab12?at=${AT}&weatherLook=12:4&weatherStyle=${STYLE}` : `${BASE}/habitat/${ROUTE}?at=${AT}` })
for (let i = 0; i < 600; i++) { if (await ev('!!window.__frozen && window.__presence && window.__presence.phase === "inside"').catch(() => false)) break; await sleep(500) }
await ev(`(() => { const H = window.__habitat
  window.__lives = H.lifecycles
  window.__target = () => { const l = window.__lives.find((x) => x.colony.index === 12); return { l, r: l.residents.find((r) => r.id === 4) } }
  window.__now = () => window.__lives[0].worldStep * 0.1
  window.__step = (s) => { const n = Math.round(s / 0.1); for (let k = 0; k < n; k++) for (const l of window.__lives) l.stepOnce() }
  window.__aim = (p, at) => { const dx = at[0] - p[0], dy = at[1] - p[1], dz = at[2] - p[2]; return { p, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) } }
  window.__shot = (q) => { const c = window.__cam; if (c) { window.__presence.body.place(c.p, c.yaw, c.pitch); H.camera.position.set(...window.__presence.body.p); H.camera.quaternion.setFromEuler(new H.camera.rotation.constructor(window.__presence.body.pitch, window.__presence.body.yaw, 0, 'YXZ')) }
    H.gl.render(H.scene, H.camera); return H.gl.domElement.toDataURL('image/jpeg', q ?? 0.92) }
  { const c = H.clock; c.autoStart = false; let pending = 0; c.getDelta = () => { const d = pending; pending = 0; c.elapsedTime += d; return d }; window.__tick = (d) => { pending = d } }
  window.__presence.body.step = () => {}
  window.__frames = (n) => new Promise((res) => { let k = 0; const f = () => (++k >= n ? res(true) : requestAnimationFrame(f)); requestAnimationFrame(f) })
  return true })()`)
const log = (o) => { console.log(JSON.stringify(o)); return o }
const grab = async (name, q) => { const url = await ev(`window.__shot(${q ?? 0.92})`); writeFileSync(`${OUT}/${name}.jpg`, Buffer.from(url.split(',')[1], 'base64')) }
const setCam = async (c) => { await ev(`(window.__cam = window.__aim(${JSON.stringify(c.p)}, ${JSON.stringify(c.at)}), window.__shot(), true)`); await ev('window.__frames(4)') }
const look = async (o) => { await ev(`(window.__weatherLook && Object.assign(window.__weatherLook, ${JSON.stringify(o)}), true)`); await ev('window.__frames(3)') }
const stepTo = async (t) => { const now = await ev('window.__now()'); if (t > now) await ev(`(window.__step(${(t - now).toFixed(1)}), true)`); await ev('window.__frames(4)') }
const CAM = { close: { p: [-1.12, 0.62, -4.75], at: [-1.9, 0.1, -5.22] }, visit: { p: [0.366, 1.245, -4.331], at: [-2.84, 0.395, -5.583] } }
const END = 1838.7
log({ loadS: (Date.now() - t0) / 1000, now: await ev('window.__now()') })

if (MODE === 'cands') {
  // Candidates for an expressive subject: founders that end within the hour (W2 seed 0). Their heights, and each seen alive.
  const C = JSON.parse(process.env.CANDS)
  const info = await ev(`(() => { const want = ${JSON.stringify(C)}; const out = []; for (const l of window.__lives) for (const r of l.residents) { const k = l.colony.index + ':' + r.id; if (!want.includes(k)) continue; const d = r.desc; out.push({ k, stage: r.stage, h: +d.height.toFixed(2), p: d.p.map((v) => +v.toFixed(2)), lean: +d.lean.toFixed(2), crests: d.crests, ribs: d.ribs, width: +(+d.width).toFixed(2), openness: +(+d.openness).toFixed(2), maturity: +(+d.maturity).toFixed(2) }) } return out })()`)
  for (const c of info) log(c)
  const anyMat = await ev(`(() => { let k = null; window.__habitat.scene.traverse((m) => { const u = m.material && m.material.uniforms; if (!k && u && u.uPosture) k = Object.keys(u).filter((n) => /Living|Posture|Recline/.test(n)).join(',') }); return k })()`)
  log({ residentUniforms: anyMat })
  for (const c of info) {
    // From the side across its lean, at 2.4 x its height, eye at 0.8 x its height; looking at half its height.
    const a = c.lean + 0.7, D = 1.25
    const cam = { p: [c.p[0] + Math.cos(a) * D, c.p[1] + 0.55, c.p[2] + Math.sin(a) * D], at: [c.p[0], c.p[1] + 0.2, c.p[2]] }
    await setCam(cam); await grab(`cand_${c.k.replace(':', '-')}`)
  }
}
if (MODE === 'probe') {
  for (const c of ['close', 'visit']) { await setCam(CAM[c]); await grab(`living_${c}`) }
  await stepTo(END + 8)
  log({ at: await ev('window.__now()'), stage: await ev('window.__target().r.stage'), uniforms: await ev(`(() => { const o = []; window.__habitat.scene.traverse((m) => { const u = m.material && m.material.uniforms; if (u && u.uWx) o.push(Object.keys(u).filter((k) => /Tilt|Posture|Wx|Wf|Wg/.test(k))) }); return o })()`) })
  for (const style of ['nacre', 'lace', 'drape']) {
    for (const c of ['close', 'visit']) {
      await setCam(CAM[c])
      for (const ph of [0, 1, 2, 3]) { await look({ style, clock: ph }); await grab(`${style}_${c}_${ph}`) }
    }
  }
}
if (MODE === 'diag') {
  // The ground's patches (docs/80): at world 2 h, the study off, with and without the residue skin (A02 patch-ground,
  // its tiles carry uLevels), on ROUTE (ahab12, or ahab9 for the world without contour weathering).
  await look({ style: null, clock: null, on: false })
  await stepTo(7240)
  await setCam(CAM.visit)
  await grab('deposit_full')
  const hid = await ev(`(() => { let n = 0; window.__hid = []; window.__habitat.scene.traverse((m) => { const u = m.material && m.material.uniforms; if (m.isMesh && u && u.uLevels && m.visible) { m.visible = false; window.__hid.push(m); n++ } }); return { n } })()`)
  log({ hidden: hid })
  await grab('deposit_hidden')
  await ev('(window.__hid.forEach((m) => (m.visible = true)), true)')
  // The Accreted Habitat's formations and ground skins (its group).
  log({ accreted: await ev(`(() => { const g = window.__habitat.scene.getObjectByName('accreted-habitat'); if (!g) return 'none'; g.visible = false; let n = 0; g.traverse((o) => { if (o.isMesh) n++ }); return n })()`) })
  await grab('accreted_hidden')
  await ev(`(window.__habitat.scene.getObjectByName('accreted-habitat').visible = true, true)`)
  const res = await ev(`(() => { const { l, r } = window.__target(); if (!r) return 'no resident 12:4 here'; const d = r.desc; const x = d.p[0] + Math.cos(d.lean) * 0.45 * d.height, z = d.p[2] + Math.sin(d.lean) * 0.45 * d.height
    let n = 0, mx = 0, sum = 0, over2 = 0, over3 = 0, near = 0; l.footprint(x, z, 1.0, (c) => { const v = l.residual[c]; n++; sum += v; mx = Math.max(mx, v); if (v > 0.002) over2++; if (v > 0.003) over3++ })
    l.footprint(x, z, 0.45, () => near++)
    return { cellsIn1m: n, cellsIn045: near, cellSize: +Math.sqrt(Math.PI * 0.45 * 0.45 / Math.max(near, 1)).toFixed(3), max: +mx.toFixed(5), mean: +(sum / Math.max(n, 1)).toFixed(5), over0p002: over2, over0p003: over3, res: l.res, contour: +r.contour.toFixed(5) } })()`)
  log({ residueNearContour: res })
}
if (MODE === 'clip') {
  // One style's transition, 12 s at 30 fps: 3 s of the world itself (×3, one 0.1 s step a frame) as the resident ends;
  // then the world held and the contour's look advanced by the visual study clock (φ 0 → 3 over 9 s, easing into
  // each state). The air and render clock at 1× throughout. Then the stills at φ 0..3 from both cameras.
  for (const c of ['close', 'visit']) { await setCam(CAM[c]); await grab(`living_${c}`) }
  await setCam(CAM.close)
  await look({ style: STYLE, clock: 0 })
  const ease = (x) => x * x * (3 - 2 * x)
  const phiAt = (t) => (t < 2.4 ? ease(t / 2.4) : t < 6 ? 1 + ease((t - 2.4) / 3.6) : t < 9 ? 2 + ease((t - 6) / 3) : 3)
  const meta = []
  for (let f = 0; f < 360; f++) {
    let phi = 0
    if (f < 90) await ev('(window.__step(0.1), true)')
    else phi = phiAt((f - 90) / 30)
    await ev(`(window.__weatherLook.clock = ${phi.toFixed(4)}, window.__tick(1 / 30), true)`)
    await ev('window.__frames(2)')
    const st = await ev(`(() => { const { r } = window.__target(); return [+window.__now().toFixed(1), r.stage] })()`)
    await grab(`f_${String(f).padStart(5, '0')}`, 0.92)
    meta.push({ f, t: st[0], stage: st[1], phi: +phi.toFixed(3), part: f < 90 ? 'sim' : 'clock' })
  }
  writeFileSync(`${OUT}/frames.json`, JSON.stringify(meta))
  for (const c of ['close', 'visit']) { await setCam(CAM[c]); for (const ph of [0, 1, 2, 3]) { await look({ clock: ph }); await grab(`${STYLE}_${c}_${ph}`) } }
}
log({ done: MODE, s: (Date.now() - t0) / 1000, errors })
ws.close(); chrome.kill('SIGTERM')
