// Audit-only: captures sanitized screenshots of the presentation build for the partner deck.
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
// Run from repo root after both builds: NODE_PATH=<global node_modules> node docs/audits/AUD-001/reports/source/capture_demo_screens.cjs <screens dir>
// Synthetic data only (audit test driver + the demo's own invented seed). Map tiles are not loaded.
;(async () => {
  await new Promise(r => server.listen(4180, '127.0.0.1', r))
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] })
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'nl-NL', timezoneId: 'Europe/Amsterdam', geolocation: { latitude: 51.92277, longitude: 4.49407, accuracy: 5 }, permissions: ['geolocation'], serviceWorkers: 'block' })
  const app = await ctx.newPage(); await onboard(app); await app.locator('.start-hint').first().waitFor({ timeout: 15000 })
  await app.getByRole('button', { name: 'Start parkeren' }).click(); await app.waitForURL(/#\/session/); await app.waitForTimeout(1500)
  await app.screenshot({ path: path.join(OUT, 'demo-before-real-session.png') })
  const demo = await ctx.newPage(); await demo.goto(DEMOURL); await demo.waitForTimeout(3000)
  await demo.locator('.demo-fab').click(); await demo.waitForTimeout(800)
  await demo.screenshot({ path: path.join(OUT, 'demo-dev-panel.png') })
  await app.goto(APPURL + '#/history'); await app.waitForTimeout(1500); await app.getByRole('tab', { name: 'Sessies' }).or(app.getByText('Sessies', { exact: true })).first().click(); await app.waitForTimeout(1200)
  await app.screenshot({ path: path.join(OUT, 'demo-after-real-history.png') })
  await browser.close(); server.close(); console.log('captured')
})().catch(e => { console.log(String(e.stack)); try { server.close() } catch {} ; process.exit(2) })
