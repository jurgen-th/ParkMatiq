// T12 (edition 2): does the publicly deployed presentation build (/demo/) stay separate
// from the real app? Reproduces the GitHub Pages layout locally: the app build at
// /ParkMatiq/ and the demo build at /ParkMatiq/demo/ on ONE origin (127.0.0.1:4180),
// exactly as deploy.yml publishes them (`cp -r dist-demo dist/demo`).
// Prereqs (repo root): `npm run build` and `npm run build:demo`.
// Run: NODE_PATH=<global node_modules> node docs/audits/AUD-001/evidence/harnesses/demo_isolation.cjs <logdir>
// Exit: 0 all assertions pass, 1 assertion failure(s), 2 harness error. Synthetic data only;
// every non-local host is unresolvable.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path')
const OUT = path.resolve(process.argv[2]); const APP = path.resolve('dist'); const DEMO = path.resolve('dist-demo')
const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.geojson': 'application/geo+json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.woff': 'font/woff' }
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (!p.startsWith('/ParkMatiq/')) { res.writeHead(404); return res.end() }
  p = p.slice('/ParkMatiq'.length); let root = APP
  if (p.startsWith('/demo/')) { root = DEMO; p = p.slice('/demo'.length) }
  if (p.endsWith('/')) p += 'index.html'
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end() }
  res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); fs.createReadStream(f).pipe(res)
})
const rows = []; const emit = o => { rows.push(o); console.log(JSON.stringify(o).slice(0, 400)) }
const assert = (id, desc, expected, actual, pass, extra = {}) => emit({ id, kind: 'assert', desc, expected, actual, pass: !!pass, ...extra })
const observe = (id, desc, extra) => emit({ id, kind: 'observe', desc, ...extra })
const APPURL = 'http://127.0.0.1:4180/ParkMatiq/'; const DEMOURL = 'http://127.0.0.1:4180/ParkMatiq/demo/'
async function ctxNew(browser, sw = 'block') {
  return browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'nl-NL', timezoneId: 'Europe/Amsterdam', geolocation: { latitude: 51.92277, longitude: 4.49407, accuracy: 5 }, permissions: ['geolocation'], serviceWorkers: sw })
}
async function onboard(page) {
  await page.goto(APPURL); await page.waitForURL(/#\/login/)
  await page.getByRole('button', { name: 'Doorgaan zonder account' }).click()
  await page.getByPlaceholder('Je naam').fill('Test Bestuurder'); await page.getByPlaceholder('AB-123-C').fill('ZZ-999-Z')
  await page.getByRole('button', { name: 'Beginnen' }).click(); await page.getByRole('button', { name: 'Beginnen' }).click()
  for (let i = 0; i < 10 && !(await page.getByRole('button', { name: 'Naar ParkMatiq' }).isVisible()); i++) await page.getByRole('button', { name: 'Doorgaan' }).click()
  await page.getByRole('button', { name: 'Naar ParkMatiq' }).click(); await page.waitForURL(/#\/$/)
}
const store = page => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('pw_')).map(k => [k, localStorage.getItem(k)])))
;(async () => {
  await new Promise(r => server.listen(4180, '127.0.0.1', r))
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] })

  // T12-01..03: a new driver with a running session (no finished sessions yet) opens /demo/.
  {
    const ctx = await ctxNew(browser); const app = await ctx.newPage()
    await onboard(app); await app.locator('.start-hint').first().waitFor({ timeout: 15000 })
    await app.getByRole('button', { name: 'Start parkeren' }).click(); await app.waitForURL(/#\/session/)
    const before = await store(app)
    const demo = await ctx.newPage(); await demo.goto(DEMOURL)
    await demo.waitForFunction(() => !!localStorage.getItem('pw_sessions'), null, { timeout: 15000 }).catch(() => {})
    await demo.waitForTimeout(1500)
    const fab = await demo.locator('.demo-fab').count()
    await app.reload(); await app.waitForTimeout(1500)
    const after = await store(app)
    const prof = JSON.parse(after.pw_profile || 'null'); const sess = JSON.parse(after.pw_sessions || '[]'); const set = JSON.parse(after.pw_settings || '{}')
    observe('T12-00', 'Same origin: the demo page and the app page read and write one localStorage', { origin: '127.0.0.1:4180 (GitHub Pages: jurgen-th.github.io)', demoDeveloperButtonVisible: fab > 0 })
    assert('T12-01', "Opening /demo/ leaves the driver's running session intact", 'pw_active unchanged', after.pw_active ? (after.pw_active === before.pw_active ? 'unchanged' : 'changed') : 'deleted', after.pw_active === before.pw_active)
    assert('T12-02', "Opening /demo/ leaves the driver's profile and settings intact", 'profile Test Bestuurder / ZZ999Z', `${prof?.name} / ${prof?.plate} / maxDailyCost=${set.maxDailyCost}`, prof?.name === 'Test Bestuurder' && prof?.plate === 'ZZ999Z' && !set.maxDailyCost)
    assert('T12-03', 'Opening /demo/ adds no invented sessions to the real app', 0, sess.length, sess.length === 0, { url: app.url().replace(APPURL, '/ParkMatiq/') })
    await ctx.close()
  }

  // T12-04: a driver WITH history opens /demo/ and uses the developer panel's "Alles wissen".
  {
    const ctx = await ctxNew(browser); const app = await ctx.newPage()
    await onboard(app); await app.locator('.start-hint').first().waitFor({ timeout: 15000 })
    await app.getByRole('button', { name: 'Start parkeren' }).click(); await app.waitForURL(/#\/session/)
    await app.getByRole('button', { name: 'Stop parkeren' }).click(); await app.waitForURL(/#\/summary/)
    const realSessions = JSON.parse((await store(app)).pw_sessions).length
    const demo = await ctx.newPage(); await demo.goto(DEMOURL); await demo.waitForTimeout(2500)
    const fab = demo.locator('.demo-fab'); const fabVisible = await fab.count() > 0
    const shown = await demo.evaluate(() => JSON.parse(localStorage.getItem('pw_sessions') || '[]').length)
    observe('T12-04a', "Demo with an existing driver: the demo does not re-seed and runs on the driver's real history", { realSessionsBefore: realSessions, sessionsSeenByDemo: shown, developerButton: fabVisible })
    if (fabVisible) {
      await fab.click(); demo.once('dialog', d => d.accept())
      await demo.getByRole('button', { name: 'Alles wissen' }).click(); await demo.waitForTimeout(1500)
    }
    await app.goto(APPURL + '#/history'); await app.waitForTimeout(1200)
    const left = await store(app)
    assert('T12-04', "The demo's developer panel cannot delete the real app's data ('Alles wissen')", 'real profile and history kept', `profile=${!!left.pw_profile} sessions=${JSON.parse(left.pw_sessions || '[]').length}`, !!left.pw_profile && JSON.parse(left.pw_sessions || '[]').length === realSessions)
    await ctx.close()
  }

  // T12-05: with service workers on, can a phone that has the app installed still open /demo/ — and does the demo's worker disturb the app?
  {
    const ctx = await ctxNew(browser, 'allow'); const app = await ctx.newPage()
    await onboard(app); await app.evaluate(async () => { await navigator.serviceWorker.ready }); await app.reload(); await app.waitForTimeout(1500)
    const appBundle = fs.readFileSync(path.join(APP, 'index.html'), 'utf8').match(/assets\/(index-[\w-]+\.js)/)[1]
    const demoBundle = fs.readFileSync(path.join(DEMO, 'index.html'), 'utf8').match(/assets\/(index-[\w-]+\.js)/)[1]
    const demo = await ctx.newPage(); const errs = []
    demo.on('response', r => { if (r.status() >= 400) errs.push(`${r.status()} ${r.url().replace('http://127.0.0.1:4180', '')}`) })
    const nav = await demo.goto(DEMOURL); await demo.waitForTimeout(8000)
    const title = await demo.title(); const demoFab = await demo.locator('.demo-fab').count(); const bodyText = (await demo.locator('body').innerText()).trim().length
    const scripts = await demo.evaluate(() => [...document.scripts].map(s => s.src.replace(location.origin, '')))
    observe('T12-05', 'First visit to /demo/ on a device where the app (and its service worker) is installed', { title, demoDeveloperButton: demoFab, visibleTextChars: bodyText, navigationServedByServiceWorker: nav?.fromServiceWorker() ?? null,
      pageScripts: scripts, appBundle, demoBundle, servedTheAppsPage: scripts.some(s => s.endsWith(appBundle)), http4xx: errs.slice(0, 6) })
    await demo.reload(); await demo.waitForTimeout(5000)
    observe('T12-05r', 'Same device, /demo/ reloaded once', { demoDeveloperButton: await demo.locator('.demo-fab').count(), controllingWorker: (await demo.evaluate(() => navigator.serviceWorker.controller?.scriptURL || null))?.replace('http://127.0.0.1:4180', '') })
    const regs = await app.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).map(r => r.scope.replace(location.origin, '')))
    observe('T12-06', 'Service-worker registrations on the origin after visiting both', { scopes: regs })
    await ctx.close()
  }
  await browser.close(); server.close()
  const asserts = rows.filter(r => r.kind === 'assert'); const failed = asserts.filter(r => !r.pass)
  const summary = { summary: true, assertions: asserts.length, failed: failed.length, failedIds: failed.map(r => r.id) }
  console.log(JSON.stringify(summary)); fs.writeFileSync(path.join(OUT, 'E012-demo-isolation.jsonl'), [...rows, summary].map(o => JSON.stringify(o)).join('\n') + '\n')
  process.exit(failed.length ? 1 : 0)
})().catch(e => { console.log(JSON.stringify({ harnessError: String(e.stack) })); try { server.close() } catch {} ; process.exit(2) })
