// T08 follow-up (CP1 revision): contrast (light + dark), keyboard focus indicators, reduced motion, zoom meta.
// Same prerequisites/safety as e2e.cjs. AXE=... node a11y.cjs <outdir>
// Exit: 0 all assertions pass, 1 assertion failure(s), 2 harness error.
// Scope limits: keyboard probe covers the first 12 Tab stops of Settings only; zoom is a static
// viewport-meta check (pinch-zoom not blocked), not a 200% text-resize test.
const { chromium } = require('playwright')
const fs = require('fs'); const path = require('path')
const BASE = 'http://127.0.0.1:4173/'
const OUT = path.resolve(process.argv[2]); const AXE = fs.readFileSync(process.env.AXE, 'utf8')
const log = fs.createWriteStream(path.join(OUT, 'E029-a11y.jsonl'))
const all = []
const rec = o => { all.push(o); const l = JSON.stringify(o); log.write(l + '\n'); console.log(l.slice(0, 700)) }
const seed = { pw_profile: { name: 'Test Bestuurder', plate: 'ZZ999Z' }, pw_settings: { onboardingDone: true, location: true },
  pw_sessions: [{ id: 1796029200000, startTime: '2026-11-30T09:00:00.000Z', endTime: '2026-11-30T09:30:00.000Z', duration: 1800, cost: 3.21, rate: 6.42, tariff: 'paid', zoneDesc: 'Zone 10', zoneId: '10', plate: 'ZZ999Z', purpose: 'personal', lat: 51.92277, lon: 4.49407 }] }
;(async () => {
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] })
  for (const scheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'nl-NL', timezoneId: 'Europe/Amsterdam', colorScheme: scheme, serviceWorkers: 'block', geolocation: { latitude: 51.92277, longitude: 4.49407 }, permissions: ['geolocation'] })
    await ctx.addInitScript(s => { if (!localStorage.getItem('pw_profile')) for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)) }, seed)
    const page = await ctx.newPage()
    for (const route of ['#/login', '#/', '#/history', '#/settings', '#/privacy']) {
      await page.goto(BASE + route); await page.waitForTimeout(700)
      await page.addScriptTag({ content: AXE })
      const r = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'rule', values: ['color-contrast'] } })).violations)
      const nodes = r.flatMap(v => v.nodes.map(n => ({ target: n.target.join(' '), ratio: n.any[0]?.data?.contrastRatio, fg: n.any[0]?.data?.fgColor, bg: n.any[0]?.data?.bgColor, size: n.any[0]?.data?.fontSize })))
      const minRatio = nodes.length ? Math.min(...nodes.map(n => n.ratio || 99)) : null
      rec({ id: `T08-contrast:${scheme}:${route}`, kind: 'assert', expected: 0, failingNodes: nodes.length, minRatio, examples: nodes.slice(0, 4), pass: nodes.length === 0 })
    }
    await ctx.close()
  }
  // Focus indicator on buttons after keyboard navigation (light scheme, Settings)
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'nl-NL', serviceWorkers: 'block', reducedMotion: 'reduce' })
  await ctx.addInitScript(s => { if (!localStorage.getItem('pw_profile')) for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)) }, seed)
  const page = await ctx.newPage()
  await page.goto(BASE + '#/settings'); await page.waitForTimeout(500)
  const stops = []
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab'); await page.waitForTimeout(200)
    stops.push(await page.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return { tag: e.tagName, text: (e.getAttribute('aria-label') || e.textContent || e.placeholder || '').trim().slice(0, 28), outline: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`, shadow: s.boxShadow !== 'none' } }))
  }
  const noInd = stops.filter(s => s.tag === 'BUTTON' && s.outline.startsWith('none') && !s.shadow).length
  rec({ id: 'T08-kbd-02', kind: 'assert', desc: 'First 12 Tab stops on Settings: buttons show an outline or shadow focus indicator (inputs use .input-row:focus-within border, not measured here)', stops, expected: 0, buttonsWithoutIndicator: noInd, pass: noInd === 0 })
  await page.goto(BASE + '#/onboarding')
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('pw_settings')); s.onboardingDone = false; localStorage.setItem('pw_settings', JSON.stringify(s)) })
  await page.goto(BASE + '#/onboarding'); await page.waitForTimeout(500)
  const anim = await page.evaluate(() => [...document.querySelectorAll('*')].filter(e => getComputedStyle(e).animationName !== 'none').map(e => e.className).slice(0, 8))
  rec({ id: 'T08-motion', kind: 'assert', desc: 'No elements animate under prefers-reduced-motion: reduce (onboarding) — WCAG 2.3.3 (AAA) / good practice', expected: [], animating: anim, pass: anim.length === 0 })
  const meta = await page.evaluate(() => document.querySelector('meta[name=viewport]').content)
  rec({ id: 'T08-zoom', kind: 'assert', desc: 'Viewport meta does not block pinch-zoom (static check)', viewport: meta, expected: 'not blocked', pass: !/user-scalable=no|maximum-scale=1/.test(meta) })
  await browser.close()
  const failed = all.filter(r => r.kind === 'assert' && !r.pass); const s = { summary: true, assertions: all.filter(r => r.kind === 'assert').length, failed: failed.length, failedIds: failed.map(r => r.id) }
  log.write(JSON.stringify(s) + '\n'); log.end(); console.log(JSON.stringify(s)); process.exitCode = failed.length ? 1 : 0
})().catch(e => { console.log(JSON.stringify({ harnessError: String(e.stack) })); process.exit(2) })
