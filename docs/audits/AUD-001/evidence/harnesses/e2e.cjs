// T07/T08/T09: browser checks of the baseline production build (local-only mode).
// Prereqs: `npm run build` (no VITE_* env) and `npx vite preview --host 127.0.0.1 --port 4173 --strictPort`.
// Run:  AXE=/path/to/axe.min.js node docs/audits/AUD-001/evidence/harnesses/e2e.cjs <outdir> <screensdir>
// Safety: Chromium's resolver maps every host except 127.0.0.1 to NOTFOUND, so no
// third-party request can leave the machine. Map tiles are answered locally with a
// neutral tile in screenshot contexts. Synthetic profile/plate/coordinates only.
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')

const BASE = 'http://127.0.0.1:4173/'
const OUT = path.resolve(process.argv[2]); const SHOTS = path.resolve(process.argv[3])
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true })
const AXE = fs.readFileSync(process.env.AXE, 'utf8')
const log = fs.createWriteStream(path.join(OUT, 'E013-e2e.jsonl'))
const rec = (o) => { const line = JSON.stringify({ t: new Date().toISOString(), ...o }); log.write(line + '\n'); console.log(line) }
const POINT = { latitude: 51.92277, longitude: 4.49407, accuracy: 5 } // inside RDW "Zone 10", Rotterdam (synthetic test point)
const MON_1000 = new Date('2026-11-30T10:00:00+01:00')
// 1x1 neutral PNG tile for map backgrounds in screenshots.
const TILE = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN89+5dPQAJGwN3ygyNlgAAAABJRU5ErkJggg==', 'base64')
const external = new Set()

async function newContext(browser, { tz = 'Europe/Amsterdam', sw = 'block', vp = { width: 390, height: 844 }, geo = POINT } = {}) {
  const ctx = await browser.newContext({
    viewport: vp, deviceScaleFactor: 2, locale: 'nl-NL', timezoneId: tz,
    geolocation: geo, permissions: ['geolocation'], serviceWorkers: sw, acceptDownloads: true,
  })
  ctx.on('request', r => { const u = new URL(r.url()); if (u.hostname !== '127.0.0.1') external.add(u.hostname) })
  if (sw === 'block') await ctx.route(/basemaps\.cartocdn\.com/, r => r.fulfill({ status: 200, contentType: 'image/png', body: TILE }))
  return ctx
}
async function guestOnboard(page) {
  await page.goto(BASE)
  await page.waitForURL(/#\/login/)
  await page.getByRole('button', { name: 'Doorgaan zonder account' }).click()
  await page.getByPlaceholder('Je naam').fill('Test Bestuurder')
  await page.getByPlaceholder('AB-123-C').fill('ZZ-999-Z')
  await page.getByRole('button', { name: 'Beginnen' }).click()
  await page.waitForURL(/#\/onboarding/)
}
async function finishOnboarding(page, shots = false) {
  await page.getByRole('button', { name: 'Beginnen' }).click()
  for (let i = 0; i < 4; i++) {
    if (shots && i === 1) await page.screenshot({ path: path.join(SHOTS, 'onboarding-payment-demo.png') })
    await page.getByRole('button', { name: 'Doorgaan' }).click()
  }
  await page.getByRole('button', { name: 'Naar ParkMatiq' }).click()
  await page.waitForURL(/#\/$/)
}
async function axe(page, name) {
  await page.addScriptTag({ content: AXE })
  const r = await page.evaluate(async () => await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }))
  rec({ id: 'T08-axe', screen: name, violations: r.violations.map(v => ({ rule: v.id, impact: v.impact, nodes: v.nodes.length, sample: v.nodes[0]?.target?.join(' ') })), passes: r.passes.length, incomplete: r.incomplete.length })
}

;(async () => {
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] })
  rec({ id: 'env', chromium: browser.version(), base: BASE })

  // ── Main guest journey with a controlled clock ─────────────────────────────
  {
    const ctx = await newContext(browser)
    const page = await ctx.newPage()
    await page.clock.install({ time: MON_1000 })
    await page.goto(BASE)
    await page.waitForURL(/#\/login/)
    rec({ id: 'T07-01', desc: 'First visit routes to login', url: page.url().replace(BASE, '/'), pass: /#\/login/.test(page.url()) })
    await page.screenshot({ path: path.join(SHOTS, 'login.png') }); await axe(page, 'login')
    // keyboard: does focus show a visible indicator on the first control?
    await page.keyboard.press('Tab')
    const focus = await page.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); const p = e.closest('.input-row'); const ps = p ? getComputedStyle(p) : null; return { tag: e.tagName, placeholder: e.placeholder || e.textContent.trim().slice(0, 30), outline: s.outlineStyle + ' ' + s.outlineWidth, rowBorder: ps?.borderColor, boxShadow: ps?.boxShadow } })
    rec({ id: 'T08-kbd-01', desc: 'First Tab stop on login and its focus styling', focus })
    await guestOnboard(page)
    await axe(page, 'onboarding-step0')
    await page.screenshot({ path: path.join(SHOTS, 'onboarding-intro.png') })
    await finishOnboarding(page, true)
    const hint = page.locator('.start-hint').first()
    await hint.waitFor({ timeout: 15000 })
    const hintText = await hint.innerText()
    rec({ id: 'T07-02', desc: 'Home shows price before start for synthetic point in Zone 10 (Mon 10:00)', hint: hintText, pass: /6,42\/uur/.test(hintText) && /Zone 10/.test(hintText) })
    await page.waitForTimeout(800)
    await page.screenshot({ path: path.join(SHOTS, 'home-price.png') }); await axe(page, 'home')
    await page.getByRole('button', { name: 'Start parkeren' }).click()
    await page.waitForURL(/#\/session/)
    await page.clock.fastForward('30:00')
    await page.waitForTimeout(1200)
    const cost = await page.locator('.sc-tile-val.accent').innerText()
    rec({ id: 'T07-03', desc: 'Active session cost after 30 min at €6.42/h', expected: '€3,21', actual: cost, pass: cost === '€3,21' })
    await page.screenshot({ path: path.join(SHOTS, 'active-session.png') }); await axe(page, 'active-session')
    await page.getByRole('button', { name: 'Stop parkeren' }).click()
    await page.waitForURL(/#\/summary/)
    const amount = await page.locator('.summary-amount').innerText()
    rec({ id: 'T07-04', desc: 'Summary amount equals live cost', expected: '€3,21', actual: amount, pass: amount === '€3,21' })
    await page.screenshot({ path: path.join(SHOTS, 'summary.png') }); await axe(page, 'summary')
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Download bewijs/ }).click()])
    const pdfPath = path.join(OUT, 'E007-receipt-synthetic.pdf'); await dl.saveAs(pdfPath)
    const pdfText = execFileSync('pdftotext', ['-layout', pdfPath, '-']).toString()
    fs.writeFileSync(path.join(OUT, 'E007-receipt-synthetic.txt'), pdfText)
    rec({ id: 'T07-05', desc: 'Receipt PDF wording', parkeerbewijs: /Parkeerbewijs/.test(pdfText), totaalbedrag: /Totaalbedrag/.test(pdfText), perMinuutAfgerekend: /per minuut afgerekend/.test(pdfText), paymentStatement: /betaald|niet betaald|geen betaling/i.test(pdfText), filename: dl.suggestedFilename().replace(/ZZ-999-Z/, '<synthetic-plate>') })
    await page.getByRole('button', { name: 'Klaar' }).click()
    await page.goto(BASE + '#/history'); await page.waitForTimeout(800)
    await page.screenshot({ path: path.join(SHOTS, 'history-insights.png') }); await axe(page, 'history-insights')
    await page.getByRole('button', { name: 'Sessies' }).click(); await page.waitForTimeout(300)
    await page.screenshot({ path: path.join(SHOTS, 'history-sessions.png') })
    await page.goto(BASE + '#/settings'); await page.waitForTimeout(500)
    await axe(page, 'settings')
    await page.screenshot({ path: path.join(SHOTS, 'settings.png'), fullPage: true })
    // export
    const [ex] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download mijn gegevens' }).click()])
    const exPath = path.join(OUT, 'export.json'); await ex.saveAs(exPath)
    const exp = JSON.parse(fs.readFileSync(exPath, 'utf8')); fs.unlinkSync(exPath)
    rec({ id: 'T07-06', desc: 'Data export contents', keys: Object.keys(exp), sessions: exp.sessions.length, hasPromptLog: 'prompts' in exp })
    await page.goto(BASE + '#/privacy'); await page.waitForTimeout(300); await axe(page, 'privacy')
    // delete all data, with a prompt-log entry present
    await page.evaluate(() => localStorage.setItem('pw_prompts', JSON.stringify([{ kind: 'stop', acted: false, at: '2026-11-30T09:10:00.000Z' }])))
    await page.goto(BASE + '#/settings'); await page.waitForTimeout(300)
    page.once('dialog', d => d.accept())
    await page.getByRole('button', { name: 'Verwijder alle data' }).click()
    await page.waitForURL(/#\/login/)
    const left = await page.evaluate(() => Object.keys(localStorage))
    rec({ id: 'T07-07', desc: 'Keys left in localStorage after "Verwijder alle data"', remaining: left, pass: left.length === 0 })
    // local-only login with arbitrary credentials after re-creating a profile
    await page.evaluate(() => localStorage.setItem('pw_profile', JSON.stringify({ name: 'X', plate: 'ZZ999Z' })))
    await page.getByPlaceholder('E-mailadres').fill('someone@example.invalid')
    await page.getByPlaceholder('Wachtwoord').fill('wrong-password')
    await page.getByRole('button', { name: 'Inloggen' }).click(); await page.waitForTimeout(500)
    rec({ id: 'T07-08', desc: 'Local-only build: login with arbitrary credentials when a local profile exists', landedOn: page.url().replace(BASE, '/'), acceptedWithoutCheck: !/login/.test(page.url()) })
    await ctx.close()
  }

  // ── Zone data unavailable → must read "unknown", never "free" ────────────
  {
    const ctx = await newContext(browser)
    await ctx.route(/\.geojson$/, r => r.fulfill({ status: 503, body: '' }))
    const page = await ctx.newPage(); await page.clock.install({ time: MON_1000 })
    await guestOnboard(page); await finishOnboarding(page)
    const t = await page.locator('.start-hint').first().innerText({ timeout: 15000 })
    rec({ id: 'T07-09', desc: 'Zone file fails to load (HTTP 503)', hint: t, pass: /onbekend/i.test(t) && !/Gratis/.test(t) })
    await ctx.close()
  }

  // ── Device timezone not Amsterdam: Mon 23:15 Amsterdam is outside paid hours (09:00–23:00) ──
  for (const tz of ['Europe/Amsterdam', 'UTC']) {
    const ctx = await newContext(browser, { tz })
    const page = await ctx.newPage(); await page.clock.install({ time: new Date('2026-11-30T23:15:00+01:00') })
    await guestOnboard(page); await finishOnboarding(page)
    const t = await page.locator('.start-hint').first().innerText({ timeout: 15000 })
    rec({ id: 'T07-10', desc: 'Price hint at Mon 23:15 Amsterdam (Zone 10 paid 09:00–23:00)', deviceTZ: tz, hint: t, expectedFree: true, saysPaid: /\/uur/.test(t) && !/Gratis/.test(t) })
    if (tz === 'UTC') await page.screenshot({ path: path.join(SHOTS, 'tz-utc-wrong-verdict.png') })
    await ctx.close()
  }

  // ── Two tabs start a session → one session overwritten ───────────────────
  {
    const ctx = await newContext(browser)
    const a = await ctx.newPage(); await a.clock.install({ time: MON_1000 })
    await guestOnboard(a); await finishOnboarding(a)
    const b = await ctx.newPage(); await b.clock.install({ time: new Date(MON_1000.getTime() + 5 * 60000) })
    await b.goto(BASE); await b.locator('.start-hint').first().waitFor({ timeout: 15000 })
    await a.locator('.start-hint').first().waitFor({ timeout: 15000 })
    await a.getByRole('button', { name: 'Start parkeren' }).click(); await a.waitForURL(/#\/session/)
    await b.getByRole('button', { name: 'Start parkeren' }).click(); await b.waitForURL(/#\/session/)
    const active = await a.evaluate(() => JSON.parse(localStorage.getItem('pw_active')).startTime)
    rec({ id: 'T07-11', desc: 'Start pressed in tab A (10:00) and tab B (10:05, B still showed "Start")', activeStartTime: active, firstStartLost: active !== MON_1000.toISOString() })
    await ctx.close()
  }

  // ── Corrupted storage and quota ──────────────────────────────────────────
  {
    const ctx = await newContext(browser)
    const page = await ctx.newPage(); await page.clock.install({ time: MON_1000 })
    await guestOnboard(page); await finishOnboarding(page)
    await page.evaluate(() => localStorage.setItem('pw_sessions', '{not json'))
    await page.goto(BASE + '#/history'); await page.waitForTimeout(500)
    const ok = await page.locator('h1').innerText()
    rec({ id: 'T07-12', desc: 'Corrupted pw_sessions: History renders instead of crashing', heading: ok, pass: ok === 'Geschiedenis' })
    await page.evaluate(() => localStorage.removeItem('pw_sessions'))
    await page.goto(BASE); await page.locator('.start-hint').first().waitFor({ timeout: 15000 })
    await page.getByRole('button', { name: 'Start parkeren' }).click(); await page.waitForURL(/#\/session/)
    // fill the origin's storage until the next write cannot fit
    const filled = await page.evaluate(() => {
      let chunk = 'x'.repeat(256 * 1024), i = 0
      while (chunk.length >= 1) { try { localStorage.setItem('audit_fill_' + i, chunk); i++ } catch { chunk = chunk.slice(0, Math.floor(chunk.length / 2)) } }
      return i
    })
    await page.clock.fastForward('10:00')
    const errors = []; page.on('pageerror', e => errors.push(e.message))
    await page.getByRole('button', { name: 'Stop parkeren' }).click(); await page.waitForTimeout(800)
    const st = await page.evaluate(() => ({ active: !!localStorage.getItem('pw_active'), sessions: (JSON.parse(localStorage.getItem('pw_sessions') || '[]')).length }))
    rec({ id: 'T07-13', desc: 'Stop when storage is full', fillChunks: filled, url: page.url().replace(BASE, '/'), activeAfter: st.active, sessionsSaved: st.sessions, uncaughtErrors: errors.map(e => e.slice(0, 120)), sessionLost: !st.active && st.sessions === 0 })
    await ctx.close()
  }

  // ── PWA/offline with service worker enabled ──────────────────────────────
  for (const warm of [true, false]) {
    const ctx = await newContext(browser, { sw: 'allow' })
    const page = await ctx.newPage()
    await guestOnboard(page); await finishOnboarding(page)
    await page.evaluate(async () => { await navigator.serviceWorker.ready })
    if (warm) { await page.reload(); await page.locator('.start-hint').first().waitFor({ timeout: 15000 }); await page.waitForTimeout(1500) }
    const caches = await page.evaluate(async () => Promise.all((await self.caches.keys()).map(async k => [k, (await (await self.caches.open(k)).keys()).length])))
    await ctx.setOffline(true)
    await page.reload().catch(() => {})
    let t = null
    try { t = await page.locator('.start-hint').first().innerText({ timeout: 15000 }) } catch (e) { t = 'NO HINT: ' + e.message.slice(0, 60) }
    rec({ id: 'T07-14', desc: warm ? 'Offline relaunch after a previous online launch' : 'Offline relaunch right after first install', cachesBeforeOffline: caches, hint: t, shellLoaded: !!(await page.locator('.sheet').count()) })
    await ctx.close()
  }

  // ── Performance under throttling (CPU 4x, ~1.6 Mbps) ─────────────────────
  {
    const ctx = await newContext(browser)
    const page = await ctx.newPage()
    await guestOnboard(page); await finishOnboarding(page)
    const cdp = await ctx.newCDPSession(page)
    await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 })
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    const t0 = Date.now(); await page.reload()
    await page.locator('.start-hint').first().waitFor({ timeout: 120000 })
    const ms = Date.now() - t0
    const m = await page.evaluate(() => ({ js: performance.getEntriesByType('resource').filter(r => r.name.endsWith('.js')).reduce((a, r) => a + r.transferSize, 0), geo: performance.getEntriesByType('resource').filter(r => r.name.includes('.geojson')).map(r => ({ transfer: r.transferSize, ms: Math.round(r.duration) })), heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null }))
    rec({ id: 'T09-02', desc: 'Reload to first price hint, CPU 4x + 1.6 Mbps/150 ms, cache disabled', msToPriceHint: ms, ...m })
    await ctx.close()
  }
  rec({ id: 'T07-net', desc: 'External hostnames the app attempted (all blocked or answered locally)', hosts: [...external].sort() })
  await browser.close(); log.end()
})().catch(e => { rec({ id: 'fatal', error: e.stack }); process.exit(1) })
