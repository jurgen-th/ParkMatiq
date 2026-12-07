// T09-03 (CP1): repeated local measurements of reload → first price hint, under identical
// throttling (CPU 4×, 1.6 Mbps down / 0.75 Mbps up, 150 ms latency, cache disabled), against
//   (U) vite preview on :4173 — no compression, and
//   (G) an audit-only static server on :4176 that gzips text responses (production-like
//       compression; the deployed host's real behaviour was NOT observed).
// Observation only (exit 0 unless the harness itself fails). Run from repo root:
//   NODE_PATH=<global node_modules> node docs/audits/AUD-001/evidence/harnesses/perf.cjs <logdir> [runs]
const { chromium } = require('playwright'); const http = require('http'); const zlib = require('zlib'); const fs = require('fs'); const path = require('path')
const OUT = path.resolve(process.argv[2]); const RUNS = +(process.argv[3] || 5); const DIST = path.resolve('dist')
const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.geojson': 'application/geo+json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.woff': 'font/woff' }
const gz = /\.(html|js|css|json|geojson|webmanifest)$/
const cache = new Map()
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'
  const f = path.join(DIST, p); if (!f.startsWith(DIST) || !fs.existsSync(f)) { res.writeHead(404); return res.end() }
  const h = { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }
  if (gz.test(f) && /gzip/.test(req.headers['accept-encoding'] || '')) {
    if (!cache.has(f)) cache.set(f, zlib.gzipSync(fs.readFileSync(f), { level: 6 }))
    res.writeHead(200, { ...h, 'Content-Encoding': 'gzip' }); return res.end(cache.get(f))
  }
  res.writeHead(200, h); fs.createReadStream(f).pipe(res)
})
const median = a => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
async function measure(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'nl-NL', timezoneId: 'Europe/Amsterdam', geolocation: { latitude: 51.92277, longitude: 4.49407, accuracy: 5 }, permissions: ['geolocation'], serviceWorkers: 'block' })
  await ctx.route(/basemaps\.cartocdn\.com/, r => r.abort())
  await ctx.addInitScript(() => { if (!localStorage.getItem('pw_profile')) { localStorage.setItem('pw_profile', JSON.stringify({ name: 'Test', plate: 'ZZ999Z' })); localStorage.setItem('pw_settings', JSON.stringify({ onboardingDone: true, location: true })) } })
  const page = await ctx.newPage(); await page.goto(base); await page.locator('.start-hint').first().waitFor({ timeout: 60000 })
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const t0 = Date.now(); await page.reload(); await page.locator('.start-hint').first().waitFor({ timeout: 120000 }); const ms = Date.now() - t0
  const geo = await page.evaluate(() => performance.getEntriesByType('resource').filter(r => r.name.includes('.geojson')).map(r => ({ transfer: r.transferSize, decoded: r.decodedBodySize, ms: Math.round(r.duration) }))[0])
  await ctx.close(); return { ms, geo }
}
;(async () => {
  await new Promise(r => server.listen(4176, '127.0.0.1', r))
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] })
  const rows = []
  for (const [label, base] of [['U-uncompressed-vite-preview', 'http://127.0.0.1:4173/'], ['G-gzip-audit-server', 'http://127.0.0.1:4176/']]) {
    const runs = []; for (let i = 0; i < RUNS; i++) { const r = await measure(browser, base); runs.push(r); rows.push({ id: 'T09-03', kind: 'observe', server: label, run: i + 1, ...r }); console.log(JSON.stringify(rows.at(-1))) }
    const ms = runs.map(r => r.ms)
    rows.push({ id: 'T09-03-summary', kind: 'observe', server: label, runs: RUNS, msIndividual: ms, msMedian: median(ms), msMin: Math.min(...ms), msMax: Math.max(...ms), geojsonTransferBytes: runs[0].geo?.transfer })
    console.log(JSON.stringify(rows.at(-1)))
  }
  await browser.close(); server.close()
  fs.writeFileSync(path.join(OUT, 'E016-perf.jsonl'), rows.map(o => JSON.stringify(o)).join('\n') + '\n')
})().catch(e => { console.log(JSON.stringify({ harnessError: String(e.stack) })); process.exit(2) })
