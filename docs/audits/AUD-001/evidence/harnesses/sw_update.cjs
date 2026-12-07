// T11-01 (CP1): service-worker version transition during an active session, local only.
// Serves the baseline build (version A) and a scratch copy whose sw.js differs only by an
// appended comment (version B, a byte change that makes the browser install a new SW).
// Application code and dist/ are not modified; the copy lives in a temp dir.
// Run from repo root after `npm run build`:
//   NODE_PATH=<global node_modules> node docs/audits/AUD-001/evidence/harnesses/sw_update.cjs <logdir>
// Exit: 0 pass, 1 assertion failure, 2 harness error/precondition failure.
// Limitation: hashed asset names are identical in A and B, so this does NOT test an update
// that renames lazily loaded chunks (hypothesis U2 remains unverified).
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const os = require('os')
const OUT = path.resolve(process.argv[2]); const log = []
const emit = o => { log.push(o); console.log(JSON.stringify(o).slice(0, 400)) }
const DIST = path.resolve('dist'); const B = fs.mkdtempSync(path.join(os.tmpdir(), 'aud001-distB-'))
fs.cpSync(DIST, B, { recursive: true }); fs.appendFileSync(path.join(B, 'sw.js'), '\n// AUD-001 audit version B (byte change only)\n')
let root = DIST
const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.geojson': 'application/geo+json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.woff': 'font/woff' }
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html'
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end() }
  res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); fs.createReadStream(f).pipe(res)
})
;(async () => {
  await new Promise(r => server.listen(4174, '127.0.0.1', r)); const BASE = 'http://127.0.0.1:4174/'
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] })
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'nl-NL', timezoneId: 'Europe/Amsterdam', geolocation: { latitude: 51.92277, longitude: 4.49407, accuracy: 5 }, permissions: ['geolocation'], serviceWorkers: 'allow', acceptDownloads: true })
  const page = await ctx.newPage()
  await page.goto(BASE); await page.waitForURL(/#\/login/)
  await page.getByRole('button', { name: 'Doorgaan zonder account' }).click()
  await page.getByPlaceholder('Je naam').fill('Test Bestuurder'); await page.getByPlaceholder('AB-123-C').fill('ZZ-999-Z')
  await page.getByRole('button', { name: 'Beginnen' }).click(); await page.getByRole('button', { name: 'Beginnen' }).click()
  for (let i = 0; i < 10 && !(await page.getByRole('button', { name: 'Naar ParkMatiq' }).isVisible()); i++) await page.getByRole('button', { name: 'Doorgaan' }).click()
  await page.getByRole('button', { name: 'Naar ParkMatiq' }).click()
  await page.evaluate(async () => { await navigator.serviceWorker.ready }); await page.reload()
  const controlledA = await page.evaluate(() => !!navigator.serviceWorker.controller)
  await page.locator('.start-hint').first().waitFor({ timeout: 15000 })
  await page.getByRole('button', { name: 'Start parkeren' }).click(); await page.waitForURL(/#\/session/)
  const s0 = await page.evaluate(() => localStorage.getItem('pw_active'))
  if (!controlledA || !s0) { emit({ id: 'T11-01', kind: 'precondition-failed', controlledA, active: !!s0 }); process.exit(2) }
  // Switch the server to version B and ask the registration to check for an update.
  root = B
  await page.evaluate(() => { window.__aud_cc = 0; navigator.serviceWorker.addEventListener('controllerchange', () => { window.__aud_cc++ }) })
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update())
  const changed = await page.waitForFunction(() => window.__aud_cc > 0, null, { timeout: 20000 }).then(() => true, () => false)
  emit({ id: 'T11-01a', kind: 'assert', desc: 'Precondition/transition: new SW version took control of the open page (controllerchange)', expected: true, actual: changed, pass: changed })
  const s1 = await page.evaluate(() => localStorage.getItem('pw_active'))
  const onSession = /#\/session/.test(page.url())
  emit({ id: 'T11-01b', kind: 'assert', desc: 'Active session and screen unchanged across the SW version change (no reload)', expected: 'same session, still on #/session', actual: { sameSession: s1 === s0, onSession }, pass: s1 === s0 && onSession })
  await page.getByRole('button', { name: 'Stop parkeren' }).click(); await page.waitForURL(/#\/summary/)
  const dl = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.getByRole('button', { name: /Download bewijs/ }).click()]).then(([d]) => d.suggestedFilename(), () => null)
  emit({ id: 'T11-01c', kind: 'assert', desc: 'Receipt (lazily loaded PDF code) still downloads after the SW update', expected: 'download', actual: dl ? 'download' : 'none', pass: !!dl })
  await page.reload(); const ok = await page.locator('.screen').first().waitFor({ timeout: 10000 }).then(() => true, () => false)
  const swText = await page.evaluate(async () => (await (await fetch('./sw.js', { cache: 'no-store' })).text()).includes('audit version B'))
  emit({ id: 'T11-01d', kind: 'assert', desc: 'App reloads under version B', expected: true, actual: { rendered: ok, servingB: swText }, pass: ok && swText })
  await browser.close(); server.close(); fs.rmSync(B, { recursive: true, force: true })
  const failed = log.filter(r => r.kind === 'assert' && !r.pass)
  const summary = { summary: true, assertions: log.filter(r => r.kind === 'assert').length, failed: failed.length, failedIds: failed.map(r => r.id) }
  console.log(JSON.stringify(summary)); fs.writeFileSync(path.join(OUT, 'E013-sw-update.jsonl'), [...log, summary].map(o => JSON.stringify(o)).join('\n') + '\n')
  process.exit(failed.length ? 1 : 0)
})().catch(e => { console.log(JSON.stringify({ harnessError: String(e.stack) })); try { server.close() } catch {} ; process.exit(2) })
