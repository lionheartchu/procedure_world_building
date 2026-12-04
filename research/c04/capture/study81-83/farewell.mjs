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
