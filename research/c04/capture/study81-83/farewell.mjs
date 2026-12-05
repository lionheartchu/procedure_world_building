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
// (Process hygiene, docs/93: one reusable profile per study folder rather than a new one per run; the browser is closed
// on errors, on interruption (SIGINT, SIGTERM, SIGHUP) and after MAXS seconds at most, so no run is left rendering.)
const PROFILE = process.env.PROFILE ?? `${OUT}/../chrome-profile`
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, `--window-size=${W},${H}`, '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' })
// (An orphaned headless browser keeps rendering: close it whatever happens.)
const closeChrome = () => { try { chrome.kill('SIGKILL') } catch {} }
process.on('exit', closeChrome)
process.on('uncaughtException', (e) => { console.error(String(e).slice(0, 400)); closeChrome(); process.exit(1) })
process.on('unhandledRejection', (e) => { console.error(String(e).slice(0, 400)); closeChrome(); process.exit(1) })
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { console.error('stopped by', sig); closeChrome(); process.exit(130) })
const MAXS = +(process.env.MAXS ?? 3600)
setTimeout(() => { console.error(`time limit ${MAXS} s reached`); closeChrome(); process.exit(124) }, MAXS * 1000).unref()
writeFileSync(`${OUT}/pids.txt`, `node ${process.pid}\nchrome ${chrome.pid}\n`)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let list = null
for (let i = 0; i < 80 && !list; i++) { try { list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json() } catch { await sleep(250) } }
const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0; const pend = new Map(); const errors = []
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
  if (m.method === 'Inspector.targetCrashed') { console.error('renderer crashed'); closeChrome(); process.exit(3) }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description?.slice(0, 200) ?? 'exception')
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(String(m.params.args?.[0]?.value ?? m.params.args?.[0]?.description ?? '').slice(0, 300)) })
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value }
await send('Page.enable'); await send('Runtime.enable'); await send('Inspector.enable')
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false })
await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__freeze = setInterval(() => { const L = window.__habitat && window.__habitat.lifecycles; if (L && L.length) { L.forEach((l) => l.setPaused(true)); window.__frozen = true; clearInterval(window.__freeze) } }, 20)` })
const t0 = Date.now()
const ROUTE = process.env.ROUTE ?? 'ahab12'
const TGT = process.env.TGT ?? '12:2'
await send('Page.navigate', { url: `${BASE}/habitat/ahab12?at=${AT}&weatherLook=${TGT}&weatherStyle=${STYLE}${process.env.EXTRA ?? ''}` })
// (Up to 15 minutes: a fast-forward past about 10 h takes longer than 5.)
let ready = false
for (let i = 0; i < 1800; i++) {
  if (await ev('!!window.__frozen && window.__presence && window.__presence.phase === "inside"').catch(() => false)) { ready = true; break }
  // (Progress while loading, so a stall shows itself.)
  if (i % 40 === 39) console.error(JSON.stringify({ loading: (Date.now() - t0) / 1000, state: await ev('(window.__habitat ? "habitat" : "no habitat") + " " + (window.__presence ? window.__presence.phase : "-")').catch((e) => String(e).slice(0, 80)) }))
  await sleep(500)
}
if (!ready) { console.error('the page never arrived'); closeChrome(); process.exit(4) }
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
const stepTo = async (t) => { for (;;) { const now = await ev('window.__now()'); if (t - now < 0.05) break; await ev(`(window.__step(${Math.min(600, t - now).toFixed(1)}), true)`) } await ev('window.__frames(4)') }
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
if (MODE === 'c89') {
  // docs/89 (C06-A): one world, one snapshot (world 6 h), four art directions and the Habitat as drawn, from the same
  // cameras: the primary visitor view (colony 4), an elevated view, and a close view of its membranes.
  const gy = await ev(`(() => { const l = window.__lives.find((x) => x.colony.index === 4); const ys = l.residents.map((r) => r.desc.p[1]); return ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : 0.2 })()`)
  const c4 = [1.13, 5.63], d = (deg) => [Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180)]
  const [dx, dz] = d(300)
  const CAMS = {
    primary: { p: [c4[0] + dx * 5.5, gy + 1.25, c4[1] + dz * 5.5], at: [c4[0] - dx * 1.5, gy + 0.35, c4[1] - dz * 1.5] },
    elevated: { p: [6, 10, -11], at: [6.5, 0.3, 4] },
    close: { p: [c4[0] + dx * 2.8, gy + 0.95, c4[1] + dz * 2.8], at: [c4[0] - dx * 0.4, gy + 0.45, c4[1] - dz * 0.4] },
  }
  const LOOKS = (process.env.LOOKS ?? 'ref,A,B,C,D').split(',')
  for (const [vn, cam] of Object.entries(CAMS)) {
    await setCam(cam)
    for (const ln of LOOKS) {
      // (A diagnostic name, e.g. FOf0 / FOg0: the look with its membranes' or its glass's distribution off.)
      const m = /^(.*)(f0|g0)$/.exec(ln)
      await ev(`(window.__worldLook.apply('${m ? m[1] : ln}'), ${m ? `window.__worldZone.uWZo.value.${m[2] === 'f0' ? 'x' : 'y'} = 0,` : ''} true)`)
      await ev('window.__frames(4)'); await grab(`c89_${vn}_${ln}`)
    }
  }
  await ev(`(window.__worldLook.apply('ref'), true)`)
}
if (MODE === 'c91') {
  // docs/91 (C06 Residual Afterglow): the Habitat as drawn and the staged global decline (STAGES, e.g. 'ref,AG@0.5,AG':
  // a look and how far toward its endpoint), one snapshot (world 6 h), docs/89-90's cameras.
  const gy = await ev(`(() => { const l = window.__lives.find((x) => x.colony.index === 4); const ys = l.residents.map((r) => r.desc.p[1]); return ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : 0.2 })()`)
  const c4 = [1.13, 5.63], d = (deg) => [Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180)]
  const [dx, dz] = d(300)
  const CAMS = {
    primary: { p: [c4[0] + dx * 5.5, gy + 1.25, c4[1] + dz * 5.5], at: [c4[0] - dx * 1.5, gy + 0.35, c4[1] - dz * 1.5] },
    elevated: { p: [6, 10, -11], at: [6.5, 0.3, 4] },
    close: { p: [c4[0] + dx * 2.8, gy + 0.95, c4[1] + dz * 2.8], at: [c4[0] - dx * 0.4, gy + 0.45, c4[1] - dz * 0.4] },
  }
  log({ living: await ev(`(() => { const o = {}; for (const l of window.__lives) o[l.colony.index] = l.residents.filter((r) => r.stage !== 'ended').length; return o })()`) })
  if (process.env.RID) {
    // (A living resident close, RID 'colony:id', seen across its face from RDIST m, the eye RH m over its foot.)
    const r = await ev(`(() => { const [c, i] = '${process.env.RID}'.split(':').map(Number); const l = window.__lives.find((x) => x.colony.index === c); const q = l && l.residents.find((q) => q.id === i); return q ? { stage: q.stage, p: q.desc.p, h: q.desc.height, lean: q.desc.lean } : null })()`)
    if (r) {
      const D = +(process.env.RDIST ?? 1.9), ang = r.lean + +(process.env.RANG ?? 0.5)
      CAMS.resident = { p: [r.p[0] + Math.cos(ang) * D, r.p[1] + +(process.env.RH ?? 0.8), r.p[2] + Math.sin(ang) * D], at: [r.p[0], r.p[1] + r.h * 0.55, r.p[2]] }
      log({ resident: process.env.RID, stage: r.stage, h: +r.h.toFixed(2), cam: CAMS.resident })
    }
  }
  const STAGES = (process.env.STAGES ?? 'ref,AG').split(',')
  const ONLY = process.env.VIEWS ? process.env.VIEWS.split(',') : null
  for (const [vn, cam] of Object.entries(CAMS)) {
    if (ONLY && !ONLY.includes(vn)) continue
    await setCam(cam)
    for (const s of STAGES) {
      const [ln, st] = s.split('@')
      await ev(`(window.__worldLook.apply('${ln}', ${st ?? 1}), true)`)
      await ev('window.__frames(4)'); await grab(`c91_${vn}_${s.replace('@', '-')}`, 0.95)
    }
  }
  await ev(`(window.__worldLook.apply('ref'), true)`)
}
if (MODE === 'c91tune') {
  // docs/91 tuning: variants of the look (VARIANTS, a JSON file: { name: patch }), each deep-merged into a fresh copy of
  // LOOK's definition and applied live, from docs/89-90's cameras.
  const gy = await ev(`(() => { const l = window.__lives.find((x) => x.colony.index === 4); const ys = l.residents.map((r) => r.desc.p[1]); return ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : 0.2 })()`)
  const c4 = [1.13, 5.63], d = (deg) => [Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180)]
  const [dx, dz] = d(300)
  const CAMS = {
    primary: { p: [c4[0] + dx * 5.5, gy + 1.25, c4[1] + dz * 5.5], at: [c4[0] - dx * 1.5, gy + 0.35, c4[1] - dz * 1.5] },
    elevated: { p: [6, 10, -11], at: [6.5, 0.3, 4] },
    close: { p: [c4[0] + dx * 2.8, gy + 0.95, c4[1] + dz * 2.8], at: [c4[0] - dx * 0.4, gy + 0.45, c4[1] - dz * 0.4] },
  }
  // (A living resident close: the tallest living resident of RCOL (or of the colony with the most living), seen across
  // its face from RDIST m, the eye at RH m over its foot.)
  const living = await ev(`(() => { const out = []; for (const l of window.__lives) for (const r of l.residents) if (r.stage !== 'ended') out.push({ c: l.colony.index, id: r.id, stage: r.stage, p: r.desc.p.map((v) => +v.toFixed(2)), h: +(r.desc.height || 0).toFixed(2), lean: +(r.desc.lean || 0).toFixed(2) }); return out })()`)
  log({ living })
  {
    const RC = process.env.RCOL ? +process.env.RCOL : null
    const pool = living.filter((r) => (RC == null || r.c === RC) && r.stage !== 'dormant')
    const r = (process.env.RID ? living.find((q) => `${q.c}:${q.id}` === process.env.RID) : null) ?? pool.sort((a, b) => b.h - a.h)[0]
    if (r) {
      const D = +(process.env.RDIST ?? 1.9), ang = r.lean + +(process.env.RANG ?? 0.5)
      CAMS.resident = { p: [r.p[0] + Math.cos(ang) * D, r.p[1] + +(process.env.RH ?? 0.8), r.p[2] + Math.sin(ang) * D], at: [r.p[0], r.p[1] + r.h * 0.55, r.p[2]] }
      log({ residentCam: `${r.c}:${r.id}`, stage: r.stage, h: r.h })
    }
  }
  const LOOK = process.env.LOOK ?? 'AG'
  const V = JSON.parse(readFileSync(process.env.VARIANTS, 'utf8'))
  await ev(`(() => { const W = window.__worldLook; W.base = JSON.parse(JSON.stringify(W.looks['${LOOK}']))
    W.merge = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) { a[k] = a[k] || {}; W.merge(a[k], b[k]) } else a[k] = b[k] } return a }
    W.kindOf = (m) => { const u = m.uniforms || {}; if (u.uDeepBasin) return 'terrain'; if (u.uShallow) return 'water'; if (u.uSmoky && u.uCore && u.uLav) return 'vein'; if (u.uHarmony) return 'glass'; if (u.uLilac && u.uEdge) return 'skin'; if (u.uPass && u.uDeepM) return 'residue'; if (u.uGraze) return 'tissue'; if (m.defines && m.defines.WEATHERING !== undefined) return 'resident'; if (u.uPores || u.uFibre) return 'form'; if (u.uPale && u.uDeep && u.uChamp) return 'crystal'; return 'other' }
    W.hidden = []
    W.variant = (patch) => { const hide = patch.__hide || []; const p = JSON.parse(JSON.stringify(patch)); delete p.__hide
      for (const o of W.hidden) o.visible = true; W.hidden = []
      W.looks['${LOOK}'] = W.merge(JSON.parse(JSON.stringify(W.base)), p); W.apply('${LOOK}', p.__stage ?? 1)
      if (hide.length) window.__habitat.scene.traverse((o) => { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (o.visible && m && hide.includes(W.kindOf(m))) { o.visible = false; W.hidden.push(o) } }) }
    return true })()`)
  const ONLY = process.env.VIEWS ? process.env.VIEWS.split(',') : null
  for (const [vn, cam] of Object.entries(CAMS)) {
    if (ONLY && !ONLY.includes(vn)) continue
    await setCam(cam)
    for (const [name, patch] of Object.entries(V)) {
      await ev(`(window.__worldLook.variant(${JSON.stringify(patch)}), true)`)
      await ev('window.__frames(4)'); await grab(`t91_${vn}_${name}`, 0.95)
    }
  }
  await ev(`((window.__worldLook.hidden || []).forEach((o) => (o.visible = true)), window.__worldLook.apply('ref'), true)`)
}
if (MODE === 'c91probe') {
  // docs/91: the living residents' drawing under the staged decline: one resident's breath, gathering, posture and wind
  // over 12 s of the drawing clock (the world held), at the Habitat (0) and the endpoint (1); and every resident's
  // decline uniform (0 for an ended contour); then RID close with the residents hidden, to find them in the frame.
  const RID = process.env.RID ?? '12:23'
  await ev(`(() => { const [c, i] = '${RID}'.split(':').map(Number); const l = window.__lives.find((x) => x.colony.index === c); const r = l.residents.find((q) => q.id === i)
    const ms = []; window.__habitat.scene.traverse((o) => { const m = o.material; const u = m && m.uniforms; if (u && u.uBase && u.uLivingMove && Math.hypot(u.uBase.value.x - r.desc.p[0], u.uBase.value.z - r.desc.p[2]) < 1e-3) ms.push(m) })
    window.__probeM = ms; return ms.length })()`).then((n) => log({ materials: n }))
  for (const st of [1, 0]) {
    await ev(`(window.__worldLook.apply('AG', ${st}), true)`)
    await ev('window.__frames(3)')
    const rows = []
    for (let f = 0; f < 360; f++) {
      await ev('(window.__tick(1 / 30), true)'); await ev('window.__frames(1)')
      if (f % 3 === 0) rows.push(await ev(`(() => { const u = window.__probeM[0].uniforms; return [u.uLivingMove.value.x, u.uLivingMove.value.y, u.uPosture.value.x, u.uPosture.value.z, u.uWind.value.x, u.uWind.value.z, u.uDeclineR ? u.uDeclineR.value : -1, u.uEdgeGlow ? u.uEdgeGlow.value : -1] })()`))
    }
    const col = (k) => rows.map((r) => r[k])
    const mm = (a) => [Math.min(...a), Math.max(...a)].map((v) => +v.toFixed(4))
    // (Breath period: the mean spacing of the gathering's upward zero crossings about its mean.)
    const g = col(0), mean = g.reduce((a, b) => a + b, 0) / g.length, ups = []
    for (let k = 1; k < g.length; k++) if (g[k - 1] < mean && g[k] >= mean) ups.push(k * 0.1)
    log({ stage: st, gather: mm(g), drawDown: mm(col(1)), footBend: mm(col(2)), crestFold: mm(col(3)), windX: mm(col(4)), windZ: mm(col(5)), declineR: mm(col(6)), edgeGlow: mm(col(7)), breathUps: ups.map((v) => +v.toFixed(1)) })
  }
  // (Every resident's share: living ones the endpoint's, ended contours 0.)
  await ev(`(window.__worldLook.apply('AG', 1), true)`); await ev('window.__frames(3)')
  log({ shares: await ev(`(() => { const o = { living: [], ended: [] }; window.__habitat.scene.traverse((x) => { const u = x.material && x.material.uniforms; if (u && u.uDeclineR && u.uBase) { const p = [u.uBase.value.x, u.uBase.value.z]; let st = null; for (const l of window.__lives) for (const r of l.residents) if (Math.hypot(r.desc.p[0] - p[0], r.desc.p[2] - p[1]) < 1e-3) st = r.stage; (st === 'ended' ? o.ended : o.living).push(+u.uDeclineR.value.toFixed(2)) } }); const s = (a) => ({ n: a.length, min: Math.min(...a), max: Math.max(...a) }); return { living: s(o.living), ended: s(o.ended) } })()`) })
}
if (MODE === 'c91clip') {
  // docs/91 preview: STAGE ('AG@1', 'ref'), the world running in real time from AT (0.1 s every third frame), the drawing
  // clock 1/30 s a frame; a visitor's slow sideways drift (DRIFT m, eased) about RID, seen across its face from RDIST m.
  const [ln, st] = (process.env.STAGE ?? 'AG@1').split('@')
  await ev(`(window.__worldLook.apply('${ln}', ${st ?? 1}), true)`)
  const RID = process.env.RID ?? '12:23'
  const r = await ev(`(() => { const [c, i] = '${RID}'.split(':').map(Number); const l = window.__lives.find((x) => x.colony.index === c); const q = l.residents.find((q) => q.id === i); return { stage: q.stage, p: q.desc.p, h: q.desc.height, lean: q.desc.lean } })()`)
  const D = +(process.env.RDIST ?? 2.2), ang = r.lean + +(process.env.RANG ?? 0.5), RH = +(process.env.RH ?? 0.75)
  const base = { p: [r.p[0] + Math.cos(ang) * D, r.p[1] + RH, r.p[2] + Math.sin(ang) * D], at: [r.p[0], r.p[1] + r.h * 0.5, r.p[2]] }
  const side = [-Math.sin(ang), Math.cos(ang)]
  const N = +(process.env.FRAMES ?? 300), drift = +(process.env.DRIFT ?? 0.3)
  const camAtF = (f) => { const e = 0.5 - 0.5 * Math.cos(Math.PI * f / (N - 1)), off = (e - 0.5) * drift
    return { p: [base.p[0] + side[0] * off, base.p[1], base.p[2] + side[1] * off], at: [base.at[0] + side[0] * off * 0.4, base.at[1], base.at[2] + side[1] * off * 0.4] } }
  // (Two seconds of drawing first, so its springs settle from the look's change.)
  await setCam(camAtF(0))
  for (let k = 0; k < 60; k++) { await ev('(window.__tick(1 / 30), true)'); await ev('window.__frames(1)') }
  // (A still with the residents hidden, to find them in the frame.)
  await ev(`(() => { window.__hid = []; window.__habitat.scene.traverse((o) => { const m = o.material; if (o.visible && m && m.defines && m.defines.WEATHERING !== undefined && m.uniforms.uDeclineR) { o.visible = false; window.__hid.push(o) } }); return true })()`)
  await grab('noresidents', 0.93)
  await ev('(window.__hid.forEach((o) => (o.visible = true)), true)')
  // (Guard: the basin haze has dropped out of the odd shot (docs/91). The band where it lies is read in the same task as
  // each shot; a shot more than 8 levels under the running median is taken again after one more drawn frame (no time
  // advanced), up to three times, and logged.)
  await ev(`(() => { const gl = window.__habitat.gl; window.__band = () => { const g = gl.getContext(); const w = g.drawingBufferWidth, h = g.drawingBufferHeight; const x0 = Math.round(w * 0.16), y0 = Math.round(h * 0.58), W = Math.round(w * 0.36), Hh = Math.round(h * 0.14); const px = new Uint8Array(W * Hh * 4); g.readPixels(x0, y0, W, Hh, g.RGBA, g.UNSIGNED_BYTE, px); let s = 0; for (let i = 0; i < px.length; i += 4) s += px[i] + px[i + 1] + px[i + 2]; return s / (px.length / 4) / 3 }; return true })()`)
  // (The frame shot is the loop's own, the one that consumed the tick: the AirWisps are drawn from their motion and
  // vanish from a frame drawn with no time advanced, so a manual render after the loop's frame lost them on some ticks.
  // A gl.render wrapper keeps that frame's canvas, the camera placed on it as the shot would.)
  await ev(`(() => { const H = window.__habitat, gl = H.gl, R = gl.render.bind(gl), c = H.clock, gd = c.getDelta.bind(c)
    window.__lastDelta = 0; c.getDelta = () => { const d = gd(); window.__lastDelta = d; return d }
    window.__capNext = false; window.__capURL = null; window.__capBand = null
    gl.render = (scene, cam) => {
      const take = window.__capNext && gl.getRenderTarget() === null && scene === H.scene && window.__lastDelta > 0
      if (take) { const C = window.__cam; window.__presence.body.place(C.p, C.yaw, C.pitch); H.camera.position.set(...window.__presence.body.p); H.camera.quaternion.setFromEuler(new H.camera.rotation.constructor(window.__presence.body.pitch, window.__presence.body.yaw, 0, 'YXZ')); H.camera.updateMatrixWorld() }
      R(scene, cam)
      if (take) { window.__capURL = gl.domElement.toDataURL('image/jpeg', 0.93); window.__capBand = window.__band(); window.__capNext = false }
    }
    return true })()`)
  const bands = [], reshots = []
  const t0w = await ev('window.__now()')
  for (let f = 0; f < N; f++) {
    if (f % 3 === 0) await ev('(window.__step(0.1), true)')
    const c = camAtF(f)
    await ev(`(window.__cam = Object.assign(window.__aim(${JSON.stringify(c.p)}, ${JSON.stringify(c.at)}), { fov: 0 }), window.__capURL = null, window.__capNext = true, window.__tick(1 / 30), true)`)
    let got = null
    for (let k = 0; k < 20 && !got; k++) { await ev('window.__frames(1)'); got = await ev('window.__capURL ? [window.__capURL, window.__capBand] : null') }
    if (!got) throw new Error('no frame captured at ' + f)
    const [url, b] = got
    const med = bands.length > 8 ? bands.slice(-30).sort((x, y) => x - y)[Math.floor(Math.min(30, bands.length) / 2)] : null
    if (med !== null && b < med - 8) reshots.push([f, f % 3, +b.toFixed(1), +med.toFixed(1)])
    bands.push(b)
    writeFileSync(`${OUT}/f_${String(f).padStart(4, '0')}.jpg`, Buffer.from(url.split(',')[1], 'base64'))
  }
  log({ stage: process.env.STAGE, resident: RID, residentStage: r.stage, frames: N, world: [t0w, await ev('window.__now()')].map((v) => +v.toFixed(1)), cam0: camAtF(0), reshots, bandRange: [Math.min(...bands), Math.max(...bands)].map((v) => +v.toFixed(1)) })
  await ev(`(window.__worldLook.apply('ref'), true)`)
}
if (MODE === 'c91wall') {
  // Which layer moves on the wall clock: with no tick and no world step, shots 1.5 s of wall time apart, diffed per
  // top-level scene object hidden in turn (a layer whose hiding removes the difference is the one).
  await setCam({ p: [-3.95, 0.89, -4.01], at: [-5.08, 0.44, -5.91] })
  const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms))
  const H = '(window.__habitat)'
  const kids = await ev(`(() => ${H}.scene.children.map((o, i) => i + ':' + (o.name || o.type) + ':' + o.children.length))()`)
  log({ kids })
  const diffAt = async (hideIdx) => {
    await ev(`(() => { ${H}.scene.children.forEach((o, i) => { if (o.__vis === undefined) o.__vis = o.visible; o.visible = i === ${hideIdx} ? false : o.__vis }); return true })()`)
    await ev('window.__frames(2)')
    const a = await ev('window.__shot(0.9)'); await sleepMs(1500); const b = await ev('window.__shot(0.9)')
    writeFileSync(`${OUT}/w_${hideIdx}_a.jpg`, Buffer.from(a.split(',')[1], 'base64')); writeFileSync(`${OUT}/w_${hideIdx}_b.jpg`, Buffer.from(b.split(',')[1], 'base64'))
  }
  await diffAt(-1)
  const n = await ev(`${H}.scene.children.length`)
  for (let i = 0; i < n; i++) await diffAt(i)
  await ev(`(() => { ${H}.scene.children.forEach((o) => { if (o.__vis !== undefined) o.visible = o.__vis }); return true })()`)
}
if (MODE === 'c91haze') {
  // The basin haze dropping out of some frames: the loop's own frame (a gl.render wrapper keeps the last render to the
  // canvas) against the harness's manual shot, frame by frame, with the band's brightness read back in the page.
  await setCam({ p: [-3.95, 0.89, -4.01], at: [-5.08, 0.44, -5.91] })
  await ev(`(() => { const H = window.__habitat, gl = H.gl, R = gl.render.bind(gl)
    const band = () => { const g = gl.getContext(); const w = g.drawingBufferWidth, h = g.drawingBufferHeight; const x0 = Math.round(w * 0.16), y0 = Math.round(h * (1 - 0.42)), W = Math.round(w * 0.36), Hh = Math.round(h * 0.14); const px = new Uint8Array(W * Hh * 4); g.readPixels(x0, y0, W, Hh, g.RGBA, g.UNSIGNED_BYTE, px); let s = 0; for (let i = 0; i < px.length; i += 4) s += px[i] + px[i + 1] + px[i + 2]; return s / (px.length / 4) / 3 }
    window.__band = band; window.__loopBand = []; window.__nullRenders = 0
    gl.render = (scene, cam) => { R(scene, cam); if (gl.getRenderTarget() === null && scene === H.scene) { window.__nullRenders++; window.__loopBand.push(band()) } }
    return true })()`)
  const rows = []
  const MOVE = process.env.MOVE === '1'
  for (let f = 0; f < 90; f++) {
    if (f % 3 === 0) await ev('(window.__step(0.1), true)')
    await ev('(window.__tick(1 / 30), true)')
    if (MOVE) { const off = (f / 89 - 0.5) * 0.3; await ev(`(window.__cam = Object.assign(window.__aim([${-3.95 + 0.88 * off}, 0.89, ${-4.01 - 0.47 * off}], [${-5.08 + 0.35 * off}, 0.44, ${-5.91 - 0.19 * off}]), { fov: 0 }), true)`) }
    await ev('(window.__loopBand = [], true)')
    await ev('window.__frames(1)')
    const loop = await ev('window.__loopBand.slice()')
    const manual = await ev(`(() => { window.__shot(0.5); return window.__band() })()`)
    rows.push([f, loop.map((v) => +v.toFixed(1)), +manual.toFixed(1)])
  }
  const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)]
  const lm = med(rows.flatMap((r) => r[1])), mm = med(rows.map((r) => r[2]))
  log({ loopMedian: lm, manualMedian: mm, loopDips: rows.filter((r) => r[1].some((v) => v < lm - 8)).map((r) => [r[0], r[1]]), manualDips: rows.filter((r) => r[2] < mm - 8).map((r) => [r[0], r[2]]), rendersPerFrame: [...new Set(rows.map((r) => r[1].length))] })
}
if (MODE === 'c91hazeprobe') {
  // What changes with the basin haze's dropouts: its march uniforms per tick (floor texture identities, water and
  // floor levels, time, amount), against the band's brightness.
  await setCam({ p: [-3.95, 0.89, -4.01], at: [-5.08, 0.44, -5.91] })
  await ev(`(() => { const H = window.__habitat, gl = H.gl
    window.__band = () => { const g = gl.getContext(); const w = g.drawingBufferWidth, h = g.drawingBufferHeight; const x0 = Math.round(w * 0.16), y0 = Math.round(h * 0.58), W = Math.round(w * 0.36), Hh = Math.round(h * 0.14); const px = new Uint8Array(W * Hh * 4); g.readPixels(x0, y0, W, Hh, g.RGBA, g.UNSIGNED_BYTE, px); let s = 0; for (let i = 0; i < px.length; i += 4) s += px[i] + px[i + 1] + px[i + 2]; return s / (px.length / 4) / 3 }
    let march = null; const seen = []; H.scene.traverse((o) => { const m = o.material; if (m && m.uniforms && m.uniforms.uHaze) seen.push(o) })
    // (The march lives in its own scene: found through a composite's texture's render target is not possible, so through the renderer.)
    const R = gl.render.bind(gl); gl.render = (scene, cam) => { if (!march) scene.traverse((o) => { const u = o.material && o.material.uniforms; if (u && u.uFloorAround && u.uAmount) march = o.material }); R(scene, cam) }
    window.__march = () => march
    return seen.length })()`).then((n) => log({ composites: n }))
  await ev('window.__frames(3)')
  const rows = []
  for (let f = 0; f < 150; f++) {
    if (f % 3 === 0) await ev('(window.__step(0.1), true)')
    await ev('(window.__tick(1 / 30), true)')
    await ev('window.__frames(1)')
    rows.push(await ev(`(() => { window.__shot(0.5); const b = window.__band(); const m = window.__march(); const u = m ? m.uniforms : null
      return u ? [${'${f}'}, +b.toFixed(1), u.uFloor.value ? u.uFloor.value.uuid.slice(0, 6) : null, u.uFloorAround.value ? u.uFloorAround.value.uuid.slice(0, 6) : null, +u.uWaterY.value.toFixed(4), +u.uFloorMin.value.toFixed(4), +u.uTime.value.toFixed(3), +u.uAmount.value.toFixed(3), +u.uFieldSize.value.toFixed(2)] : [${'${f}'}, +b.toFixed(1)] })()`.replace('${f}', String(f)).replace('${f}', String(f))))
  }
  const bands = rows.map((r) => r[1]).sort((a, b) => a - b), med = bands[Math.floor(bands.length / 2)]
  const dips = rows.filter((r) => r[1] < med - 8)
  log({ median: med, dips: dips.length, dipRows: dips.slice(0, 12), sampleNormal: rows.filter((r) => r[1] >= med - 8).slice(0, 6), floorIds: [...new Set(rows.map((r) => r[2]))].length, aroundIds: [...new Set(rows.map((r) => r[3]))].length, water: [...new Set(rows.map((r) => r[4]))].slice(0, 8), amount: [...new Set(rows.map((r) => r[7]))] })
}
if (MODE === 'c92') {
  // docs/92: representative moments of seed 0's record (research/c06/s92_episodes.json), in time order, the world stepped
  // between them in lockstep (as ?at= and the headless runs step it). At each: a visitor's view across the episode's
  // colony (eye 1.25 m), a close view of its residents (eye 0.9 m) and, where asked, an elevated view; with every
  // resident's place on screen and its state (stage, fill) for annotation. STAGED (optional): the same visitor view
  // under Residual Afterglow's atmosphere with the residents drawn as they are (their decline share 0).
  const EPS = JSON.parse(readFileSync(process.env.EPISODES, 'utf8'))
  const groupOf = async (col) => ev(`(() => { const out = []; for (const l of window.__lives) for (const r of l.residents) { const c = r.desc.colony ?? l.colony.index; if (c !== ${'${col}'} && l.colony.index !== ${'${col}'}) continue; out.push({ c: l.colony.index, id: r.id, stage: r.stage, fill: r.need > 0 ? r.body / r.need : 0, p: r.desc.p, h: r.desc.height, recline: r.recline ?? 0, ended: r.stage === 'ended' }) } const L = window.__lives.find((x) => x.colony.index === ${'${col}'}); return { residents: out, colony: L ? { x: L.colony.x, z: L.colony.z, r: L.colony.radius } : null } })()`.replaceAll('${col}', String(col)))
  const project = async () => ev(`(() => { const H = window.__habitat, cam = H.camera; cam.updateMatrixWorld(); const V = cam.matrixWorldInverse.elements, P = cam.projectionMatrix.elements, W = H.gl.domElement.width, Hh = H.gl.domElement.height
    const pr = (x, y, z) => { const cx = V[0] * x + V[4] * y + V[8] * z + V[12], cy = V[1] * x + V[5] * y + V[9] * z + V[13], cz = V[2] * x + V[6] * y + V[10] * z + V[14], cw = V[3] * x + V[7] * y + V[11] * z + V[15]
      const px = P[0] * cx + P[4] * cy + P[8] * cz + P[12] * cw, py = P[1] * cx + P[5] * cy + P[9] * cz + P[13] * cw, pw = P[3] * cx + P[7] * cy + P[11] * cz + P[15] * cw
      return pw > 0 ? [((px / pw + 1) / 2) * W, ((1 - py / pw) / 2) * Hh, -cz] : null }
    const out = []; for (const l of window.__lives) for (const r of l.residents) { const f = pr(r.desc.p[0], r.desc.p[1], r.desc.p[2]); const top = pr(r.desc.p[0], r.desc.p[1] + r.desc.height * 1.4 * (1 - 0.6 * (r.recline ?? 0)), r.desc.p[2]); if (f && f[0] > -50 && f[0] < W + 50 && f[1] > -50 && f[1] < Hh + 50 && f[2] < 14) out.push({ c: l.colony.index, id: r.id, stage: r.stage, fill: +(r.need > 0 ? r.body / r.need : 0).toFixed(3), foot: f.map((v) => +v.toFixed(1)), top: top ? top.map((v) => +v.toFixed(1)) : null }) }
    return out })()`)
  const camsFor = (g, e) => {
    const live = g.residents.filter((r) => !r.ended)
    const pts = (live.length ? live : g.residents).map((r) => [r.p[0], r.p[2]])
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length
    const gy = (live.length ? live : g.residents).reduce((s, r) => s + r.p[1], 0) / Math.max(1, (live.length ? live : g.residents).length)
    // (Looking along the group's narrower spread, so its residents stand side by side across the frame.)
    let sxx = 0, szz = 0, sxz = 0
    for (const [x, z] of pts) { sxx += (x - cx) ** 2; szz += (z - cz) ** 2; sxz += (x - cx) * (z - cz) }
    const major = 0.5 * Math.atan2(2 * sxz, sxx - szz)
    const spread = Math.sqrt(Math.max(sxx, szz) / Math.max(1, pts.length))
    // (An episode may fix the bearing and the centre, so several moments of one colony share a view.)
    const th = e.theta != null ? e.theta : major + Math.PI / 2 + +(process.env.TURN ?? 0)
    const ctr = e.centre ?? [cx, cz]
    const D = e.dist ?? Math.max(3.6, 2.4 + 1.6 * spread), d2 = e.dist2 ?? Math.max(2.2, 1.4 + spread)
    const cx0 = ctr[0], cz0 = ctr[1]
    return {
      visitor: { p: [cx0 + Math.cos(th) * D, gy + 1.25, cz0 + Math.sin(th) * D], at: [cx0 - Math.cos(th) * 0.8, gy + 0.3, cz0 - Math.sin(th) * 0.8] },
      close: { p: [cx0 + Math.cos(th + 0.35) * d2, gy + 0.9, cz0 + Math.sin(th + 0.35) * d2], at: [cx0, gy + 0.32, cz0] },
      elevated: { p: [cx0 + Math.cos(th) * 9, gy + 7.5, cz0 + Math.sin(th) * 9], at: [cx0 - Math.cos(th) * 3, gy, cz0 - Math.sin(th) * 3] },
    }
  }
  const shots = {}
  for (const e of EPS) {
    await stepTo(e.minute * 60)
    const g = await groupOf(e.colony)
    const C = camsFor(g, e)
    shots[e.name] = { minute: e.minute, colony: e.colony, now: await ev('window.__now()'), group: g.residents.map((r) => ({ ...r, p: r.p.map((v) => +v.toFixed(2)), fill: +r.fill.toFixed(3) })), views: {} }
    for (const vn of e.views ?? ['visitor', 'close']) {
      await setCam(C[vn])
      await grab(`c92_${e.name}_${vn}`, 0.95)
      shots[e.name].views[vn] = { cam: C[vn], residents: await project() }
    }
    if (e.staged) {
      await setCam(C.visitor)
      await ev(`(() => { const L = window.__worldLook.looks.AG; window.__ag0 = JSON.parse(JSON.stringify(L.zone.decline)); L.zone.decline = [L.zone.decline[0], 0, L.zone.decline[2], L.zone.decline[3]]; window.__worldLook.apply('AG', 1); return true })()`)
      await ev('window.__frames(4)'); await grab(`c92_${e.name}_visitor_staged-afterglow`, 0.95)
      await ev(`(() => { window.__worldLook.looks.AG.zone.decline = window.__ag0; window.__worldLook.apply('ref'); return true })()`)
      await ev('window.__frames(4)')
    }
    log({ episode: e.name, minute: e.minute, colony: e.colony, now: shots[e.name].now, living: g.residents.filter((r) => !r.ended).map((r) => `${r.c}:${r.id} ${r.stage} ${r.fill.toFixed(2)}`) })
  }
  writeFileSync(`${OUT}/c92_shots.json`, JSON.stringify(shots))
}
if (MODE === 'c92clip') {
  // docs/92 preview: at MINUTE (seed 0's world), a visitor's slow arc past colony COL's group (eye 1.25 m, ARC radians
  // over FRAMES frames at 30 fps), the world running in real time (0.1 s every third frame), each frame the render
  // loop's own (the AirWisps are drawn from their motion; see c91clip). STAGE: 'ref' or 'AG@1' (staged atmosphere;
  // with RESIDENTS=own the residents' decline share is 0, so they are drawn as they are).
  const COL = +process.env.COL, MINUTE = +process.env.MINUTE
  await stepTo(MINUTE * 60)
  const [ln, st] = (process.env.STAGE ?? 'ref').split('@')
  if (process.env.RESIDENTS === 'own') await ev(`(() => { const L = window.__worldLook.looks.AG; L.zone.decline = [L.zone.decline[0], 0, L.zone.decline[2], L.zone.decline[3]]; return true })()`)
  await ev(`(window.__worldLook.apply('${ln}', ${st ?? 1}), true)`)
  const g = await ev(`(() => { const out = []; for (const l of window.__lives) for (const r of l.residents) { if (r.stage === 'ended') continue; const c = r.desc.colony ?? l.colony.index; if (c !== ${COL}) continue; out.push({ p: r.desc.p }) } return out })()`)
  // (CENTRE 'x,z', TH and DIST fix the path, so moments of one colony share it.)
  const fixed = process.env.CENTRE ? process.env.CENTRE.split(',').map(Number) : null
  // (GY: the ground height to look from, for a colony with no living to place it.)
  const cx = fixed ? fixed[0] : g.reduce((s, r) => s + r.p[0], 0) / g.length, cz = fixed ? fixed[1] : g.reduce((s, r) => s + r.p[2], 0) / g.length, gy = process.env.GY ? +process.env.GY : g.reduce((s, r) => s + r.p[1], 0) / Math.max(1, g.length)
  let sxx = 0, szz = 0, sxz = 0
  for (const r of g) { sxx += (r.p[0] - cx) ** 2; szz += (r.p[2] - cz) ** 2; sxz += (r.p[0] - cx) * (r.p[2] - cz) }
  const th0 = process.env.TH ? +process.env.TH : 0.5 * Math.atan2(2 * sxz, sxx - szz) + Math.PI / 2 + +(process.env.TURN ?? 0)
  const spread = Math.sqrt(Math.max(sxx, szz) / Math.max(1, g.length))
  const D = +(process.env.DIST ?? Math.max(3.2, 2.2 + 1.4 * spread)), N = +(process.env.FRAMES ?? 360), ARC = +(process.env.ARC ?? 0.5)
  const camAtF = (f) => { const e = 0.5 - 0.5 * Math.cos(Math.PI * f / (N - 1)), th = th0 + (e - 0.5) * ARC
    return { p: [cx + Math.cos(th) * D, gy + 1.25, cz + Math.sin(th) * D], at: [cx, gy + 0.32, cz] } }
  await setCam(camAtF(0))
  for (let k = 0; k < 60; k++) { await ev('(window.__tick(1 / 30), true)'); await ev('window.__frames(1)') }
  await ev(`(() => { const gl = window.__habitat.gl; window.__band = () => { const g = gl.getContext(); const w = g.drawingBufferWidth, h = g.drawingBufferHeight; const x0 = Math.round(w * 0.16), y0 = Math.round(h * 0.58), W = Math.round(w * 0.36), Hh = Math.round(h * 0.14); const px = new Uint8Array(W * Hh * 4); g.readPixels(x0, y0, W, Hh, g.RGBA, g.UNSIGNED_BYTE, px); let s = 0; for (let i = 0; i < px.length; i += 4) s += px[i] + px[i + 1] + px[i + 2]; return s / (px.length / 4) / 3 }
    const H = window.__habitat, R = gl.render.bind(gl), c = H.clock, gd = c.getDelta.bind(c)
    window.__lastDelta = 0; c.getDelta = () => { const d = gd(); window.__lastDelta = d; return d }
    window.__capNext = false; window.__capURL = null; window.__capBand = null
    gl.render = (scene, cam) => {
      const take = window.__capNext && gl.getRenderTarget() === null && scene === H.scene && window.__lastDelta > 0
      if (take) { const C = window.__cam; window.__presence.body.place(C.p, C.yaw, C.pitch); H.camera.position.set(...window.__presence.body.p); H.camera.quaternion.setFromEuler(new H.camera.rotation.constructor(window.__presence.body.pitch, window.__presence.body.yaw, 0, 'YXZ')); H.camera.updateMatrixWorld() }
      R(scene, cam)
      if (take) { window.__capURL = gl.domElement.toDataURL('image/jpeg', 0.93); window.__capBand = window.__band(); window.__capNext = false }
    }
    return true })()`)
  const bands = []
  const t0w = await ev('window.__now()')
  for (let f = 0; f < N; f++) {
    if (f % 3 === 0) await ev('(window.__step(0.1), true)')
    const c = camAtF(f)
    await ev(`(window.__cam = Object.assign(window.__aim(${JSON.stringify(c.p)}, ${JSON.stringify(c.at)}), { fov: 0 }), window.__capURL = null, window.__capNext = true, window.__tick(1 / 30), true)`)
    let got = null
    for (let k = 0; k < 20 && !got; k++) { await ev('window.__frames(1)'); got = await ev('window.__capURL ? [window.__capURL, window.__capBand] : null') }
    if (!got) throw new Error('no frame captured at ' + f)
    bands.push(got[1])
    writeFileSync(`${OUT}/f_${String(f).padStart(4, '0')}.jpg`, Buffer.from(got[0].split(',')[1], 'base64'))
  }
  log({ stage: process.env.STAGE, residents: process.env.RESIDENTS ?? 'as look', colony: COL, minute: MINUTE, frames: N, world: [t0w, await ev('window.__now()')].map((v) => +v.toFixed(1)), group: g.length, band: [Math.min(...bands), Math.max(...bands)].map((v) => +v.toFixed(1)) })
}
if (MODE === 'c93') {
  // docs/93: colonies' collective bodies. SHOTS (JSON): [{ name, minute, colony, views: ['visitor', 'elevated', 'close'],
  // theta?, dist?, variants: ['native', 'live', { stage: { colony: { vf, vs, w, n } } }] }], in time order; the world
  // stepped between them in lockstep. Cameras from the colony's own centre and reach (an empty colony has no residents
  // to frame). Each variant: 'native' (the architecture as drawn, the collective body off), 'live' (its recorded
  // history), or a staged state (named by `label`).
  const SH = JSON.parse(readFileSync(process.env.SHOTS, 'utf8'))
  const out = {}
  for (const e of SH) {
    await stepTo(e.minute * 60)
    const c = await ev(`(() => { const l = window.__lives.find((x) => x.colony.index === ${'${COL}'}); const ys = l.residents.map((r) => r.desc.p[1]); return { x: l.colony.x, z: l.colony.z, r: l.colony.radius, y: ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : 0.2, living: l.residents.filter((r) => r.stage !== 'ended').map((r) => [r.id, r.stage, +(r.body / r.need).toFixed(2)]) } })()`.replaceAll('${COL}', String(e.colony)))
    // (One camera per colony through time: its ground height fixed at its first shot, so moments compare.)
    globalThis.__c93y ??= {}
    c.y = e.gy ?? (globalThis.__c93y[e.colony] ??= c.y)
    const th = e.theta ?? 5.236, D = e.dist ?? c.r + 3.2, D2 = e.dist2 ?? c.r + 1.0
    const cams = {
      visitor: { p: [c.x + Math.cos(th) * D, c.y + 1.25, c.z + Math.sin(th) * D], at: [c.x - Math.cos(th) * 0.6, c.y + 0.45, c.z - Math.sin(th) * 0.6] },
      close: { p: [c.x + Math.cos(th + 0.3) * D2, c.y + 0.95, c.z + Math.sin(th + 0.3) * D2], at: [c.x, c.y + 0.4, c.z] },
      elevated: { p: [c.x + Math.cos(th) * (D + 7), c.y + 7.5, c.z + Math.sin(th) * (D + 7)], at: [c.x - Math.cos(th) * 2, c.y, c.z - Math.sin(th) * 2] },
    }
    out[e.name] = { minute: e.minute, colony: e.colony, living: c.living, states: await ev('window.__collective ? window.__collective.states() : null'), shots: [] }
    for (const vn of e.views ?? ['visitor']) {
      await setCam(cams[vn])
      for (const v of e.variants ?? ['native', 'live']) {
        const label = typeof v === 'string' ? v : v.label
        if (v === 'native') await ev('(window.__collective.stage(null), window.__collective.show(false), true)')
        else if (v === 'live') await ev('(window.__collective.stage(null), window.__collective.show(true), true)')
        else await ev(`(window.__collective.stage(${JSON.stringify(v.stage)}, ${JSON.stringify({ near: v.near ?? 0, renew: v.renew ?? 0 })}), window.__collective.show(true), true)`)
        await ev('window.__frames(4)')
        await grab(`c93_${e.name}_${vn}_${label}`, 0.95)
        out[e.name].shots.push(`${vn}_${label}`)
      }
    }
    await ev('(window.__collective.stage(null), window.__collective.show(true), true)')
    log({ shot: e.name, minute: e.minute, colony: e.colony, living: c.living.length, state: out[e.name].states?.[e.colony] })
  }
  writeFileSync(`${OUT}/c93_shots.json`, JSON.stringify(out))
}
if (MODE === 'evalq') {
  // A diagnostic: each expression in EXPR (a JSON list), evaluated in the page after load, logged.
  for (const x of JSON.parse(process.env.EXPR)) log({ x: x.slice(0, 60), v: await ev(x) })
}
if (MODE === 'c93breath') {
  // docs/93: does the breath show? A fixed camera on colony COL (close), each variant's N frames DT s of drawing time
  // apart (the world paused), so only drawn motion differs: native (sway only), staged states.
  const COL = +process.env.COL, N = +(process.env.N ?? 12), DT = +(process.env.DT ?? 3)
  const c = await ev(`(() => { const l = window.__lives.find((x) => x.colony.index === ${COL}); const ys = l.residents.map((r) => r.desc.p[1]); return { x: l.colony.x, z: l.colony.z, r: l.colony.radius, y: ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : 0.2 } })()`)
  const th = 5.236 + 0.3, D2 = c.r + 1.0
  await setCam({ p: [c.x + Math.cos(th) * D2, c.y + 0.95, c.z + Math.sin(th) * D2], at: [c.x, c.y + 0.4, c.z] })
  const VARS = JSON.parse(process.env.VARS ?? '[["native", null, 0], ["active", {"M": 1, "A": 1, "W": 0}, 1], ["resting", {"M": 1, "A": 0.35, "W": 0}, 1], ["abandoned", {"M": 0, "A": 0, "W": 1}, 0]]').map(([n, st, near]) => [n, st ? { [COL]: st } : null, near])
  for (const [label, st, near] of VARS) {
    if (st) await ev(`(window.__collective.stage(${JSON.stringify(st)}, { near: ${near}, renew: 0 }), window.__collective.show(true), true)`)
    else await ev('(window.__collective.stage(null), window.__collective.show(false), true)')
    for (let k = 0; k < N; k++) { await ev(`(window.__tick(${DT}), true)`); await ev('window.__frames(2)'); await grab(`b_${label}_${String(k).padStart(2, '0')}`, 0.95) }
  }
  log({ breath: COL, N, DT })
}
if (MODE === 'c94perf') {
  // docs/94: what the collective body costs. A visitor's walk (PATH: [[x, z, yaw], ...] waypoints, eye 1.25 m over the
  // ground), FRAMES renders along it, each synchronised (a 1-pixel read) so its time includes the GPU's; then the
  // render loop's own frame times for as long, the world running. Run once with and once without `collective`.
  const PATH = JSON.parse(process.env.PATH_JSON), N = +(process.env.FRAMES ?? 240)
  await ev('window.__frames(30)')
  const r = await ev(`(() => { const H = window.__habitat, gl = H.gl, ctx = gl.getContext(), px = new Uint8Array(4), P = ${JSON.stringify(PATH)}, N = ${N}
    const at = (k) => { const f = k / (N - 1) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), u = f - i, a = P[i], b = P[i + 1]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u] }
    const place = (c) => { const w = H.world; const g = w && w.toUV && w.groundY ? Math.max(w.groundY(...w.toUV(c[0], c[1])), w.waterY ?? -1) : 0.25; window.__presence.body.place([c[0], (isFinite(g) ? g : 0.25) + 1.25, c[1]], c[2], -0.08); H.camera.position.set(...window.__presence.body.p); H.camera.quaternion.setFromEuler(new H.camera.rotation.constructor(window.__presence.body.pitch, window.__presence.body.yaw, 0, 'YXZ')); H.camera.updateMatrixWorld() }
    for (let k = 0; k < 20; k++) { place(at(k % N)); gl.render(H.scene, H.camera); ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, px) }
    const t = []
    for (let k = 0; k < N; k++) { place(at(k)); const t0 = performance.now(); gl.render(H.scene, H.camera); ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, px); t.push(performance.now() - t0) }
    let tri = 0, cbVerts = 0; H.scene.traverse((o) => { if (o.isMesh && o.visible && o.geometry?.attributes?.position) { const n = o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; tri += n / 3; if (o.material?.defines?.COLLECTIVE !== undefined) cbVerts += o.geometry.attributes.position.count } })
    const s = [...t].sort((a, b) => a - b), q = (x) => s[Math.min(s.length - 1, Math.floor(x * s.length))]
    return { synced: { mean: t.reduce((a, b) => a + b, 0) / t.length, p50: q(0.5), p90: q(0.9), p99: q(0.99) }, triangles: Math.round(tri), collectiveVertices: cbVerts, calls: H.gl.info.render.calls }
  })()`)
  // The render loop's own frames, the world running in real time (its clock restored for this).
  const loop = await ev(`new Promise((res) => { const H = window.__habitat, c = H.clock, out = []; let last = performance.now(), n = 0; c.getDelta = () => { const d = 1 / 60; c.elapsedTime += d; return d }; const f = () => { const now = performance.now(); out.push(now - last); last = now; if (++n < ${N}) requestAnimationFrame(f); else { const s = out.slice(5).sort((a, b) => a - b); res({ mean: s.reduce((a, b) => a + b, 0) / s.length, p50: s[Math.floor(s.length / 2)], p90: s[Math.floor(s.length * 0.9)] }) } }; requestAnimationFrame(f) })`)
  log({ perf: process.env.EXTRA ?? '', ...r, loop })
}
if (MODE === 'c98') {
  // docs/98: the staged material anatomy (window.__anatomy, `?anatomy=1`), every state at the same cameras. SHOTS (JSON
  // file): [{ name, minute, state: { acc, give, nurse }, views: ['close', 'mid', 'visitor'] }], in time order.
  const SH = JSON.parse(readFileSync(process.env.SHOTS, 'utf8'))
  for (const s of SH) {
    await stepTo(s.minute * 60)
    // (99B: a shot's `iso`, the generated tissue alone on a neutral ground, or the Habitat again.)
    if (s.iso != null) await ev(`window.__anatomy.isolate(${!!s.iso})`)
    // (The landmarks may still be building: wait for the structure, a few seconds at most.)
    let info = await ev(`window.__anatomy.stage(${JSON.stringify(s.state)})`)
    for (let k = 0; k < 40 && info?.error; k++) { await ev('window.__frames(15)'); info = await ev(`window.__anatomy.stage(${JSON.stringify(s.state)})`) }
    const cams = await ev('window.__anatomy.cams()')
    log({ shot: s.name, minute: s.minute, info })
    for (const vn of s.views) {
      await setCam(cams[vn])
      await ev('window.__frames(6)')
      await grab(`c98_${s.name}_${vn}`)
    }
  }
  log({ cams: await ev('window.__anatomy.cams()') })
}
if (MODE === 'c98motion') {
  // docs/98: a staged transition at a readable pace. One camera (VIEW), the simulation held at MINUTE, the drawing clock
  // in real time (1/30 s a frame); KEYS (JSON): [{ f, state }], the state interpolated linearly between keys.
  // (98B) A key's `world` (s): the simulation stepped to it, linearly between keys that give one; TICK: the drawing clock's
  // step a frame (1/60: the ambient motion at half speed).
  const KEYS = JSON.parse(process.env.KEYS), N = KEYS[KEYS.length - 1].f + 1, VIEW = process.env.VIEW ?? 'mid', TICK = +(process.env.TICK ?? 1 / 30)
  const WK = KEYS.filter((k) => k.world != null)
  // (A key's `tick`: the drawing clock's step a frame there, linearly between keys that give one.)
  const TK = KEYS.filter((k) => k.tick != null)
  const tickAt = (f) => { if (!TK.length) return TICK; if (f <= TK[0].f) return TK[0].tick; for (let k = 0; k + 1 < TK.length; k++) if (f <= TK[k + 1].f) return TK[k].tick + ((f - TK[k].f) / Math.max(1, TK[k + 1].f - TK[k].f)) * (TK[k + 1].tick - TK[k].tick); return TK[TK.length - 1].tick }
  const worldAt = (f) => { if (!WK.length) return null; if (f <= WK[0].f) return WK[0].world; for (let k = 0; k + 1 < WK.length; k++) if (f <= WK[k + 1].f) return WK[k].world + ((f - WK[k].f) / Math.max(1, WK[k + 1].f - WK[k].f)) * (WK[k + 1].world - WK[k].world); return WK[WK.length - 1].world }
  const at = (f) => { let k = 0; while (k < KEYS.length - 2 && KEYS[k + 1].f <= f) k++; const a = KEYS[k], b = KEYS[k + 1]; const t = Math.min(1, Math.max(0, (f - a.f) / Math.max(1, b.f - a.f))); const u = t * t * (3 - 2 * t); const o = {}; for (const key of new Set([...Object.keys(a.state), ...Object.keys(b.state)])) o[key] = typeof a.state[key] === 'number' ? (a.state[key] ?? 0) + u * ((b.state[key] ?? 0) - (a.state[key] ?? 0)) : a.state[key]; return o }
  await stepTo(+process.env.MINUTE * 60)
  // (99B: ISO, the generated tissue alone; waiting for the landmarks first.)
  for (let k = 0; k < 40; k++) { const r = await ev(`window.__anatomy.stage(${JSON.stringify(at(0))})`); if (!r?.error) break; await ev('window.__frames(15)') }
  if (process.env.ISO) await ev('window.__anatomy.isolate(true)')
  await ev(`(window.__anatomy.stage(${JSON.stringify(at(0))}), true)`)
  const cam = (await ev('window.__anatomy.cams()'))[VIEW]
  await setCam(cam)
  for (let k = 0; k < 30; k++) { await ev('(window.__tick(1 / 30), true)'); await ev('window.__frames(1)') }
  await ev(`(() => { const gl = window.__habitat.gl; const H = window.__habitat, R = gl.render.bind(gl), cl = H.clock, gd = cl.getDelta.bind(cl)
    window.__lastDelta = 0; cl.getDelta = () => { const d = gd(); window.__lastDelta = d; return d }
    window.__capNext = false; window.__capURL = null
    gl.render = (scene, cm) => { const take = window.__capNext && gl.getRenderTarget() === null && scene === H.scene && window.__lastDelta > 0
      if (take) { const C = window.__cam; window.__presence.body.place(C.p, C.yaw, C.pitch); H.camera.position.set(...window.__presence.body.p); H.camera.quaternion.setFromEuler(new H.camera.rotation.constructor(window.__presence.body.pitch, window.__presence.body.yaw, 0, 'YXZ')); H.camera.updateMatrixWorld() }
      R(scene, cm); if (take) { window.__capURL = gl.domElement.toDataURL('image/jpeg', 0.93); window.__capNext = false } }
    return true })()`)
  for (let f = 0; f < N; f++) {
    const tw = worldAt(f)
    if (tw != null) { const now = await ev('window.__now()'); if (tw - now > 0.01) await ev(`(window.__step(${(tw - now).toFixed(3)}), true)`) }
    await ev(`(window.__anatomy.stage(${JSON.stringify(at(f))}), true)`)
    await ev(`(window.__cam = Object.assign(window.__aim(${JSON.stringify(cam.p)}, ${JSON.stringify(cam.at)}), { fov: 0 }), window.__capURL = null, window.__capNext = true, window.__tick(${tickAt(f).toFixed(5)}), true)`)
    let got = null
    for (let k = 0; k < 20 && !got; k++) { await ev('window.__frames(1)'); got = await ev('window.__capURL') }
    if (!got) throw new Error('no frame captured at ' + f)
    writeFileSync(`${OUT}/f_${String(f).padStart(4, '0')}.jpg`, Buffer.from(got.split(',')[1], 'base64'))
    if (f % 120 === 0) log({ motion: f, state: at(f), world: await ev('window.__now()') })
  }
  log({ motion: 'done', frames: N, view: VIEW, minute: +process.env.MINUTE })
}
if (MODE === 'c94lapse') {
  // docs/94: an accelerated history preview. At MINUTE, colony COL's visitor view (fixed camera, as c93's), FRAMES
  // frames at 30 fps, the simulation stepped SPF s a frame (SPF × 30 times real time) while the drawing clock runs in real
  // time (1/30 s a frame), so breath and sway keep their own speed; each frame the render loop's own.
  const COL = +process.env.COL, MINUTE = +process.env.MINUTE, N = +(process.env.FRAMES ?? 1800), SPF = +(process.env.SPF ?? 4)
  await stepTo(MINUTE * 60)
  const c = await ev(`(() => { const l = window.__lives.find((x) => x.colony.index === ${COL}); return { x: l.colony.x, z: l.colony.z, r: l.colony.radius } })()`)
  const gy = process.env.GY === 'auto' ? await ev(`(() => { const y = window.__lives.find((x) => x.colony.index === ${COL}).residents.map((r) => r.desc.p[1]); return y.reduce((a, b) => a + b, 0) / Math.max(1, y.length) })()`) : +(process.env.GY ?? 0.23), th = +(process.env.TH ?? 5.236), D = +(process.env.DIST ?? c.r + 3.2)
  const cam = { p: [c.x + Math.cos(th) * D, gy + 1.25, c.z + Math.sin(th) * D], at: [c.x - Math.cos(th) * 0.6, gy + 0.45, c.z - Math.sin(th) * 0.6] }
  await setCam(cam)
  for (let k = 0; k < 30; k++) { await ev('(window.__tick(1 / 30), true)'); await ev('window.__frames(1)') }
  await ev(`(() => { const gl = window.__habitat.gl; const H = window.__habitat, R = gl.render.bind(gl), cl = H.clock, gd = cl.getDelta.bind(cl)
    window.__lastDelta = 0; cl.getDelta = () => { const d = gd(); window.__lastDelta = d; return d }
    window.__capNext = false; window.__capURL = null
    gl.render = (scene, cm) => { const take = window.__capNext && gl.getRenderTarget() === null && scene === H.scene && window.__lastDelta > 0
      if (take) { const C = window.__cam; window.__presence.body.place(C.p, C.yaw, C.pitch); H.camera.position.set(...window.__presence.body.p); H.camera.quaternion.setFromEuler(new H.camera.rotation.constructor(window.__presence.body.pitch, window.__presence.body.yaw, 0, 'YXZ')); H.camera.updateMatrixWorld() }
      R(scene, cm); if (take) { window.__capURL = gl.domElement.toDataURL('image/jpeg', 0.93); window.__capNext = false } }
    return true })()`)
  const t0w = await ev('window.__now()')
  for (let f = 0; f < N; f++) {
    await ev(`(window.__step(${SPF}), true)`)
    await ev(`(window.__cam = Object.assign(window.__aim(${JSON.stringify(cam.p)}, ${JSON.stringify(cam.at)}), { fov: 0 }), window.__capURL = null, window.__capNext = true, window.__tick(1 / 30), true)`)
    let got = null
    for (let k = 0; k < 20 && !got; k++) { await ev('window.__frames(1)'); got = await ev('window.__capURL') }
    if (!got) throw new Error('no frame captured at ' + f)
    writeFileSync(`${OUT}/f_${String(f).padStart(4, '0')}.jpg`, Buffer.from(got.split(',')[1], 'base64'))
    if (f % 150 === 0) log({ lapse: f, world: await ev('window.__now()'), state: await ev(`window.__collective ? window.__collective.states()[${COL}] : null`) })
  }
  log({ lapse: 'done', colony: COL, frames: N, spf: SPF, speed: SPF * 30, world: [t0w, await ev('window.__now()')].map((v) => +v.toFixed(1)) })
}
if (MODE === 'c88renewed') {
  // (docs/88) The renewed place framed on its young growth: colony 2 at world 6:20:30, its young resident awake, two
  // distances, as it is and staged.
  await stepTo(22830)
  const r = await ev(`(() => { const l = window.__lives.find((x) => x.colony.index === 2); const q = l && l.residents.filter((q) => q.stage !== 'ended' && (q.desc.colony ?? 2) === 2).sort((a, b) => b.desc.height - a.desc.height)[0]; return q ? { stage: q.stage, p: q.desc.p.map((v) => +v.toFixed(2)), h: +q.desc.height.toFixed(2) } : null })()`)
  log({ r })
  if (r) {
    const cx = -9.5, cz = 0.5, dx = r.p[0] - cx, dz = r.p[2] - cz, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L
    const cams = {
      close: { p: [r.p[0] + ux * 1.6 + uz * 0.5, r.p[1] + 0.85, r.p[2] + uz * 1.6 - ux * 0.5], at: [r.p[0] - ux * 0.6, r.p[1] + 0.28, r.p[2] - uz * 0.6] },
      mid: { p: [r.p[0] + ux * 2.2 + uz * 0.7, r.p[1] + 1.05, r.p[2] + uz * 2.2 - ux * 0.7], at: [r.p[0] - ux * 0.9, r.p[1] + 0.3, r.p[2] - uz * 0.9] },
    }
    for (const [vn, cam] of Object.entries(cams)) {
      await setCam(cam)
      for (const ln of ['now', 'S88']) { await ev(`(window.__history.apply('${ln}'), ${ln === 'S88' ? 'window.__history.weights.value[2].set(0.35, 0.904, 0),' : ''} true)`); await ev('window.__frames(4)'); await grab(`c88_renewed_${vn}_${ln}`) }
    }
  }
  await ev(`(window.__history.clear(), true)`)
}
if (MODE === 'c88') {
  // docs/88: the audit (what draws each view, and what reads history) and the staged endpoints at world 6 h.
  await ev(`(() => {
    const kind = (m) => { const u = m.uniforms || {}, f = m.fragmentShader || ''
      if (m.defines && m.defines.WEATHERING !== undefined) return 'resident'
      if (f.includes("A colony's own membranes")) return 'arch-film'
      if (f.includes("A colony's structure where")) return 'arch-solid'
      if (f.includes('ground tissue where its life')) return 'arch-tissue'
      if (f.includes("Its light, where the colony")) return 'arch-halo'
      if (u.uHarmony) return 'formation'
      if (u.uDeep && u.uPale) return 'crystal'
      if (u.uLilac) return 'skin'
      if (u.uPass) return 'residue'
      if (u.uRecordGain) return 'terrain'
      return 'other' }
    window.__kind = kind; return true })()`)
  const audit = await ev(`(() => { const out = {}; const H = window.__habitat
    H.scene.traverse((o) => { if (!o.isMesh && !o.isPoints && !o.isLine) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m) return
      const k = window.__kind(m); const e = out[k] || (out[k] = { meshes: 0, visible: 0, history: !!(m.uniforms && m.uniforms.uHistStage), names: {} })
      e.meshes++; if (o.visible) e.visible++; const nm = (o.name || o.parent && o.parent.name || '?').slice(0, 24); e.names[nm] = (e.names[nm] || 0) + 1 })
    for (const k in out) out[k].names = Object.entries(out[k].names).sort((a, b) => b[1] - a[1]).slice(0, 4)
    return out })()`)
  log({ audit })
  const lives = await ev(`(() => { const l = window.__lives.find((x) => x.colony.index === 5); return l ? l.residents.filter((r) => r.stage !== 'ended').map((r) => ({ id: r.id, stage: r.stage, p: r.desc.p.map((v) => +v.toFixed(2)), h: +(r.desc.height || 0).toFixed(2) })).sort((a, b) => b.h - a.h) : [] })()`)
  log({ colony5: lives })
  const gy = await ev(`(() => { const o = {}; for (const l of window.__lives) { const ys = l.residents.map((r) => r.desc.p[1]); o[l.colony.index] = ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : 0.2 } return o })()`)
  const C = { 12: [-4.13, -7.88], 5: [5.2, 2.65], 7: [11.79, 6.51], 4: [1.13, 5.63] }
  const visitor = (i, deg, R) => { const [x, z] = C[i], y = gy[i] ?? 0.2, dx = Math.cos(deg * Math.PI / 180), dz = Math.sin(deg * Math.PI / 180)
    return { p: [x + dx * R, y + 1.25, z + dz * R], at: [x - dx * 1.5, y + 0.35, z - dz * 1.5] } }
  const r5 = lives[0]
  // (The renewed view aimed at its tallest living resident, from the south-west, at 2.6 m and a little low.)
  const young = r5 ? { p: [r5.p[0] - 1.9, r5.p[1] + 1.0, r5.p[2] - 1.8], at: [r5.p[0] + 0.5, r5.p[1] + 0.32, r5.p[2] + 0.45] } : visitor(5, 225, 4.0)
  C[3] = [-9.35, 10.98]
  log({ livingNow: await ev(`(() => { const o = {}; for (const l of window.__lives) o[l.colony.index] = l.residents.filter((r) => r.stage !== 'ended' && (r.desc.colony ?? l.colony.index) === l.colony.index).length; return o })()`) })
  const VIEWS = process.env.VIEWSET === 'final' ? {
    persistent: visitor(3, 30, 6.0), abandoned: visitor(7, 30, 5.5), elevated: { p: [6, 10, -11], at: [6.5, 0.3, 4] },
  } : {
    persistentA: visitor(3, 30, 6.0), persistentB: visitor(3, 0, 4.5),
    renewedB: young,
    abandonedA: visitor(7, 135, 4.5), abandonedB: visitor(7, 30, 5.5),
    elevated: { p: [6, 10, -11], at: [6.5, 0.3, 4] },
  }
  const KINDS = ['terrain', 'arch-film', 'arch-solid', 'arch-tissue', 'arch-halo', 'formation', 'crystal', 'resident', 'residue', 'skin', 'other']
  const coverage = {}
  for (const [vn, cam] of Object.entries(VIEWS)) {
    await setCam(cam)
    await ev(`(window.__history.apply('now'), true)`); await ev('window.__frames(4)'); await grab(`c88_${vn}_now`)
    if (process.env.COVER === '1' && (vn.endsWith('A') || vn === 'elevated')) {
      const base = await ev(`(() => { const H = window.__habitat; H.gl.render(H.scene, H.camera); const c = H.gl.domElement, g = document.createElement('canvas'); g.width = 320; g.height = 180; const x = g.getContext('2d'); x.drawImage(c, 0, 0, 320, 180); return Array.from(x.getImageData(0, 0, 320, 180).data) })()`)
      coverage[vn] = {}
      for (const k of KINDS) {
        const px = await ev(`(() => { const H = window.__habitat, hid = []; H.scene.traverse((o) => { const m = o.material && (Array.isArray(o.material) ? o.material[0] : o.material); if (m && o.visible && window.__kind(m) === '${k}') { o.visible = false; hid.push(o) } })
          H.gl.render(H.scene, H.camera); const c = H.gl.domElement, g = document.createElement('canvas'); g.width = 320; g.height = 180; const x = g.getContext('2d'); x.drawImage(c, 0, 0, 320, 180); const d = x.getImageData(0, 0, 320, 180).data
          hid.forEach((o) => (o.visible = true)); const b = ${JSON.stringify(base)}; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - b[i]) + Math.abs(d[i + 1] - b[i + 1]) + Math.abs(d[i + 2] - b[i + 2]) > 24) n++; return +(100 * n / (320 * 180)).toFixed(1) })()`)
        coverage[vn][k] = px
      }
    }
    await ev(`(window.__history.apply('S88'), true)`); await ev('window.__frames(4)'); await grab(`c88_${vn}_S88`)
  }
  if (process.env.VIEWSET === 'final') {
    // (The renewed place: colony 2, settled again at minute 376 after 220 minutes empty, once its young resident is
    // awake; the world stepped on from 6 h, half a minute at a time. Its signals as renewed: life now, its absence
    // remembered, no silence.)
    let awake = null, seen = []
    for (let t = 22590; t <= 23820 && !awake; t += 30) {
      await stepTo(t)
      const st = await ev(`(() => { const l = window.__lives.find((x) => x.colony.index === 2); const r = l && l.residents.filter((q) => q.stage !== 'ended' && (q.desc.colony ?? 2) === 2).sort((a, b) => b.desc.height - a.desc.height)[0]; return r ? { stage: r.stage, p: r.desc.p.map((v) => +v.toFixed(2)), h: +r.desc.height.toFixed(2) } : null })()`)
      if (st) seen.push(st.stage)
      if (st && st.stage !== 'dormant' && st.h > 0.3 && t > 22800) awake = { ...st, t }
    }
    log({ awake, stages: [...new Set(seen)] })
    if (awake) {
      const cx = -9.5, cz = 0.5, dx = awake.p[0] - cx, dz = awake.p[2] - cz, L = Math.hypot(dx, dz) || 1
      const ux = dx / L, uz = dz / L
      await setCam({ p: [awake.p[0] + ux * 2.6 + uz * 0.8, awake.p[1] + 1.05, awake.p[2] + uz * 2.6 - ux * 0.8], at: [awake.p[0] - ux * 1.2, awake.p[1] + 0.3, awake.p[2] - uz * 1.2] })
      for (const ln of ['now', 'S88']) { await ev(`(window.__history.apply('${ln}'), ${ln === 'S88' ? 'window.__history.weights.value[2].set(0.35, 0.904, 0),' : ''} true)`); await ev('window.__frames(4)'); await grab(`c88_renewed_${ln}`) }
    }
  }
  await ev(`(window.__history.clear(), true)`)
  log({ coverage })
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
