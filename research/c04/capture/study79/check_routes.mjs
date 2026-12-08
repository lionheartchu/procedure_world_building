// ahab9, ahab11 and ahab12 (without ?weatherLook) carry no trace of the C04 study: no material has its uniform, no
// handle is exposed, the console has no errors. One page at a time.
import { spawn } from 'node:child_process'
const PORT = 9401, OUT = process.env.OUT
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/profile-${Date.now()}`, '--window-size=1280,720', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let list = null
for (let i = 0; i < 80 && !list; i++) { try { list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json() } catch { await sleep(250) } }
const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0; const pend = new Map(); const errors = []
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description?.slice(0, 160) ?? 'exception')
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(String(m.params.args?.[0]?.value ?? '').slice(0, 160)) })
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true })).result?.result?.value
await send('Page.enable'); await send('Runtime.enable')
for (const route of ['ahab9', 'ahab11', 'ahab12']) {
  errors.length = 0
  const t0 = Date.now()
  await send('Page.navigate', { url: `http://127.0.0.1:4197/habitat/${route}` })
  for (let i = 0; i < 240; i++) { if (await ev('!!(window.__presence && window.__presence.phase === "inside" && window.__habitat && window.__habitat.lifecycles && window.__habitat.lifecycles.length)').catch(() => false)) break; await sleep(500) }
  await sleep(3000)
  const r = await ev(`(() => { let mats = 0, weather = 0; window.__habitat.scene.traverse((o) => { const u = o.material && o.material.uniforms; if (u) { mats++; if (u.uWeather) weather++ } }); const l = window.__habitat.lifecycles[0]; return { mats, weather, handle: typeof window.__weatherLook, slow: l.weather ? (l.weather.slow ?? null) : 'no weather' } })()`)
  console.log(JSON.stringify({ route, loadS: (Date.now() - t0) / 1000, ...r, errors: errors.slice(0, 3) }))
}
ws.close(); chrome.kill('SIGTERM')
