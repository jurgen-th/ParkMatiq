// T07-15: receipt basis for a session started outside paid hours that runs into them.
// Same prerequisites/safety as e2e.cjs. node e2e_receipt_evening.cjs <outdir>
// Exit: 0 pass, 1 assertion failure, 2 harness error. Not a tariff-harness case (F021 is receipt presentation).
const { chromium } = require('playwright')
const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process')
const BASE = 'http://127.0.0.1:4173/'; const OUT = path.resolve(process.argv[2])
const seed = { pw_profile: { name: 'Test Bestuurder', plate: 'ZZ999Z' }, pw_settings: { onboardingDone: true, location: true } }
;(async () => {
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] })
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'nl-NL', timezoneId: 'Europe/Amsterdam', serviceWorkers: 'block', acceptDownloads: true, geolocation: { latitude: 51.92277, longitude: 4.49407, accuracy: 5 }, permissions: ['geolocation'] })
  await ctx.addInitScript(s => { if (!localStorage.getItem('pw_profile')) for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)) }, seed)
  const page = await ctx.newPage()
  await page.clock.install({ time: new Date('2026-11-30T23:15:00+01:00') }) // Mon 23:15, Zone 10 free after 23:00
  await page.goto(BASE); await page.locator('.start-hint').first().waitFor({ timeout: 15000 })
  const hint = await page.locator('.start-hint').first().innerText()
  await page.getByRole('button', { name: 'Start parkeren' }).click(); await page.waitForURL(/#\/session/)
  await page.clock.fastForward('10:30:00') // → Tue 09:45, 45 paid minutes
  await page.waitForTimeout(1000)
  await page.getByRole('button', { name: 'Stop parkeren' }).click(); await page.waitForURL(/#\/summary/)
  const amount = await page.locator('.summary-amount').innerText()
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Download bewijs/ }).click()])
  const p = path.join(OUT, 'E015-receipt-evening.pdf'); await dl.saveAs(p)
  const txt = execFileSync('pdftotext', ['-layout', p, '-']).toString(); fs.writeFileSync(path.join(OUT, 'E015-receipt-evening.txt'), txt)
  const line = (txt.match(/Tarief\s+(.*)/) || [])[1]
  const r = { id: 'T07-15', kind: 'assert', desc: 'Start Mon 23:15 (free), stop Tue 09:45 (45 paid min at €6.42/h)', startHint: hint, expectedAmount: '€4,82', amount, receiptTariffLine: line, expectedTariffLine: 'shows €6,42/uur', pass: /6,42/.test(line || '') }
  fs.writeFileSync(path.join(OUT, 'E015-receipt-evening.jsonl'), JSON.stringify({ t: new Date().toISOString(), ...r }) + '\n'); console.log(JSON.stringify(r))
  await browser.close(); process.exitCode = r.pass ? 0 : 1
})().catch(e => { console.log(JSON.stringify({ harnessError: String(e.stack) })); process.exit(2) })
