// T07/T08 (CP1 revision): browser checks of the baseline production build (local-only mode).
// Prereqs: `npm run build` (no VITE_* env) and `npx vite preview --host 127.0.0.1 --port 4173 --strictPort`.
// Run:  NODE_PATH=<global node_modules> AXE=<axe.min.js> node e2e.cjs <logdir> <screensdir>
// Exit: 0 all assertions pass; 1 assertion failure(s); 2 harness error (exception, failed
// precondition). "observe" rows never affect the exit status.
// Safety: Chromium resolves every host except 127.0.0.1 to NOTFOUND; map tiles are answered
// locally with a neutral tile where service workers are blocked. Synthetic data only.
const { chromium } = require('playwright')
const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process')

const BASE = 'http://127.0.0.1:4173/'
const OUT = path.resolve(process.argv[2]); const SHOTS = path.resolve(process.argv[3])
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true })
const AXE = fs.readFileSync(process.env.AXE, 'utf8')
const log = fs.createWriteStream(path.join(OUT, 'E011-e2e.jsonl'))
const rows = []
const emit = o => { const r = { t: new Date().toISOString(), ...o }; rows.push(r); log.write(JSON.stringify(r) + '\n'); console.log(JSON.stringify(r).slice(0, 400)) }
const assert = (id, desc, expected, actual, pass, extra = {}) => emit({ id, kind: 'assert', desc, expected, actual, pass: !!pass, ...extra })
const observe = (id, desc, extra) => emit({ id, kind: 'observe', desc, ...extra })
class Precondition extends Error {}
const need = (cond, msg) => { if (!cond) throw new Precondition(msg) }
const POINT = { latitude: 51.92277, longitude: 4.49407, accuracy: 5 } // synthetic point inside RDW "Zone 10", Rotterdam (€6.42/h, Mon 09:00-23:00)
const MON_1000 = new Date('2026-11-30T10:00:00+01:00')
const TILE = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN89+5dPQAJGwN3ygyNlgAAAABJRU5ErkJggg==', 'base64')
const external = new Set()
const fmt = n => '€' + n.toFixed(2).replace('.', ',')

async function newContext(browser, { tz = 'Europe/Amsterdam', sw = 'block', vp = { width: 390, height: 844 }, geo = POINT, perms = ['geolocation'] } = {}) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, locale: 'nl-NL', timezoneId: tz, geolocation: geo, permissions: perms, serviceWorkers: sw, acceptDownloads: true })
  ctx.on('request', r => { const u = new URL(r.url()); if (u.hostname !== '127.0.0.1') external.add(u.hostname) })
  if (sw === 'block') await ctx.route(/basemaps\.cartocdn\.com/, r => r.fulfill({ status: 200, contentType: 'image/png', body: TILE }))
  return ctx
}
async function guestOnboard(page) {
  await page.goto(BASE); await page.waitForURL(/#\/login/)
  await page.getByRole('button', { name: 'Doorgaan zonder account' }).click()
  await page.getByPlaceholder('Je naam').fill('Test Bestuurder')
  await page.getByPlaceholder('AB-123-C').fill('ZZ-999-Z')
  await page.getByRole('button', { name: 'Beginnen' }).click()
  await page.waitForURL(/#\/onboarding/)
}
async function finishOnboarding(page, shots = false) {
  await page.getByRole('button', { name: 'Beginnen' }).click()
  // Onboarding length varies by version (6 steps at c49bdea, 7 at 0c905ef): continue until the final button shows.
  for (let i = 0; i < 10 && !(await page.getByRole('button', { name: 'Naar ParkMatiq' }).isVisible()); i++) {
    if (shots && i === 1) await page.screenshot({ path: path.join(SHOTS, 'onboarding-payment-demo.png') })
    await page.getByRole('button', { name: 'Doorgaan' }).click()
  }
  await page.getByRole('button', { name: 'Naar ParkMatiq' }).click()
  await page.waitForURL(/#\/$/)
}
const hint = async page => { const l = page.locator('.start-hint').first(); await l.waitFor({ timeout: 15000 }); return l.innerText() }
const active = page => page.evaluate(() => JSON.parse(localStorage.getItem('pw_active') || 'null'))
// Displayed cost vs the cost implied by the stored start time and the page clock right now.
async function costCheck(page) {
  return page.evaluate(() => {
    const a = JSON.parse(localStorage.getItem('pw_active')); const shown = document.querySelector('.sc-tile-val.accent')?.textContent
    const exp = (Date.now() - new Date(a.startTime).getTime()) / 3600000 * a.rate
    return { shown, expectedLow: exp - 0.006, expectedHigh: exp + 0.006 + 6.42 / 3600 * 2 }
  })
}
const inRange = (c) => { const v = parseFloat(c.shown.replace('€', '').replace(',', '.')); return v >= Math.round(c.expectedLow * 100) / 100 - 0.0001 && v <= Math.round(c.expectedHigh * 100) / 100 + 0.0001 }
async function axe(page, name) {
  await page.addScriptTag({ content: AXE })
  const r = await page.evaluate(async () => await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }))
  assert(`T08-axe:${name}`, `axe-core WCAG 2.x A/AA automated rules on ${name}`, 0, r.violations.length, r.violations.length === 0, { violations: r.violations.map(v => ({ rule: v.id, impact: v.impact, nodes: v.nodes.length, sample: v.nodes[0]?.target?.join(' ') })) })
}
async function section(name, fn) {
  try { await fn() } catch (e) { emit({ id: name, kind: e instanceof Precondition ? 'precondition-failed' : 'harness-error', error: String(e.message).slice(0, 300) }) }
}

;(async () => {
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] })
  observe('env', 'browser', { chromium: browser.version(), base: BASE })

  // ── Main guest journey with a controlled clock ─────────────────────────────
  await section('main-journey', async () => {
    const ctx = await newContext(browser); const page = await ctx.newPage()
    await page.clock.install({ time: MON_1000 })
    await page.goto(BASE); await page.waitForURL(/#\/login/)
    assert('T07-01', 'First visit routes to login', '#/login', page.url().replace(BASE, ''), /#\/login/.test(page.url()))
    await page.screenshot({ path: path.join(SHOTS, 'login.png') }); await axe(page, 'login')
    await guestOnboard(page); await axe(page, 'onboarding-step0')
    await page.screenshot({ path: path.join(SHOTS, 'onboarding-intro.png') })
    await finishOnboarding(page, true)
    const h = await hint(page)
    assert('T07-02', 'Price shown before start for synthetic point in Zone 10, Mon 10:00', '€6,42/uur · Zone 10', h, /6,42\/uur/.test(h) && /Zone 10/.test(h))
    await page.screenshot({ path: path.join(SHOTS, 'home-price.png') }); await axe(page, 'home')
    await page.getByRole('button', { name: 'Start parkeren' }).click(); await page.waitForURL(/#\/session/)
    const a0 = await active(page); need(a0 && a0.rate === 6.42, 'active session with rate 6.42 after start')
    await page.clock.fastForward('30:00')
    await page.waitForFunction(() => /00:30:/.test(document.querySelector('.sc-tile-val')?.textContent || ''))
    const c = await costCheck(page)
    assert('T07-03', 'Live cost equals stored start time × €6.42/h at the page clock (≈30 min)', `${fmt(c.expectedLow + 0.006)} ±1 cent`, c.shown, inRange(c))
    await page.screenshot({ path: path.join(SHOTS, 'active-session.png') }); await axe(page, 'active-session')
    await page.getByRole('button', { name: 'Stop parkeren' }).click(); await page.waitForURL(/#\/summary/)
    const done = await page.evaluate(() => JSON.parse(localStorage.getItem('pw_sessions'))[0])
    const amount = await page.locator('.summary-amount').innerText()
    assert('T07-04', 'Summary amount equals the stored completed-session cost', fmt(done.cost), amount, amount === fmt(done.cost))
    await page.screenshot({ path: path.join(SHOTS, 'summary.png') }); await axe(page, 'summary')
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Download bewijs/ }).click()])
    const pdfPath = path.join(OUT, 'E011-receipt-synthetic.pdf'); await dl.saveAs(pdfPath)
    const pdfText = execFileSync('pdftotext', ['-layout', pdfPath, '-']).toString(); fs.writeFileSync(path.join(OUT, 'E011-receipt-synthetic.txt'), pdfText)
    observe('T07-05w', 'Receipt wording observed', { parkeerbewijs: /Parkeerbewijs/.test(pdfText), totaalbedrag: /Totaalbedrag/.test(pdfText), perMinuutAfgerekend: /per minuut afgerekend/.test(pdfText) })
    assert('T07-05', 'Receipt states that no payment was made / it is not a parking right', 'statement present', /niet betaald|geen betaling|geen parkeerrecht/i.test(pdfText) ? 'present' : 'absent', /niet betaald|geen betaling|geen parkeerrecht/i.test(pdfText))
    await page.getByRole('button', { name: 'Klaar' }).click()
    await page.goto(BASE + '#/history'); await page.locator('h1', { hasText: 'Geschiedenis' }).waitFor()
    await page.waitForTimeout(500) // insight card fills asynchronously; screenshot only
    await page.screenshot({ path: path.join(SHOTS, 'history-insights.png') }); await axe(page, 'history-insights')
    await page.goto(BASE + '#/settings'); await page.locator('h1', { hasText: 'Instellingen' }).waitFor(); await axe(page, 'settings')
    await page.screenshot({ path: path.join(SHOTS, 'settings.png'), fullPage: true })
    await page.evaluate(() => localStorage.setItem('pw_prompts', JSON.stringify([{ kind: 'stop', acted: false, at: '2026-11-30T09:10:00.000Z' }])))
    const [ex] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download mijn gegevens' }).click()])
    const exPath = path.join(OUT, 'export.json'); await ex.saveAs(exPath); const exp = JSON.parse(fs.readFileSync(exPath, 'utf8')); fs.unlinkSync(exPath)
    assert('T07-06', 'Export ("alles wat de app van je bewaart") includes the stored prompt log', 'prompts included', Object.keys(exp).join(','), 'prompts' in exp, { sessions: exp.sessions.length })
    await page.goto(BASE + '#/privacy'); await page.locator('h1').waitFor(); await axe(page, 'privacy')
    await page.goto(BASE + '#/settings'); await page.locator('h1', { hasText: 'Instellingen' }).waitFor()
    page.once('dialog', d => d.accept())
    await page.getByRole('button', { name: 'Verwijder alle data' }).click(); await page.waitForURL(/#\/login/)
    const left = await page.evaluate(() => Object.keys(localStorage))
    assert('T07-07', 'No app keys left in localStorage after "Verwijder alle data"', [], left, left.length === 0)
    await page.evaluate(() => localStorage.setItem('pw_profile', JSON.stringify({ name: 'X', plate: 'ZZ999Z' })))
    await page.getByPlaceholder('E-mailadres').fill('someone@example.invalid'); await page.getByPlaceholder('Wachtwoord').fill('wrong-password')
    await page.getByRole('button', { name: 'Inloggen' }).click(); await page.waitForURL(u => !/#\/login/.test(u.toString()), { timeout: 3000 }).catch(() => {})
    assert('T07-08', 'Local-only build does not accept arbitrary credentials as a "login"', 'stays on login or no credential form', page.url().replace(BASE, ''), /#\/login/.test(page.url()))
    await ctx.close()
  })

  // ── Zone data unavailable → "unknown", never "free" ──────────────────────
  await section('T07-09', async () => {
    const ctx = await newContext(browser); await ctx.route(/\.geojson$/, r => r.fulfill({ status: 503, body: '' }))
    const page = await ctx.newPage(); await page.clock.install({ time: MON_1000 })
    await guestOnboard(page); await finishOnboarding(page); const t = await hint(page)
    assert('T07-09', 'Zone file fails to load (HTTP 503): verdict is unknown, not free', 'Tarief onbekend', t, /onbekend/i.test(t) && !/Gratis/.test(t))
    await ctx.close()
  })

  // ── Device time zone: Mon 23:15 Amsterdam is outside paid hours (09:00–23:00) ──
  for (const tz of ['Europe/Amsterdam', 'UTC']) await section('T07-10@' + tz, async () => {
    const ctx = await newContext(browser, { tz }); const page = await ctx.newPage()
    await page.clock.install({ time: new Date('2026-11-30T23:15:00+01:00') })
    await guestOnboard(page); await finishOnboarding(page); const t = await hint(page)
    assert(`T07-10@${tz}`, 'Price hint at Mon 23:15 Amsterdam says free-now (Zone 10 paid 09:00–23:00)', 'Gratis nu', t, /Gratis/.test(t) && !/\/uur ·/.test(t), { deviceTZ: tz })
    if (tz === 'UTC') await page.screenshot({ path: path.join(SHOTS, 'tz-utc-wrong-verdict.png') })
    await ctx.close()
  })

  // ── Two tabs: does tab B replace tab A's running session? (+ clock control) ──
  await section('T07-11', async () => {
    const ctx = await newContext(browser)
    const a = await ctx.newPage(); await a.clock.install({ time: MON_1000 })
    await guestOnboard(a); await finishOnboarding(a)
    // Playwright's clock belongs to the browser context, so both tabs share one controlled clock (as real tabs share the device clock).
    const b = await ctx.newPage()
    await b.goto(BASE); await hint(b); await hint(a)
    await a.getByRole('button', { name: 'Start parkeren' }).click(); await a.waitForURL(/#\/session/)
    const sA = await active(a); need(sA && sA.startTime, 'tab A created an active session')
    // Control: clock advancement alone (tab A, +5 min, reload) leaves A's session untouched.
    await a.clock.fastForward('05:00'); await a.reload(); await a.waitForURL(/#\/session/)
    const sCtl = await active(a)
    assert('T07-11c', 'Control: 5 min of clock advance + reload in tab A keeps the same session', sA.startTime, sCtl?.startTime, sCtl?.startTime === sA.startTime)
    need(await b.getByRole('button', { name: 'Start parkeren' }).isVisible(), 'tab B still shows "Start parkeren" (stale view)')
    await b.getByRole('button', { name: 'Start parkeren' }).click(); await b.waitForURL(/#\/session/)
    const sAfter = await active(a)
    assert('T07-11', "Starting in tab B (stale Home) preserves tab A's running session", sA.startTime, sAfter?.startTime, sAfter?.startTime === sA.startTime, { tabAStartedSessionId: Date.parse(sA.startTime), note: 'tab B clicked Start ~5 min (controlled clock) after tab A started' })
    await ctx.close()
  })

  // ── Reload recovery of an active session (D03-C12a) ────────────────────────
  await section('T07-16', async () => {
    const ctx = await newContext(browser); const page = await ctx.newPage(); await page.clock.install({ time: MON_1000 })
    await guestOnboard(page); await finishOnboarding(page); await hint(page)
    await page.getByRole('button', { name: 'Start parkeren' }).click(); await page.waitForURL(/#\/session/)
    const before = await active(page); need(before, 'active session exists')
    await page.clock.fastForward('45:00'); await page.reload(); await page.waitForURL(/#\/session/)
    await page.waitForFunction(() => /00:4[5-6]:/.test(document.querySelector('.sc-tile-val')?.textContent || ''))
    const after = await active(page)
    const timer = await page.locator('.sc-tile-val').first().innerText(); const sub = await page.locator('.sc-sub').innerText()
    const c = await costCheck(page)
    assert('T07-16a', 'After reload the stored session (start time, windows, rate, tariff, dayCap) is unchanged', 'identical', JSON.stringify(after) === JSON.stringify(before) ? 'identical' : 'changed', JSON.stringify(after) === JSON.stringify(before))
    assert('T07-16b', 'After reload the screen shows the original start time', 'Gestart om 10:00', sub, /Gestart om 10:00/.test(sub))
    assert('T07-16c', 'After reload elapsed time continues from the original start (≈45 min)', '00:45:xx', timer, /^00:4[5-6]:/.test(timer))
    assert('T07-16d', 'After reload cost = elapsed × stored rate', '≈ €4,82', c.shown, inRange(c))
    await ctx.close()
  })

  // ── Tariff snapshot immutability (D03-C08) ─────────────────────────────────
  await section('T07-17', async () => {
    const orig = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../../../../src/data/nl-parking-zones.geojson'), 'utf8'))
    for (const k of Object.keys(orig.schedules)) orig.schedules[k] = orig.schedules[k].map(([d, s, e, r]) => [d, s, e, r * 2])
    for (const f of orig.features) if (f.properties.maxEurPerHour) f.properties.maxEurPerHour *= 2
    const doubled = JSON.stringify(orig)
    const ctx = await newContext(browser); const page = await ctx.newPage(); await page.clock.install({ time: MON_1000 })
    await guestOnboard(page); await finishOnboarding(page); await hint(page)
    await page.getByRole('button', { name: 'Start parkeren' }).click(); await page.waitForURL(/#\/session/)
    const s0 = await active(page)
    await ctx.route(/\.geojson$/, r => r.fulfill({ status: 200, contentType: 'application/json', body: doubled }))  // tariff data changes
    await page.clock.fastForward('30:00')
    await page.reload(); await page.waitForURL(/#\/session/)
    await page.waitForFunction(() => /00:3[0-1]:/.test(document.querySelector('.sc-tile-val')?.textContent || ''))
    const s1 = await active(page); const c = await costCheck(page)
    assert('T07-17a', 'Active session keeps its stored windows after the tariff data changes', 'unchanged windows', JSON.stringify(s1.windows) === JSON.stringify(s0.windows) ? 'unchanged windows' : 'changed', JSON.stringify(s1.windows) === JSON.stringify(s0.windows))
    assert('T07-17b', 'Active cost after the data change still uses the recorded €6.42/h', '≈ €3,21', c.shown, inRange(c))
    await page.getByRole('button', { name: 'Stop parkeren' }).click(); await page.waitForURL(/#\/summary/)
    const done = await page.evaluate(() => JSON.parse(localStorage.getItem('pw_sessions'))[0])
    const exp = (new Date(done.endTime) - new Date(done.startTime)) / 3600000 * 6.42
    assert('T07-17c', 'Completed session cost uses the recorded basis, not the changed data', fmt(exp), fmt(done.cost), Math.abs(done.cost - exp) < 0.006)
    // Positive control: the changed data is really served (a new start would price at €12,84).
    await page.getByRole('button', { name: 'Klaar' }).click(); const h3 = await hint(page)
    assert('T07-17p', 'Positive control: a new session after the change is priced from the new data', '€12,84/uur', h3, /12,84\/uur/.test(h3))
    await page.goto(BASE + '#/history'); await page.getByRole('button', { name: 'Sessies' }).click()
    const listed = await page.locator('.session-item-cost').first().innerText()
    assert('T07-17d', 'History shows the completed session at its recorded cost', fmt(done.cost), listed, listed === fmt(done.cost))
    await ctx.close()
  })

  // ── Geolocation denied ─────────────────────────────────────────────────────
  await section('T07-18', async () => {
    const ctx = await newContext(browser, { perms: [] }); const page = await ctx.newPage(); await page.clock.install({ time: MON_1000 })
    await guestOnboard(page); await finishOnboarding(page)
    await page.getByRole('button', { name: 'Start parkeren' }).click(); await page.waitForURL(/#\/session/, { timeout: 15000 })
    const a = await active(page); const txt = await page.locator('.sc-detail-secondary').innerText()
    assert('T07-18', 'Location permission denied: session starts with tariff "unknown", no coordinates, €0 and an explicit message', 'unknown / null / Tarief niet bepaald', `${a?.tariff} / ${a?.lat} / ${txt}`, a?.tariff === 'unknown' && a?.lat == null && /Tarief niet bepaald/.test(txt))
    await ctx.close()
  })

  // ── Keyboard-only start and stop ───────────────────────────────────────────
  await section('T07-20', async () => {
    const ctx = await newContext(browser); const page = await ctx.newPage(); await page.clock.install({ time: MON_1000 })
    await guestOnboard(page); await finishOnboarding(page); await hint(page)
    // Match only a focused BUTTON or link whose own text is the label (the page body's text also contains it).
    async function tabTo(label) { for (let i = 0; i < 60; i++) { await page.keyboard.press('Tab'); if (await page.evaluate(l => { const e = document.activeElement; return !!e && /^(BUTTON|A)$/.test(e.tagName) && (e.textContent || '').trim().endsWith(l) }, label)) return i + 1 } return null }
    const n1 = await tabTo('Start parkeren'); if (n1) await page.keyboard.press('Enter')
    const started = n1 ? await page.waitForURL(/#\/session/, { timeout: 5000 }).then(() => true, () => false) : false
    const n2 = started ? await tabTo('Stop parkeren') : null; if (n2) await page.keyboard.press('Enter')
    const stopped = n2 ? await page.waitForURL(/#\/summary/, { timeout: 5000 }).then(() => true, () => false) : false
    assert('T07-20', 'Start and stop a session using only Tab/Enter', 'started and stopped', `start tabs=${n1} started=${started}; stop tabs=${n2} stopped=${stopped}`, started && stopped)
    await ctx.close()
  })

  // ── Reflow at 320 CSS px (WCAG 1.4.10) ─────────────────────────────────────
  await section('T07-21', async () => {
    const ctx = await newContext(browser, { vp: { width: 320, height: 640 } }); const page = await ctx.newPage(); await page.clock.install({ time: MON_1000 })
    await guestOnboard(page); await finishOnboarding(page); await hint(page)
    const res = {}
    for (const r of ['#/', '#/history', '#/settings', '#/privacy']) { await page.goto(BASE + r); await page.locator('.screen').first().waitFor(); res[r] = await page.evaluate(() => document.documentElement.scrollWidth) }
    await page.goto(BASE); await hint(page); await page.getByRole('button', { name: 'Start parkeren' }).click(); await page.waitForURL(/#\/session/)
    res['#/session'] = await page.evaluate(() => document.documentElement.scrollWidth)
    const worst = Math.max(...Object.values(res))
    assert('T07-21', 'No horizontal scrolling at 320 px width on main screens', '≤ 320', res, worst <= 320)
    await ctx.close()
  })

  // ── Corrupted storage and quota ────────────────────────────────────────────
  await section('T07-12/13', async () => {
    const ctx = await newContext(browser); const page = await ctx.newPage(); await page.clock.install({ time: MON_1000 })
    await guestOnboard(page); await finishOnboarding(page)
    await page.evaluate(() => localStorage.setItem('pw_sessions', '{not json'))
    await page.goto(BASE + '#/history'); const ok = await page.locator('h1').innerText()
    assert('T07-12', 'Corrupted pw_sessions: History renders instead of crashing', 'Geschiedenis', ok, ok === 'Geschiedenis')
    await page.evaluate(() => localStorage.removeItem('pw_sessions'))
    await page.goto(BASE); await hint(page)
    await page.getByRole('button', { name: 'Start parkeren' }).click(); await page.waitForURL(/#\/session/)
    const filled = await page.evaluate(() => { let chunk = 'x'.repeat(256 * 1024), i = 0; while (chunk.length >= 1) { try { localStorage.setItem('audit_fill_' + i, chunk); i++ } catch { chunk = chunk.slice(0, Math.floor(chunk.length / 2)) } } return i })
    need(filled > 0 && await active(page), 'storage filled and active session present before stop')
    await page.clock.fastForward('10:00')
    const errors = []; page.on('pageerror', e => errors.push(e.message))
    await page.getByRole('button', { name: 'Stop parkeren' }).click(); await page.waitForTimeout(800)
    const st = await page.evaluate(() => ({ active: !!localStorage.getItem('pw_active'), sessions: (JSON.parse(localStorage.getItem('pw_sessions') || '[]')).length }))
    assert('T07-13', 'Stop with full storage keeps the session (active or saved) or tells the driver', 'not lost', st, st.active || st.sessions > 0, { uncaughtErrors: errors.map(e => e.slice(0, 120)) })
    await ctx.close()
  })

  // ── PWA/offline with service worker enabled ────────────────────────────────
  for (const [id, warm] of [['T07-14a', true], ['T07-14b', false]]) await section(id, async () => {
    const ctx = await newContext(browser, { sw: 'allow' }); const page = await ctx.newPage(); await page.clock.install({ time: MON_1000 })
    await guestOnboard(page); await finishOnboarding(page)
    await page.evaluate(async () => { await navigator.serviceWorker.ready })
    if (warm) { await page.reload(); await hint(page); await page.waitForFunction(async () => (await caches.keys()).includes('parking-zones'), null, { timeout: 10000 }).catch(() => {}) }
    const caches = await page.evaluate(async () => Promise.all((await self.caches.keys()).map(async k => [k, (await (await self.caches.open(k)).keys()).length])))
    await ctx.setOffline(true); await page.reload().catch(() => {})
    let t; try { t = await page.locator('.start-hint').first().innerText({ timeout: 15000 }) } catch (e) { t = 'NO HINT' }
    assert(id, warm ? 'Offline relaunch after a previous controlled online launch shows the zone price (Mon 10:00, Zone 10)' : 'Offline relaunch immediately after first install shows the zone price (Mon 10:00, Zone 10)', '€6,42/uur', t, /6,42\/uur/.test(t), { cachesBeforeOffline: caches, note: warm ? 'zones served by SW runtime cache' : 'zones may come from the browser HTTP cache, not the SW cache' })
    await ctx.close()
  })

  // ── Interrupted session: offline reload while a session runs ───────────────
  await section('T07-19', async () => {
    const ctx = await newContext(browser, { sw: 'allow' }); const page = await ctx.newPage()
    await guestOnboard(page); await finishOnboarding(page)
    await page.evaluate(async () => { await navigator.serviceWorker.ready }); await page.reload(); await hint(page)
    await page.getByRole('button', { name: 'Start parkeren' }).click(); await page.waitForURL(/#\/session/)
    const s0 = await active(page)
    await ctx.setOffline(true); await page.reload(); await page.waitForURL(/#\/session/)
    await page.locator('.sc-tile-val').first().waitFor()
    const s1 = await active(page); const sub = await page.locator('.sc-sub').innerText()
    assert('T07-19', 'Session survives an offline relaunch (app closed/reopened without network)', s0.startTime, s1?.startTime, s1?.startTime === s0.startTime && /Gestart om/.test(sub))
    await ctx.close()
  })

  // ── Edition 2 additions: production surface checks ───────────────────────
  await section('T07-22..25', async () => {
    const ctx = await newContext(browser); const page = await ctx.newPage(); await page.clock.install({ time: MON_1000 })
    await guestOnboard(page); await finishOnboarding(page); await hint(page)
    const fab = await page.locator('.demo-fab, .demo-panel, #demo-root').count()
    assert('T07-24', 'Production build shows no developer button or demo panel on Home', 0, fab, fab === 0)
    const legend = await page.locator('.zone-legend').innerText()
    assert('T07-25', 'Production Home carries no "demo" label', 'no "demo"', legend.replace(/\s+/g, ' '), !/demo/i.test(legend))
    await page.getByRole('button', { name: 'Start parkeren' }).click(); await page.waitForURL(/#\/session/)
    await page.clock.fastForward('30:00'); await page.getByRole('button', { name: 'Stop parkeren' }).click(); await page.waitForURL(/#\/summary/)
    await page.goto(BASE + '#/history'); await page.locator('h1', { hasText: 'Geschiedenis' }).waitFor()
    const btn = page.getByRole('button', { name: /als CSV/ })
    if (await btn.count()) {
      const [dl] = await Promise.all([page.waitForEvent('download'), btn.first().click()])
      const p = path.join(OUT, 'E011-expense.csv'); await dl.saveAs(p); const csv = fs.readFileSync(p, 'utf8').replace(/ZZ999Z|ZZ-999-Z/g, '<synthetic-plate>'); fs.writeFileSync(p, csv)
      observe('T07-23w', 'Bookkeeping CSV content (synthetic)', { csv: csv.slice(0, 220) })
      assert('T07-23', 'Bookkeeping CSV marks amounts as estimates that were not paid', 'marker present', /niet betaald|indicatief|schatting/i.test(csv) ? 'present' : 'absent', /niet betaald|indicatief|schatting/i.test(csv))
    } else emit({ id: 'T07-23', kind: 'precondition-failed', error: 'CSV export button not found' })
    await page.goto(BASE + '#/privacy'); await page.locator('h1').waitFor()
    const priv = await page.locator('.content').innerText()
    assert('T07-22', 'Privacy page names the map and search providers the app actually contacts (Esri tiles, PDOK search)', 'Esri and PDOK named', `Esri:${/esri/i.test(priv)} PDOK:${/pdok/i.test(priv)} CARTO:${/carto/i.test(priv)}`, /esri/i.test(priv) && /pdok/i.test(priv))
    await ctx.close()
  })

  observe('T07-net', 'External hostnames the app attempted (all blocked or answered locally)', { hosts: [...external].sort() })
  await browser.close()
  const asserts = rows.filter(r => r.kind === 'assert'); const failed = asserts.filter(r => !r.pass); const errs = rows.filter(r => /error|precondition/.test(r.kind))
  const summary = { summary: true, assertions: asserts.length, passed: asserts.length - failed.length, failed: failed.length, failedIds: failed.map(r => r.id), harnessErrors: errs.map(r => r.id) }
  log.write(JSON.stringify(summary) + '\n'); console.log(JSON.stringify(summary)); log.end()
  process.exitCode = errs.length ? 2 : failed.length ? 1 : 0
})().catch(e => { console.log(JSON.stringify({ harnessError: String(e.stack) })); process.exit(2) })
