// Builds reports/ParkMatiq-AUD-001-Partner-Briefing.pptx (editable, 16:9).
// Counts are read from reports/FINDINGS.csv and COVERAGE.csv so the deck cannot drift
// from the technical source. Run from docs/audits/AUD-001:
//   NODE_PATH=<dir with pptxgenjs, react-icons, react, react-dom, sharp> node reports/source/build_deck.cjs
const fs = require('fs'); const path = require('path')
const pptxgen = require('pptxgenjs')
const React = require('react'); const { renderToStaticMarkup } = require('react-dom/server')
const sharp = require('sharp')
const md = require('react-icons/md')
const { applyTheme } = require(process.env.APPLY_THEME)

const A = path.resolve(__dirname, '..', '..')
const csv = f => { const [h, ...r] = fs.readFileSync(path.join(A, f), 'utf8').trim().split(/\r?\n/).map(l => l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).slice(0, -1).map(c => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"'))); return r.map(x => Object.fromEntries(h.map((k, i) => [k, x[i]]))) }
const F = csv('reports/FINDINGS.csv'); const COV = csv('COVERAGE.csv')
const sevCount = s => F.filter(f => f.severity === s).length
const REL = ['demo', 'public', 'account', 'native', 'paid']
const gateB = r => F.filter(f => f['gate_' + r].startsWith('B')).map(f => f.id.replace('AUD-001-', ''))
const gateR = r => F.filter(f => f['gate_' + r].startsWith('R')).length
const ecl = k => F.filter(f => f.evidence_class === k).length
const blockers = gateB('public').length
const cov = s => COV.filter(c => c.status === s).length

const THEME = { name: 'ParkMatiq Audit', headFontFace: 'Calibri', bodyFontFace: 'Calibri',
  colors: { dk1: '0B1F3A', lt1: 'FFFFFF', dk2: '002D72', lt2: 'EEF2F8', accent1: 'F7D117', accent2: 'B42318', accent3: '1E7B34', accent4: 'A15C07', accent5: '4A5B78', accent6: '8A98B0', hlink: '002D72', folHlink: '4A5B78' } }
const HEX = THEME.colors
const pres = new pptxgen(); pres.layout = 'LAYOUT_WIDE'; pres.theme = { headFontFace: 'Calibri', bodyFontFace: 'Calibri' }
pres.title = 'ParkMatiq AUD-001 Partner Briefing'; pres.author = 'AUD-001 (Claude Code)'; pres.subject = 'Audit of ParkMatiq at code version 0c905ef (edition 2)'
const C = pres.SchemeColor
const W = 13.333
const FOOT = 'ParkMatiq · AUD-001 edition 2 · code version 0c905ef · 7 Dec 2026 · independent review pending'

pres.defineSlideMaster({ title: 'DARK', background: { color: HEX.dk2 },
  objects: [{ placeholder: { options: { name: 'title', type: 'title', x: 0.7, y: 2.1, w: 8.2, h: 1.9, fontSize: 44, bold: true, color: C.background1, valign: 'bottom', align: 'left', margin: 0 }, text: '' } },
            { placeholder: { options: { name: 'body', type: 'body', x: 0.7, y: 4.2, w: 8.2, h: 1.4, fontSize: 20, color: C.background2, valign: 'top', align: 'left', margin: 0 }, text: '' } }] })
pres.defineSlideMaster({ title: 'CONTENT', background: { color: HEX.lt1 },
  objects: [{ placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.35, w: 12.1, h: 0.95, fontSize: 36, bold: true, color: C.text2, valign: 'middle', align: 'left', margin: 0 }, text: '' } },
            { text: { text: FOOT, options: { x: 0.6, y: 7.0, w: 10.5, h: 0.3, fontSize: 10, color: C.accent5, margin: 0 } } }],
  slideNumber: { x: 12.2, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: HEX.accent5, align: 'right' } })

async function icon(Comp, color, size = 256) {
  const svg = renderToStaticMarkup(React.createElement(Comp, { color: '#' + color, size }))
  const png = await sharp(Buffer.from(svg)).png().toBuffer(); return 'image/png;base64,' + png.toString('base64')
}
const shadow = () => ({ type: 'outer', color: '0B1F3A', opacity: 0.12, blur: 6, offset: 2, angle: 90 })
function card(s, x, y, w, h, fill, name) { s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: fill }, rectRadius: 0.12, shadow: shadow(), objectName: name }) }
async function iconCircle(s, Comp, x, y, d, fill, fg, name) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: fill }, objectName: name + ' circle' })
  s.addImage({ data: await icon(Comp, fg), x: x + d * 0.22, y: y + d * 0.22, w: d * 0.56, h: d * 0.56, altText: name, objectName: name })
}
const T = (s, text, o) => s.addText(text, { isTextBox: true, margin: 0, fontFace: 'Calibri', ...o })

;(async () => {
  // 1 — Title
  pres.addSection({ title: 'Introduction' })
  let s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'Introduction' })
  s.addText('ParkMatiq audit: is the app ready for the public?', { placeholder: 'title' })
  s.addText('Partner briefing · 7 December 2026\nCode version 0c905ef · nothing has been changed or fixed', { placeholder: 'body' })
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.7, y: 2.0, w: 2.9, h: 2.9, fill: { color: C.accent1 }, line: { color: HEX.lt1, width: 6 }, rectRadius: 0.35, objectName: 'Parking sign motif' })
  T(s, 'P', { x: 9.7, y: 2.0, w: 2.9, h: 2.9, fontSize: 150, bold: true, color: C.text2, align: 'center', valign: 'middle' })
  T(s, 'Edition 2 · full re-audit of the current app', { x: 0.7, y: 6.6, w: 8, h: 0.4, fontSize: 14, color: C.accent1 })
  s.addNotes('This briefing summarises edition 2 of the technical audit of ParkMatiq: a full re-audit of the app as it is now, code version 0c905ef on the main branch (7 December 2026). It replaces the earlier edition, which covered an older version; finding numbers are new. The audit only examined and tested on a local copy with invented data; it changed nothing. An independent review is pending, and any fixes need your approval. Source: reports/TECHNICAL-REPORT.md.')

  // 2 — What we checked
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Introduction' })
  s.addText('What we checked', { placeholder: 'title' })
  const stats = [[String(COV.length), 'checks in 16 areas', C.text2], [String(cov('verified')), 'with evidence', C.accent3], [String(cov('partial')), 'partial', C.accent4], [String(cov('blocked')), 'blocked', C.accent2]]
  stats.forEach(([n, l, col], i) => { const x = 0.6 + i * 3.08; card(s, x, 1.7, 2.8, 2.2, HEX.lt2, 'Stat ' + l); T(s, n, { x, y: 1.85, w: 2.8, h: 1.2, fontSize: 60, bold: true, color: col, align: 'center' }); T(s, l, { x: x + 0.15, y: 3.05, w: 2.5, h: 0.6, fontSize: 16, color: C.text1, align: 'center' }) })
  const scope = [[md.MdCode, 'App code', true], [md.MdScience, 'Local tests', true], [md.MdCloudOff, 'Live site', false], [md.MdPhoneIphone, 'Phones', false]]
  for (const [i, [ic, l, ok]] of scope.entries()) { const x = 0.9 + i * 3.08; await iconCircle(s, ic, x, 4.55, 0.9, ok ? HEX.accent3 : HEX.accent2, HEX.lt1, l); T(s, l + (ok ? ': tested' : ': not tested'), { x: x + 1.05, y: 4.75, w: 1.95, h: 0.5, fontSize: 16, bold: true, color: C.text1 }) }
  T(s, 'Synthetic test data only', { x: 0.6, y: 5.95, w: 12, h: 0.45, fontSize: 16, color: C.accent5 })
  s.addNotes(`We expanded the 15 required audit areas, plus a 16th area for the new presentation version and developer tools, into ${COV.length} specific checks. ${cov('verified')} were answered with evidence such as test runs or code review, ${cov('partial')} only partly, and ${cov('blocked')} could not be done because we had no access to a live Supabase test project, the live website, real phones, provider contracts, a screen reader or non-Chrome browsers. All tests used invented drivers, plates and places. Source: COVERAGE.csv, ACCESS.md.`)

  // 3 — Driver journey
  pres.addSection({ title: 'The app' })
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'The app' })
  s.addText('Where the driver journey can go wrong', { placeholder: 'title' })
  const steps = [[md.MdMap, 'Find spot'], [md.MdEuro, 'See price'], [md.MdPlayArrow, 'Start'], [md.MdStop, 'Stop'], [md.MdReceipt, 'Receipt'], [md.MdHistory, 'History']]
  for (const [i, [ic, l]] of steps.entries()) { const x = 0.6 + i * 2.05; await iconCircle(s, ic, x + 0.35, 1.75, 1.1, HEX.dk2, HEX.accent1, l); T(s, l, { x, y: 2.95, w: 1.8, h: 0.4, fontSize: 18, bold: true, color: C.text1, align: 'center' }); if (i < 5) s.addShape(pres.shapes.LINE, { x: x + 1.55, y: 2.3, w: 0.55, h: 0, line: { color: HEX.accent6, width: 2, endArrowType: 'triangle' }, objectName: 'arrow ' + i }) }
  const risks = [[0, 'Demo link overwrites data', 'F002'], [1, '"Free" may be a guess', 'F005 · F003'], [2.5, 'Sessions lost or revived', 'F004 · F011'], [4, 'Looks paid, is not', 'F001'], [5, 'Wrong savings', 'F010']]
  for (const [pos, txt, ids] of risks) { const x = 0.6 + pos * 2.05; card(s, x, 3.75, 1.8, 1.9, 'FBEAE8', 'Risk ' + txt); await iconCircle(s, md.MdWarning, x + 0.6, 3.9, 0.6, HEX.accent2, HEX.lt1, 'warning'); T(s, txt, { x: x + 0.1, y: 4.6, w: 1.6, h: 0.7, fontSize: 15, bold: true, color: C.text1, align: 'center', valign: 'top' }); T(s, ids, { x: x + 0.1, y: 5.3, w: 1.6, h: 0.3, fontSize: 12, color: C.accent2, align: 'center' }) }
  s.addNotes('This is the everyday path of a driver. Red cards show where the audit found the most serious problems. Before anything else: if the driver opens the published presentation version (/demo/) on the same phone, it overwrites their real data (F002). At "See price" the app can call a spot free when its data is missing (F005) or apply a resident permit in the wrong city (F003). Starting and stopping can go wrong when the phone was offline and accounts are used — shown against a simulated database (F004) — or sessions can be lost on the phone (F011). The receipt and the new bookkeeping export look like proof of payment although nothing was paid (F001). The history screen can show negative "savings" (F010).')

  // 4 — Architecture
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'The app' })
  s.addText('How the app is built', { placeholder: 'title' })
  card(s, 0.8, 1.5, 4.2, 4.85, HEX.dk2, 'Phone')
  await iconCircle(s, md.MdPhoneIphone, 2.45, 1.8, 0.9, HEX.accent1, HEX.dk2, 'phone icon')
  T(s, "Driver's phone", { x: 0.9, y: 2.85, w: 4.0, h: 0.5, fontSize: 22, bold: true, color: C.background1, align: 'center' })
  T(s, [{ text: 'App + history stored on the phone', options: { breakLine: true } }, { text: 'Parking prices: copy of RDW data, August 2026' }], { x: 1.1, y: 3.55, w: 3.6, h: 1.8, fontSize: 16, color: C.background1, paraSpaceAfter: 10, valign: 'top' })
  const ext = [[1.5, md.MdPeople, 'Accounts and sync', 'Supabase (optional)', HEX.lt2, HEX.dk2, false], [2.75, md.MdTravelExplore, 'Maps, search, EV points', 'Esri · PDOK · OpenStreetMap · OCM', HEX.lt2, HEX.dk2, false], [4.0, md.MdScience, 'Presentation version /demo/', 'SAME ADDRESS, SHARED STORAGE', 'FBEAE8', HEX.accent2, true], [5.25, md.MdCreditCardOff, 'Payment to municipality', 'MISSING', 'FBEAE8', HEX.accent2, true]]
  for (const [y, ic, a, b, fill, col, bad] of ext) { card(s, 7.3, y, 5.2, 1.1, fill, a); await iconCircle(s, ic, 7.45, y + 0.17, 0.76, col, HEX.lt1, a); T(s, a, { x: 8.4, y: y + 0.1, w: 4.0, h: 0.5, fontSize: 18, bold: true, color: C.text1 }); T(s, b, { x: 8.4, y: y + 0.58, w: 4.0, h: 0.4, fontSize: 14, bold: bad, color: bad ? C.accent2 : C.accent5 }); s.addShape(pres.shapes.LINE, { x: 5.05, y: y + 0.55, w: 2.2, h: 0, line: { color: bad ? HEX.accent2 : HEX.accent6, width: 2, dashType: bad ? 'dash' : 'solid' }, objectName: 'link ' + a }) }
  s.addNotes('ParkMatiq has no server of its own. The app runs on the phone and keeps its history there. If accounts are switched on, it copies data to Supabase so a second device can see it. Prices come from a copy of national RDW open data made on 2 August 2026, bundled into the app. Maps now come from Esri, address search from PDOK and then OpenStreetMap Nominatim, charge points from Open Charge Map; the in-app privacy page still names the old map provider and only Nominatim (F015). New since the last audit: a presentation version with invented data and developer tools is published at /demo/ on the same web address as the app, so on one phone both share the same storage (F002, F006). There is no payment connection to any municipality or licensed parking provider (F001). Sources: phases/P01.md, AUD-001-E007, E012, E019, F026.')

  // 5 — Strengths (scoped to what was exercised)
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'The app' })
  s.addText('What already works, within what we tested', { placeholder: 'title' })
  const good = [[md.MdTimer, 'Prices right on Dutch time', 'tested cases, phone on NL time'], [md.MdRestartAlt, 'Sessions survive restarts', 'tested in Chrome only'], [md.MdVerifiedUser, 'Real app has no dev tools', 'the separate /demo/ build does'], [md.MdDirectionsCar, 'Parking prompts as described', 'simulated journeys, app open']]
  for (const [i, [ic, a, b]] of good.entries()) { const x = 0.6 + (i % 2) * 6.15, y = 1.6 + Math.floor(i / 2) * 2.3; card(s, x, y, 5.95, 2.0, 'E8F3EA', a); await iconCircle(s, ic, x + 0.3, y + 0.47, 1.05, HEX.accent3, HEX.lt1, a); T(s, a, { x: x + 1.6, y: y + 0.4, w: 4.2, h: 0.65, fontSize: 21, bold: true, color: C.text1 }); T(s, b, { x: x + 1.6, y: y + 1.05, w: 4.2, h: 0.5, fontSize: 16, color: C.accent5 }) }
  T(s, 'Not covered: other time zones (F007), Oss data (F008), "free" where data is missing (F005)', { x: 0.6, y: 6.35, w: 12, h: 0.4, fontSize: 14, color: C.text1 })
  s.addNotes('Strengths, each limited to what was actually exercised. (1) With the phone set to Dutch time, the per-minute engine produced the expected amount in every tested case: minute boundaries, midnight, New Year and both clock changes (17 of 17, AUD-001-E006). Not on phones set to other time zones (F007) or for two Oss zones with duplicated data (F008). (2) A running session keeps its start time, price basis and cost after a reload, after reopening offline and through an app update; old sessions keep their tariff when price data changes; tested in Chrome on a local copy (E011, E013). (3) The real app contains no developer button, invented history, fake location or fake notifications (E018, E011 T07-24); the problem is the separately published presentation version (F002, F006). (4) On simulated car journeys the parking prompts appeared exactly as described: once after parking, never when the driver chose "never ask", not from a phone lying still or from walking, and once to stop when driving with a session (E017). Also: failed price download or refused location gives "unknown", never "free" (E011); repository database rules keep users apart, live database not tested (E010).')

  // 6 — Four high risks
  pres.addSection({ title: 'Risks' })
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Risks' })
  s.addText('Five serious risks block a public launch', { placeholder: 'title' })
  const high = F.filter(f => f.severity === 'High')
  const plain = { 'AUD-001-F001': [md.MdCreditCardOff, 'Looks paid, is not', 'Receipt and export', 'confirmed'], 'AUD-001-F002': [md.MdScience, 'Demo link overwrites real data', 'Same web address', 'confirmed'], 'AUD-001-F003': [md.MdBadge, 'Permit used in wrong city', 'Shown as free', 'confirmed'], 'AUD-001-F004': [md.MdSyncProblem, 'Sync revives or deletes sessions', 'After offline use', 'in simulation'], 'AUD-001-F005': [md.MdHelp, '"Free" where data is missing', 'Risk of fines', 'probable'] }
  for (const [i, f] of high.entries()) { const [ic, a, b, c] = plain[f.id]; const x = (i < 3 ? 0.6 : 2.65) + (i % 3) * 4.1, y = 1.55 + Math.floor(i / 3) * 2.6; card(s, x, y, 3.9, 2.35, 'FBEAE8', a); await iconCircle(s, ic, x + 0.25, y + 0.3, 0.85, HEX.accent2, HEX.lt1, a); T(s, a, { x: x + 1.3, y: y + 0.22, w: 2.45, h: 1.0, fontSize: 18, bold: true, color: C.text1, valign: 'top' }); T(s, b, { x: x + 0.3, y: y + 1.3, w: 3.4, h: 0.45, fontSize: 16, color: C.text1 }); T(s, `${f.id.replace('AUD-001-', '')} · ${c}`, { x: x + 0.3, y: y + 1.8, w: 3.4, h: 0.4, fontSize: 14, bold: true, color: C.accent2 }) }
  s.addNotes('These five High findings block a public launch. F001: the receipt says "Parkeerbewijs" and "per minuut afgerekend", the new bookkeeping export lists each stay as a parking expense, and set-up still shows a sample card; nothing is paid and none of these say so (E011 T07-05, T07-23). F002: the presentation version at /demo/ shares the phone\'s storage with the real app; opening it deleted a running session, replaced profile and settings and added 18 invented stays, and with accounts on these were uploaded in our simulation (E012, E009 S9) — next slide. F003: a permit for zone "C" in one municipality makes zone "C" elsewhere free: 465 cases across 147 municipality pairs (E008). F004: with accounts, a session stopped offline comes back and one started offline is deleted; shown with a simulated database, to be confirmed on a real one (E009). F005: where the app has no data it can say "Gratis parkeren hier"; special-day tariffs are ignored; national data completeness unverified, so confidence is probable.')

  // 7 — Evidence: looks paid
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Risks' })
  s.addText('Example: drivers can think they have paid', { placeholder: 'title' })
  s.addImage({ path: path.join(A, 'reports/source/screens/onboarding-payment-demo.png'), x: 0.9, y: 1.5, w: 2.45, h: 5.3, altText: 'App onboarding screen showing a payment card ending 4291 with the text that a payment method lets ParkMatiq pay the meter directly', objectName: 'Onboarding screenshot' })
  s.addImage({ path: path.join(A, 'reports/source/screens/receipt-top.png'), x: 4.0, y: 1.5, w: 4.6, h: 3.84, altText: 'Generated PDF titled Parkeerbewijs showing Totaalbedrag 3,21 euro and tariff per minuut afgerekend for a synthetic session', objectName: 'Receipt screenshot' })
  const call = [[1.5, 'Sample card "●●●● 4291"'], [2.65, '"Parkeerbewijs" + "Totaalbedrag"'], [3.8, 'Bookkeeping export: no "not paid"'], [4.95, 'No municipality was paid']]
  for (const [y, t] of call) { card(s, 9.1, y, 3.6, 0.95, 'FBEAE8', t); T(s, t, { x: 9.3, y, w: 3.3, h: 0.95, fontSize: 17, bold: true, color: C.text1, valign: 'middle' }) }
  T(s, 'Synthetic test driver and plate', { x: 4.0, y: 5.5, w: 4.6, h: 0.35, fontSize: 12, color: C.accent5 })
  s.addNotes('Left: set-up shows a sample payment card "●●●● 4291" next to the text that a payment method lets ParkMatiq pay; a small note says it is a demo. Right: the PDF the app produces after a 30-minute test session, titled "Parkeerbewijs" with "Totaalbedrag €3,21" and "per minuut afgerekend". New in this version: a monthly CSV for bookkeeping lists each stay as "Parkeren Zone 10 (plate)" with an amount, again without saying nothing was paid. No money goes anywhere. Finding AUD-001-F001, evidence AUD-001-E011 (T07-05, T07-23) and E024. All data shown is synthetic.')

  // 8 — Evidence: permit in two cities
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Risks' })
  s.addText('Example: the demo link overwrites real data', { placeholder: 'title' })
  const shots = [['demo-before-real-session.png', '1  Real app: session running', 'Real app with a running parking session for synthetic plate ZZ-999-Z in Zone 10'], ['demo-dev-panel.png', '2  Same phone opens /demo/', 'Presentation version at /demo/ with the developer panel open: speed slider, Parkeer, Rijd, Snelweg buttons, demo tempo, Maand opnieuw vullen and Alles wissen'], ['demo-after-real-history.png', '3  Real app afterwards', 'Real app history now listing invented sessions with the demo plate G-123-BB; the running session is gone']]
  for (const [i, [f, l, alt]] of shots.entries()) { const x = 0.6 + i * 2.85; s.addImage({ path: path.join(A, 'reports/source/screens', f), x, y: 1.45, w: 2.2, h: 4.76, altText: alt, objectName: l }); T(s, l, { x: x - 0.1, y: 6.28, w: 2.6, h: 0.4, fontSize: 13, bold: true, color: C.text1 }); if (i < 2) s.addShape(pres.shapes.LINE, { x: x + 2.27, y: 3.8, w: 0.5, h: 0, line: { color: HEX.accent6, width: 2, endArrowType: 'triangle' }, objectName: 'arrow ' + i }) }
  const hits = [[1.45, 'Running session deleted'], [2.55, 'Name, plate, settings replaced'], [3.65, '18 invented stays added'], [4.75, 'Public DEV panel: fake driving, wipe all']]
  for (const [y, t] of hits) { card(s, 9.2, y, 3.5, 0.9, 'FBEAE8', t); T(s, t, { x: 9.4, y, w: 3.2, h: 0.9, fontSize: 16, bold: true, color: C.text1, valign: 'middle' }) }
  T(s, 'F002 · F006 · local copy of the published site', { x: 9.2, y: 5.85, w: 3.5, h: 0.4, fontSize: 13, bold: true, color: C.accent2 })
  s.addNotes('Every update of the website also publishes a presentation version of the app at /ParkMatiq/demo/, next to the real app at /ParkMatiq/. Browsers keep one storage per web address, and both versions use the same storage names. We rebuilt this layout on a local test server. (1) A test driver starts a session in the real app. (2) The same phone opens /demo/: it shows a developer panel anyone can open, with a speed slider that fakes driving, shortened waiting times, "refill the month" and "wipe everything". (3) Back in the real app the running session is gone, the name, plate and a €17.50 daily maximum come from the demo, and 18 invented stays appear. Using "wipe everything" deleted a driver\'s real history (E012 T12-01..04). With accounts on, the invented stays were uploaded to the driver\'s account in our simulated database (E009 S9). On a phone with the app installed the first visit to /demo/ was blank until reloaded (T12-05). The real app itself contains none of these tools, but still shows "Tarieven indicatief · demo" (F006). Whether accounts are on for the live site was not visible to us. Screens use synthetic data only.')

  // 9 — Findings overview chart
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Risks' })
  s.addText(`${F.length} findings: how sure we are`, { placeholder: 'title' })
  s.addChart(pres.charts.BAR, [{ name: 'Findings', labels: ['High', 'Medium', 'Low', 'Info'], values: ['High', 'Medium', 'Low', 'Informational'].map(sevCount) }], { x: 0.6, y: 1.5, w: 6.6, h: 5.2, barDir: 'col', chartColors: [HEX.accent2, HEX.accent4, HEX.accent5, HEX.accent6], showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 20, dataLabelColor: HEX.dk1, dataLabelFontFace: '+mn-lt', catAxisLabelFontSize: 18, catAxisLabelColor: HEX.dk1, catAxisLabelFontFace: '+mn-lt', valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, showLegend: false, showTitle: true, title: 'Findings by severity', titleFontSize: 18, titleColor: HEX.dk1, titleFontFace: '+mn-lt', objectName: 'Severity chart', altText: `Bar chart of findings by severity: High ${sevCount('High')}, Medium ${sevCount('Medium')}, Low ${sevCount('Low')}, Informational ${sevCount('Informational')}` })
  const ev = [[String(ecl('exec')), 'shown by tests on the app', C.accent3], [String(ecl('sim')), 'shown with a simulated database', C.accent4], [String(ecl('tool') + ecl('static')), 'found by tools or code reading', C.text2], [String(ecl('external')), 'from outside sources only', C.accent5]]
  ev.forEach(([n, l, col], i) => { const y = 1.55 + i * 1.3; card(s, 7.8, y, 4.9, 1.1, HEX.lt2, l); T(s, n, { x: 7.95, y, w: 1.1, h: 1.1, fontSize: 36, bold: true, color: col, align: 'center', valign: 'middle' }); T(s, l, { x: 9.1, y, w: 3.5, h: 1.1, fontSize: 17, color: C.text1, valign: 'middle' }) })
  s.addNotes(`Of ${F.length} findings, ${sevCount('High')} are High, ${sevCount('Medium')} Medium, ${sevCount('Low')} Low and ${sevCount('Informational')} Informational. Counting rule: each finding is counted once, under the strongest evidence that shows the behaviour. ${ecl('exec')} were shown by tests run against the app itself; ${ecl('sim')} (F004) by a test against a simulated online database; ${ecl('tool')} by tool output or build inspection (dependency scanner, build output); ${ecl('static')} only by reading the code and configuration; ${ecl('external')} (F026) only from outside sources. "Confirmed" confidence is not the same as "shown by a test": some findings are confirmed by the code itself. How many findings block a release depends on the release type — see the release-gate slide. Source: reports/FINDINGS.csv, TECHNICAL-REPORT.md section 6.`)

  // 10 — Coverage chart
  pres.addSection({ title: 'Coverage and plan' })
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Coverage and plan' })
  s.addText('What we could not test yet', { placeholder: 'title' })
  const doms = ['D01', 'D02', 'D03', 'D04', 'D05', 'D06', 'D07', 'D08', 'D09', 'D10', 'D11', 'D12', 'D13', 'D14', 'D15', 'D16']
  const names = ['Journeys', 'Architecture', 'Money and time', 'Zone data', 'Sync', 'Login', 'Database', 'Security', 'Privacy', 'Accessibility', 'Offline', 'Native app', 'Speed', 'Testing', 'Operations', 'Demo tooling']
  const by = st => doms.map(d => COV.filter(c => c.domain_id === d && c.status === st).length)
  s.addChart(pres.charts.BAR, [{ name: 'Verified', labels: names, values: by('verified') }, { name: 'Partial', labels: names, values: by('partial') }, { name: 'Blocked', labels: names, values: by('blocked') }],
    { x: 0.6, y: 1.4, w: 8.4, h: 5.5, barDir: 'bar', barGrouping: 'stacked', chartColors: [HEX.accent3, HEX.accent4, HEX.accent2], showValue: true, dataLabelPosition: 'ctr', dataLabelColor: HEX.lt1, dataLabelFontSize: 12, dataLabelFormatCode: '0;;;', dataLabelFontFace: '+mn-lt', catAxisLabelFontSize: 14, catAxisLabelColor: HEX.dk1, catAxisLabelFontFace: '+mn-lt', catAxisOrientation: 'maxMin', valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, showLegend: true, legendPos: 't', legendFontSize: 14, legendFontFace: '+mn-lt', objectName: 'Coverage chart', altText: 'Stacked bar chart of checks per audit area: verified, partial and blocked' })
  const need = [[md.MdCloud, 'Test database'], [md.MdLanguage, 'Live website'], [md.MdPhoneAndroid, 'Real phones'], [md.MdGavel, 'Provider terms']]
  for (const [i, [ic, l]] of need.entries()) { const y = 1.6 + i * 1.3; await iconCircle(s, ic, 9.5, y, 0.95, HEX.dk2, HEX.accent1, l); T(s, l, { x: 10.6, y: y + 0.2, w: 2.2, h: 0.6, fontSize: 18, bold: true, color: C.text1 }) }
  s.addNotes(`Green checks were answered with evidence, orange only partly, red were blocked. The native app area is mostly blocked because no Android or iOS build tools or phones were available. Login and database checks need a disposable Supabase test project with two synthetic accounts. The live website was not opened, so whether accounts are switched on there and what /demo/ serves today are open. Provider terms for maps, search and charge points were not read. The new Demo tooling area is fully verified on a local copy of the published layout. Totals: ${cov('verified')} verified, ${cov('partial')} partial, ${cov('blocked')} blocked. Source: COVERAGE.csv and ACCESS.md (A03, A04, A05, A07).`)

  // 11 — Roadmap (themes; full register in notes and REMEDIATION-BACKLOG.csv)
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Coverage and plan' })
  s.addText('Proposed order of fixes', { placeholder: 'title' })
  const themes = [['P0', 'Before any public use', 'Payment wording, demo off the app address, permits, sync, privacy page, tests', HEX.accent2, md.MdPriorityHigh], ['P1', 'Before a wider launch', 'Dutch time, data checks, data loss, apps, retention', HEX.accent4, md.MdTrendingUp], ['P2', 'Quality', 'Accessibility, export, speed, providers', HEX.accent5, md.MdTune], ['P3', 'Polish', 'Security policy, login, docs, receipts', HEX.accent6, md.MdBrush]]
  for (const [i, [p, h, d, col, ic]] of themes.entries()) { const x = 0.6 + i * 3.08; card(s, x, 1.6, 2.85, 3.9, HEX.lt2, p); await iconCircle(s, ic, x + 0.9, 1.85, 1.05, col, HEX.lt1, p); T(s, p, { x, y: 3.0, w: 2.85, h: 0.55, fontSize: 26, bold: true, color: C.text1, align: 'center' }); T(s, h, { x: x + 0.15, y: 3.55, w: 2.55, h: 0.8, fontSize: 18, bold: true, color: C.text1, align: 'center' }); T(s, d, { x: x + 0.2, y: 4.4, w: 2.45, h: 1.0, fontSize: 16, color: C.text1, align: 'center', valign: 'top' }) }
  T(s, 'Proposals only — nothing approved or started', { x: 0.6, y: 5.8, w: 12, h: 0.35, fontSize: 14, color: C.accent5 })
  const BL = csv('reports/REMEDIATION-BACKLOG.csv'); const byP = p => BL.filter(b => b.priority === p).map(b => `${b.finding_id.replace('AUD-001-', '')} ${F.find(f => f.id === b.finding_id).title}`).join('; ')
  s.addNotes(`Proposed, not approved; nothing has been implemented. Full register by priority — P0: ${byP('P0')}. P1: ${byP('P1')}. P2: ${byP('P2')}. P3: ${byP('P3')}. Each item has an acceptance test with fixture, exact assertions, controls and any live or device checks in reports/REMEDIATION-BACKLOG.csv. F009 (day maximum) and F025 (rounding, session length) need your decision before a fix can be chosen. No cost or date estimates are given.`)

  // 12 — Release gates
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Coverage and plan' })
  s.addText('Release gates', { placeholder: 'title' })
  const also = { demo: 'Briefed testers; no /demo/ on their own phones', public: 'Demo moved off; legal privacy review', account: 'Real test-database checks', native: 'Real phone tests', paid: 'Payment partner, legal review, rounding rules' }
  const relNames = { demo: 'Closed demo', public: 'Public, no accounts', account: 'With accounts', native: 'App stores', paid: 'Paid parking' }
  REL.forEach((r, i) => { const y = 1.5 + i * 1.04; const nb = gateB(r).length; card(s, 0.6, y, 12.1, 0.88, HEX.lt2, relNames[r]); T(s, relNames[r], { x: 0.85, y, w: 3.2, h: 0.88, fontSize: 20, bold: true, color: C.text1, valign: 'middle' }); const col = nb ? HEX.accent2 : HEX.accent3; s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 4.1, y: y + 0.14, w: 2.7, h: 0.6, fill: { color: col }, line: { color: col }, rectRadius: 0.3, objectName: 'status ' + r }); T(s, nb ? 'Not ready' : 'With conditions', { x: 4.1, y: y + 0.14, w: 2.7, h: 0.6, fontSize: 17, bold: true, color: C.background1, align: 'center', valign: 'middle' }); T(s, `${nb} blocking`, { x: 7.0, y, w: 1.8, h: 0.88, fontSize: 18, bold: true, color: nb ? C.accent2 : C.accent3, valign: 'middle' }); T(s, '+ ' + also[r], { x: 8.8, y, w: 3.8, h: 0.88, fontSize: 16, color: C.text1, valign: 'middle' }) })
  s.addNotes(`Readiness depends on how the app is released. Blocking findings — closed demo: none (${gateR('demo')} remaining risks need explicit acceptance; testers must be told in writing that nothing is paid and must not open /demo/ in the browser where they use the real app); public without accounts: ${gateB('public').join(', ')}; with accounts: ${gateB('account').join(', ')} plus checks on a real test database; app stores: ${gateB('native').join(', ')} plus tests on real phones; paid parking: ${gateB('paid').join(', ')} plus a licensed payment partner, legal review and rounding and session rules. For a public release the presentation version must also be moved off the app's web address. F007 (time zone) and F008 (data checks) block only the paid service; elsewhere they are remaining risks the product owner (and data owner for F008) must accept or have fixed. F011 (silent data loss) blocks account, app-store and paid releases. The audit accepts no risk on anyone's behalf. Source: TECHNICAL-REPORT.md section 10.`)

  // 13 — Decisions
  pres.addSection({ title: 'Decisions' })
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Decisions' })
  s.addText('Decisions we need from you', { placeholder: 'title' })
  const dec = ['Advice or payment product?', 'A public demo — and where?', 'Wording when data is missing', 'Day maximum: warn, stop or cap?', 'Rounding, session limits, retention', 'Which risks you accept']
  dec.forEach((d, i) => { const x = 0.6 + (i % 2) * 6.15, y = 1.6 + Math.floor(i / 2) * 1.7; card(s, x, y, 5.95, 1.4, HEX.lt2, d); s.addShape(pres.shapes.OVAL, { x: x + 0.25, y: y + 0.3, w: 0.8, h: 0.8, fill: { color: C.accent1 }, line: { color: HEX.accent1 }, objectName: 'number ' + (i + 1) }); T(s, String(i + 1), { x: x + 0.25, y: y + 0.3, w: 0.8, h: 0.8, fontSize: 24, bold: true, color: C.text2, align: 'center', valign: 'middle' }); T(s, d, { x: x + 1.3, y, w: 4.5, h: 1.4, fontSize: 20, bold: true, color: C.text1, valign: 'middle' }) })
  s.addNotes('1: Whether ParkMatiq only advises on price and time or also pays — this drives F001 and the payment route. 2: Whether you want a public demo at all; if so, on a separate web address or only on presenters\' own devices, so it cannot touch real users (F002, F006). 3: What the app may say where it has no data (F005). 4: Whether a personal day maximum warns, stops the session or caps the recorded price (F009) — the audit does not choose. 5: Rounding of amounts and the longest allowed session (F025), and how long exact parking locations are kept, with legal advice (F016). 6: Which remaining risks you accept for the release you choose (release-gate slide). Also needed: a disposable Supabase test project and test phones (ACCESS A03, A04), confirmation whether accounts are on in the live app (A07), provider terms (F026), an operations owner (F018) and an approved loading-time target (F019).')

  // 14 — Next steps
  s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'Decisions' })
  s.addText('Next steps', { placeholder: 'title' })
  s.addText([{ text: '1  Independent review of this audit', options: { breakLine: true } }, { text: '2  Partners decide and accept or reject risks', options: { breakLine: true } }, { text: '3  Approve P0 fixes, then re-test' }], { placeholder: 'body' })
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.7, y: 2.0, w: 2.9, h: 2.9, fill: { color: C.accent1 }, line: { color: HEX.lt1, width: 6 }, rectRadius: 0.35, objectName: 'Parking sign motif' })
  T(s, 'P', { x: 9.7, y: 2.0, w: 2.9, h: 2.9, fontSize: 150, bold: true, color: C.text2, align: 'center', valign: 'middle' })
  s.addNotes('Nothing in the app has been changed. This edition 2 audit now goes to an independent review. After that, partners take the decisions on the previous slide and approve which fixes to start. Each fix has an acceptance test so it can be checked independently afterwards. Full details: reports/TECHNICAL-REPORT.md, reports/REMEDIATION-BACKLOG.csv, reports/HANDOFF.md.')

  const out = path.join(A, 'reports/ParkMatiq-AUD-001-Partner-Briefing.pptx')
  await pres.writeFile({ fileName: out }); await applyTheme(out, THEME); console.log('wrote', out)
})().catch(e => { console.error(e); process.exit(1) })
