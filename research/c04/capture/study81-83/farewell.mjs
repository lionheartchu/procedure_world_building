// C04 visual approaches (docs/80): one headless Chrome, one page, ahab12 with ?weatherLook=12:4. Lifecycles paused as
// they mount and stepped here in lockstep; the visitor and the drawing's clock held; the scene rendered directly.
// MODE probe: living stills; then, 8 s after the contour's end (world held), each style at phases 0..3 from the close
// and visitor cameras; then the deposit diagnosis at world 2 h. MODE clip: one style's transition (see below).
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs'
const BASE = 'http://127.0.0.1:4199', OUT = process.env.OUT, MODE = process.env.MODE ?? 'probe'
const W = +(process.env.W ?? 1600), H = +(process.env.H ?? 900), PORT = +(process.env.CDPPORT ?? 9500 + Math.floor(Math.random() * 400))
const STYLE = process.env.STYLE ?? 'farewell', AT = +(process.env.AT ?? 1836)
mkdirSync(OUT, { recursive: true })
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/profile-${Date.now()}`, `--window-size=${W},${H}`, '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' })
// (An orphaned headless browser keeps rendering: close it whatever happens.)
const closeChrome = () => { try { chrome.kill('SIGKILL') } catch {} }
process.on('exit', closeChrome)
process.on('uncaughtException', (e) => { console.error(String(e).slice(0, 400)); closeChrome(); process.exit(1) })
process.on('unhandledRejection', (e) => { console.error(String(e).slice(0, 400)); closeChrome(); process.exit(1) })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let list = null
for (let i = 0; i < 80 && !list; i++) { try { list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json() } catch { await sleep(250) } }
const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0; const pend = new Map(); const errors = []
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description?.slice(0, 200) ?? 'exception')
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(String(m.params.args?.[0]?.value ?? m.params.args?.[0]?.description ?? '').slice(0, 300)) })
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value }
await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false })
await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__freeze = setInterval(() => { const L = window.__habitat && window.__habitat.lifecycles; if (L && L.length) { L.forEach((l) => l.setPaused(true)); window.__frozen = true; clearInterval(window.__freeze) } }, 20)` })
const t0 = Date.now()
const ROUTE = process.env.ROUTE ?? 'ahab12'
const TGT = process.env.TGT ?? '12:2'
await send('Page.navigate', { url: `${BASE}/habitat/ahab12?at=${AT}&weatherLook=${TGT}&weatherStyle=${STYLE}${process.env.EXTRA ?? ''}` })
for (let i = 0; i < 600; i++) { if (await ev('!!window.__frozen && window.__presence && window.__presence.phase === "inside"').catch(() => false)) break; await sleep(500) }
await ev(`(() => { const H = window.__habitat
  window.__lives = H.lifecycles
  window.__target = () => { const [c, i] = '${TGT}'.split(':').map(Number); const l = window.__lives.find((x) => x.colony.index === c); return { l, r: l ? l.residents.find((r) => r.id === i) : null } }
  window.__now = () => window.__lives[0].worldStep * 0.1
  window.__step = (s) => { const n = Math.round(s / 0.1); for (let k = 0; k < n; k++) for (const l of window.__lives) l.stepOnce() }
  window.__aim = (p, at) => { const dx = at[0] - p[0], dy = at[1] - p[1], dz = at[2] - p[2]; return { p, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) } }
  window.__fov0 = H.camera.fov
  window.__shot = (q) => { const c = window.__cam; const fv = (c && c.fov) || window.__fov0; if (H.camera.fov !== fv) { H.camera.fov = fv; H.camera.updateProjectionMatrix() } if (c) { window.__presence.body.place(c.p, c.yaw, c.pitch); H.camera.position.set(...window.__presence.body.p); H.camera.quaternion.setFromEuler(new H.camera.rotation.constructor(window.__presence.body.pitch, window.__presence.body.yaw, 0, 'YXZ')) }
    H.gl.render(H.scene, H.camera); return H.gl.domElement.toDataURL('image/jpeg', q ?? 0.92) }
  { const c = H.clock; c.autoStart = false; let pending = 0; c.getDelta = () => { const d = pending; pending = 0; c.elapsedTime += d; return d }; window.__tick = (d) => { pending = d } }
  window.__presence.body.step = () => {}
  window.__frames = (n) => new Promise((res) => { let k = 0; const f = () => (++k >= n ? res(true) : requestAnimationFrame(f)); requestAnimationFrame(f) })
  return true })()`)
const log = (o) => { console.log(JSON.stringify(o)); return o }
const grab = async (name, q) => { const url = await ev(`window.__shot(${q ?? 0.92})`); writeFileSync(`${OUT}/${name}.jpg`, Buffer.from(url.split(',')[1], 'base64')) }
const setCam = async (c) => { await ev(`(window.__cam = Object.assign(window.__aim(${JSON.stringify(c.p)}, ${JSON.stringify(c.at)}), { fov: ${c.fov ?? 0} }), window.__shot(), true)`); await ev('window.__frames(4)') }
const look = async (o) => { await ev(`(window.__weatherLook && Object.assign(window.__weatherLook, ${JSON.stringify(o)}), true)`); await ev('window.__frames(3)') }
const stepTo = async (t) => { const now = await ev('window.__now()'); if (t > now) await ev(`(window.__step(${(t - now).toFixed(1)}), true)`); await ev('window.__frames(4)') }
const CAM = { close: { p: [-1.12, 0.62, -4.75], at: [-1.9, 0.1, -5.22] }, visit: { p: [0.366, 1.245, -4.331], at: [-2.84, 0.395, -5.583] } }
const END = 1838.7
log({ loadS: (Date.now() - t0) / 1000, now: await ev('window.__now()') })

// Cameras about the target: from its side (across its lean: the bend and curl in silhouette) and three-quarters.
const T = await ev(`(() => { const { r } = window.__target(); return r ? { p: r.desc.p, lean: r.desc.lean, h: r.desc.height, stage: r.stage } : { p: [0, 0, 0], lean: 0, h: 0.5, stage: null } })()`)
log({ target: TGT, ...T })
const camAt = (a, D, up, fov) => ({ p: [T.p[0] + Math.cos(a) * D, T.p[1] + up, T.p[2] + Math.sin(a) * D], at: [T.p[0] + Math.cos(T.lean) * 0.12, T.p[1] + 0.16, T.p[2] + Math.sin(T.lean) * 0.12], fov })
// (Close views beyond the readability near-fade, 1.3 m, with a longer lens; the visitor's own lens at walking height.)
const VIEWS = { side: camAt(T.lean - Math.PI / 2, 1.6, 0.5, 26), tq: camAt(T.lean - Math.PI / 2 + 0.6, 1.6, 0.6, 26), visit: camAt(T.lean - Math.PI / 2 + 0.35, 3.0, 1.15) }
const waitEnd = async () => { for (let k = 0; k < 400; k++) { const st = await ev('window.__target().r.stage'); if (st === 'ended') return k; await ev('(window.__step(0.1), true)') } return -1 }
if (MODE === 'clip') {
  // The world's own time (x1.5) while it lives; from the moment the simulation ends it, the world held and its
  // farewell advanced by the visual study clock: last breath 3.2 s, surrender 4 s, dissolution 4.3 s, rest 4.5 s.
  const VA = camAt(T.lean - Math.PI / 2 + 0.35, 3.0, 1.15), VB = camAt(T.lean + Math.PI / 2 - 0.35, 3.0, 1.15)
  for (const [n, c] of [['visitA', VA], ['visitB', VB]]) { await setCam(c); await grab(`${n}_living`) }
  await setCam(process.env.CLIPCAM === 'visitB' ? VB : VIEWS.side)
  await look({ style: STYLE, clock: null, material: process.env.MATERIAL ?? null })
  // (The quiet farewell eases within each stage, so its motion settles into small pauses between them; it rests a
  // moment at its last pulse.)
  const quiet = STYLE === 'quiet'
  const seg = quiet ? [[3.5, 0, 1], [4.5, 1, 2], [4.0, 2, 3], [2.5, 3, 3.35], [3.5, 3.35, 4]] : [[3.2, 0, 1], [4.0, 1, 2], [4.3, 2, 3], [4.5, 3, 4]]
  const smoother = (x) => x * x * x * (x * (x * 6 - 15) + 10)
  const phiAt = (t) => { for (const [d, a, b] of seg) { if (t < d) return a + (b - a) * (quiet ? smoother(t / d) : t / d); t -= d } return 4 }
  const total = seg.reduce((n, [d]) => n + d, 0)
  const meta = []
  let endedAt = null
  for (let f = 0; f < 600; f++) {
    let phi = null
    if (endedAt === null) {
      if (f % 2 === 0) await ev('(window.__step(0.1), true)')
      if ((await ev('window.__target().r.stage')) === 'ended') endedAt = f
    }
    if (endedAt !== null) { phi = phiAt((f - endedAt) / 30); await ev(`(window.__weatherLook.clock = ${phi.toFixed(4)}, true)`) }
    await ev('(window.__tick(1 / 30), true)')
    await ev('window.__frames(2)')
    await grab(`f_${String(f).padStart(5, '0')}`, 0.92)
    meta.push({ f, t: +(await ev('window.__now()')).toFixed(1), phi: phi === null ? null : +phi.toFixed(3) })
    if (phi !== null && phi >= 4 && f - endedAt > total * 30 + 15) break
  }
  writeFileSync(`${OUT}/frames.json`, JSON.stringify({ endedAt, meta }))
  for (const [n, c] of [['visitA', VA], ['visitB', VB]]) { await setCam(c); for (const ph of [0.5, 1.5, 2.5, 3.0, 3.35, 3.5]) { await look({ clock: ph }); await grab(`${n}_${String(ph).replace('.', 'p')}`) } }
  log({ endedAt, frames: meta.length })
}
if (MODE === 'debug') {
  await waitEnd(); await ev('(window.__step(0.3), true)')
  for (const ph of [0.5, 1, 2.5]) {
    await look({ style: 'farewell', clock: ph })
    log({ ph, u: await ev(`(() => { const o = []; window.__habitat.scene.traverse((m) => { const u = m.material && m.material.uniforms; if (u && u.uWc) o.push({ vis: m.visible, fade: +u.uFade.value.toFixed(3), wb: u.uWb.value.toArray().map((v) => +v.toFixed(2)), wc: u.uWc.value.toArray().map((v) => +v.toFixed(2)), wd: u.uWd.value.toArray().map((v) => +v.toFixed(2)), posture: u.uPosture ? u.uPosture.value.toArray().map((v) => +v.toFixed(2)) : null, near: u.uNearAlpha ? u.uNearAlpha.value.toArray() : null, hasWc: /uWc/.test(m.material.fragmentShader) }) }); return o })()`) })
  }
}
if (MODE === 'c05') {
  // docs/86: the landscape at this moment, as it is and in three art-direction approaches (the history field's regions
  // set from each colony's population history at this moment: an art-direction prototype, not a live mapping).
  const P = JSON.parse(readFileSync(process.env.PLACES, 'utf8'))
  const gy = await ev(`(() => { const o = {}; for (const l of window.__lives) { const ys = l.residents.map((r) => r.desc.p[1]); o[l.colony.index] = ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : 0.2 } return o })()`)
  await ev(`(() => { const H = window.__history; const P = ${JSON.stringify(P)}; P.forEach((p, k) => { H.centres.value[k].set(p.x, p.z, p.r * 1.6, 1); H.weights.value[k].set(...p.w) }); return true })()`)
  const C = Object.fromEntries(P.map((p) => [p.i, p]))
  // (Each from the side where its own history holds through the whole view: eye, target and beyond, docs/86.)
  const visitor = (i, deg, R) => { const p = C[i], y = gy[i] ?? 0.2, dx = Math.cos(deg * Math.PI / 180), dz = Math.sin(deg * Math.PI / 180)
    return { p: [p.x + dx * R, y + 1.25, p.z + dz * R], at: [p.x - dx * 1.5, y + 0.35, p.z - dz * 1.5] } }
  const VIEWS5 = {
    island: { p: [2, 24, -38], at: [2, 0, -2] },
    east: { p: [24, 9.5, -20], at: [11, 0.4, -2] },
    persistent: visitor(3, 180, 4.5),
    recolonized: visitor(0, 45, 5.5),
    abandoned: visitor(7, 30, 4.5),
    // (docs/80's visitor camera, where the ground skins are large.)
    skinsview: { p: [0.366, 1.245, -4.331], at: [-2.84, 0.395, -5.583] },
  }
  const LOOKS = { now: [0, 0, 0, 0], skins: [0, 0, 0, 1], A: [1.2, 0, 0, 1], B: [0, 1.3, 0, 1], C: [0, 0, 1.6, 1], R: [1.1, 1, 0.85, 1] }
  for (const [vn, cam] of Object.entries(VIEWS5)) {
    await setCam(cam)
    for (const [ln, m] of Object.entries(LOOKS)) { await ev(`(window.__history.mode.value.set(${m.join(',')}), true)`); await ev('window.__frames(3)'); await grab(`c05_${vn}_${ln}`) }
  }
  log({ views: Object.keys(VIEWS5).length, looks: Object.keys(LOOKS).length })
}
if (MODE === 'live') {
  // docs/85: the approved farewell on every ending, phased by the world. Natural endings near 35-36 min, each seen close
  // and at visitor distance at a few world times; what each body still holds logged with them.
  const SUBJ = ['5:3', '12:2', '3:4']
  const info = {}
  for (const k of SUBJ) info[k] = await ev(`(() => { const [c, i] = '${k}'.split(':').map(Number); const l = window.__lives.find((x) => x.colony.index === c); const r = l.residents.find((q) => q.id === i); return { p: r.desc.p, lean: r.desc.lean, h: r.desc.height } })()`)
  const cams = (I) => { const at = [I.p[0] + Math.cos(I.lean) * 0.12, I.p[1] + 0.16, I.p[2] + Math.sin(I.lean) * 0.12]; const a = I.lean - Math.PI / 2, b = I.lean + Math.PI / 2 - 0.35
    return { close: { p: [I.p[0] + Math.cos(a) * 1.6, I.p[1] + 0.5, I.p[2] + Math.sin(a) * 1.6], at, fov: 26 }, visit: { p: [I.p[0] + Math.cos(b) * 3.0, I.p[1] + 1.15, I.p[2] + Math.sin(b) * 3.0], at } } }
  for (const T of JSON.parse(process.env.TIMES ?? '[2160, 2235, 2450, 2751, 4800, 9300]')) {
    await stepTo(T)
    for (const k of SUBJ) {
      const st = await ev(`(() => { const [c, i] = '${k}'.split(':').map(Number); const l = window.__lives.find((x) => x.colony.index === c); const r = l.residents.find((q) => q.id === i); const W = l.weather; const s0 = W.keeps * r.contour0; return { stage: r.stage, since: r.stage === 'ended' ? +r.stageTime.toFixed(0) : null, labile: r.stage === 'ended' ? +Math.max(0, (r.contour - (r.stable ?? s0)) / Math.max(1e-9, r.contour0 - s0)).toFixed(3) : null, remnant: r.stage === 'ended' ? +((r.stable ?? s0) / Math.max(1e-9, s0)).toFixed(3) : null } })()`)
      log({ T, k, ...st })
      const C = cams(info[k])
      for (const v of ['close', 'visit']) { await setCam(C[v]); await grab(`live_${k.replace(':', '-')}_${T}_${v}`) }
    }
  }
}
if (MODE === 'sprobe') {
  // docs/84: static comparisons at surrender and mid-dissolution, close and at visitor distance.
  const VB = process.env.VISITSIDE === 'A' ? camAt(T.lean - Math.PI / 2 + 0.35, 3.0, 1.15) : camAt(T.lean + Math.PI / 2 - 0.35, 3.0, 1.15)
  for (const [n, c] of [['close', VIEWS.side], ['visit', VB]]) { await setCam(c); await grab(`living_${n}`) }
  await waitEnd(); await ev('(window.__step(0.3), true)')
  for (const mat of [null, 'glacial', 'roseopal', 'deeptissue']) {
    for (const [n, c] of [['close', VIEWS.side], ['visit', VB]]) {
      await setCam(c)
      for (const ph of [1.5, 2.4]) { await look({ style: 'quiet', clock: ph, material: mat }); await grab(`s_${mat ?? 's82'}_${n}_${String(ph).replace('.', 'p')}`) }
    }
  }
}
if (MODE === 'c87skins') {
  // (docs/87) The approved softened skins (alpha-to-coverage) against the same softening blended, at docs/80's view.
  const CAMS = { visit: { p: [0.366, 1.245, -4.331], at: [-2.84, 0.395, -5.583] }, near: { p: [-0.6, 0.95, -4.6], at: [-2.6, 0.15, -5.4] } }
  const LOOKS = [['now', `window.__history.apply('now')`], ['softA2C', `(window.__history.apply('skins'), window.__history.blend(false))`],
    ['softBlend', `window.__history.apply('skins')`], ['softBlend16', `(window.__history.apply('skins'), window.__history.amp.value.w = 1.6)`]]
  for (const [vn, cam] of Object.entries(CAMS)) {
    await setCam(cam)
    for (const [ln, js] of LOOKS) { await ev(`(${js}, true)`); await ev('window.__frames(4)'); await grab(`c87skins_${vn}_${ln}`) }
  }
  await ev(`(window.__history.clear(), true)`)
}
if (MODE === 'c87') {
  // docs/87: the landscape at world 6 h as it is, A (weathered continuity) and B (generational layering), its places'
  // signals set by the page's own ?history prototype table (window.__history.apply).
  const gy = await ev(`(() => { const o = {}; for (const l of window.__lives) { const ys = l.residents.map((r) => r.desc.p[1]); o[l.colony.index] = ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : 0.2 } return o })()`)
  const C = { 12: [-4.13, -7.88], 5: [5.2, 2.65], 7: [11.79, 6.51] }
  const visitor = (i, deg, R) => { const [x, z] = C[i], y = gy[i] ?? 0.2, dx = Math.cos(deg * Math.PI / 180), dz = Math.sin(deg * Math.PI / 180)
    return { p: [x + dx * R, y + 1.25, z + dz * R], at: [x - dx * 1.5, y + 0.35, z - dz * 1.5] } }
  const VIEWS = {
    elevated: { p: [6, 10, -11], at: [6.5, 0.3, 4] },
    persistent: visitor(12, 0, 4.5),
    renewed: visitor(5, 255, 4.5),
    abandoned: visitor(7, 135, 4.5),
    skinsview: { p: [0.366, 1.245, -4.331], at: [-2.84, 0.395, -5.583] },
  }
  const LOOKS = (vn) => (vn === 'skinsview' ? [['now', 'now', 1], ['skins', 'skins', 1]] : [['now', 'now', 1], ['A', 'A', 1], ['B', 'B', 1]])
  log({ gy: Object.fromEntries(Object.entries(gy).map(([k, v]) => [k, +v.toFixed(2)])) })
  for (const [vn, cam] of Object.entries(VIEWS)) {
    await setCam(cam)
    for (const [name, ln, amp] of LOOKS(vn)) { await ev(`(window.__history.apply('${ln}', ${amp}), true)`); await ev('window.__frames(4)'); await grab(`c87_${vn}_${name}`) }
  }
  await ev(`(window.__history.clear(), true)`)
  log({ views: Object.keys(VIEWS).length })
}
if (MODE === 'c05skins') {
  // (docs/86) The ground skins where docs/80 found them (world 2 h, its visitor camera, and a closer look), as drawn and
  // softened.
  const CAMS = { visit: { p: [0.366, 1.245, -4.331], at: [-2.84, 0.395, -5.583] }, near: { p: [-0.6, 0.95, -4.6], at: [-2.6, 0.15, -5.4] } }
  for (const [vn, cam] of Object.entries(CAMS)) {
    await setCam(cam)
    for (const [ln, m] of Object.entries({ now: [0, 0, 0, 0], soft: [0, 0, 0, 1] })) { await ev(`(window.__history.mode.value.set(${m.join(',')}), true)`); await ev('window.__frames(3)'); await grab(`c05skins_${vn}_${ln}`) }
  }
}
if (MODE === 'histcheck') {
  // (docs/86) The URL's ?history= look, as the page applied it.
  log({ history: await ev(`(() => { const H = window.__history; return { mode: H.mode.value.toArray(), places: H.centres.value.filter((c) => c.w > 0).length, first: H.centres.value[0].toArray().map((v) => +v.toFixed(2)) } })()`) })
  await setCam({ p: [24, 9.5, -20], at: [11, 0.4, -2] }); await ev('window.__frames(4)'); await grab('histcheck_east')
}
if (MODE === 'glinfo') {
  // (docs/86) Does the canvas the skins draw to have MSAA (alphaToCoverage grades alpha only with samples)?
  log({ gl: await ev(`(() => { const r = window.__habitat.gl, g = r.getContext(); const t = r.getRenderTarget(); return { antialias: g.getContextAttributes().antialias, samples: g.getParameter(g.SAMPLES), webgl2: r.capabilities.isWebGL2, target: t ? { samples: t.samples, w: t.width } : null, pixelRatio: r.getPixelRatio() } })()`) })
}
if (MODE === 'list') {
  const all = await ev(`(() => { const o = []; for (const l of window.__lives) for (const r of l.residents) { const d = r.desc; o.push([l.colony.index + ':' + r.id, r.stage, +d.height.toFixed(2), +(+d.width).toFixed(2), d.crests, d.ribs, +(+d.openness).toFixed(2), d.role]) } return o })()`)
  writeFileSync(`${OUT}/residents.json`, JSON.stringify(all)); log({ residents: all.length })
}
if (MODE === 'mprobe') {
  // docs/83: Study 82 and the three material treatments on its motion.
  await waitEnd(); await ev('(window.__step(0.3), true)')
  for (const mat of [null, 'nacre', 'opal', 'tissue']) {
    await setCam(VIEWS.side)
    for (const ph of [0.6, 1.5, 2.3, 2.75]) { await look({ style: 'quiet', clock: ph, material: mat }); await grab(`m_${mat ?? 's82'}_side_${String(ph).replace('.', 'p')}`) }
    const VB = camAt(T.lean + Math.PI / 2 - 0.35, 3.0, 1.15)
    await setCam(VB)
    for (const ph of [1.5, 3.35]) { await look({ style: 'quiet', clock: ph, material: mat }); await grab(`m_${mat ?? 's82'}_visit_${String(ph).replace('.', 'p')}`) }
  }
}
if (MODE === 'qprobe') {
  for (const v of ['side', 'visit']) { await setCam(VIEWS[v]); await grab(`living_${v}`) }
  await waitEnd(); await ev('(window.__step(0.3), true)')
  log({ residueAtLie: await ev(`(() => { const { l, r } = window.__target(); const d = r.desc; const x = d.p[0] + Math.cos(d.lean) * 0.45 * d.height, z = d.p[2] + Math.sin(d.lean) * 0.45 * d.height; let n = 0, s = 0, mx = 0; l.footprint(x, z, 0.5, (c) => { n++; s += l.residual[c]; mx = Math.max(mx, l.residual[c]) }); return { cells: n, mean: +(s / n).toExponential(2), max: +mx.toExponential(2) } })()`) })
  for (const v of ['side', 'visit']) {
    await setCam(VIEWS[v])
    for (const ph of (v === 'side' ? [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.35, 3.7, 4] : [1, 2, 3, 3.35])) { await look({ style: 'quiet', clock: ph }); await grab(`quiet_${v}_${String(ph).replace('.', 'p')}`) }
  }
}
if (MODE === 'probe') {
  for (const v of ['side', 'visit']) { await setCam(VIEWS[v]); await grab(`living_${v}`) }
  log({ endedAfterSteps: await waitEnd(), at: await ev('window.__now()') })
  await ev('(window.__step(0.3), true)')
  for (const style of ['mineral', 'farewell']) {
    for (const v of ['side', 'visit']) {
      await setCam(VIEWS[v])
      for (const ph of (v === 'side' ? [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4] : [1, 2.5])) { await look({ style, clock: ph }); await grab(`${style}_${v}_${String(ph).replace('.', 'p')}`) }
    }
  }
}
log({ done: MODE, s: (Date.now() - t0) / 1000, errors })
ws.close(); chrome.kill('SIGTERM')
