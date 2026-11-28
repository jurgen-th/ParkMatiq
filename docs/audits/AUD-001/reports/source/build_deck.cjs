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
const csv = f => { const [h, ...r] = fs.readFileSync(path.join(A, f), 'utf8').trim().split('\n').map(l => l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).slice(0, -1).map(c => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"'))); return r.map(x => Object.fromEntries(h.map((k, i) => [k, x[i]]))) }
const F = csv('reports/FINDINGS.csv'); const COV = csv('COVERAGE.csv')
const sevCount = s => F.filter(f => f.severity === s).length
const blockers = F.filter(f => f.release_blocker === 'yes').length
const cov = s => COV.filter(c => c.status === s).length

const THEME = { name: 'ParkMatiq Audit', headFontFace: 'Calibri', bodyFontFace: 'Calibri',
  colors: { dk1: '0B1F3A', lt1: 'FFFFFF', dk2: '002D72', lt2: 'EEF2F8', accent1: 'F7D117', accent2: 'B42318', accent3: '1E7B34', accent4: 'A15C07', accent5: '4A5B78', accent6: '8A98B0', hlink: '002D72', folHlink: '4A5B78' } }
const HEX = THEME.colors
const pres = new pptxgen(); pres.layout = 'LAYOUT_WIDE'; pres.theme = { headFontFace: 'Calibri', bodyFontFace: 'Calibri' }
pres.title = 'ParkMatiq AUD-001 Partner Briefing'; pres.author = 'AUD-001 (Claude Code)'; pres.subject = 'Audit of ParkMatiq at baseline c49bdea'
const C = pres.SchemeColor
const W = 13.333
const FOOT = 'ParkMatiq · AUD-001 · code version c49bdea · 28 Nov 2026 · independent review pending'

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
  s.addText('ParkMatiq audit: is the app ready for drivers?', { placeholder: 'title' })
  s.addText('Partner briefing · 28 November 2026\nCode version c49bdea · nothing has been changed or fixed', { placeholder: 'body' })
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.7, y: 2.0, w: 2.9, h: 2.9, fill: { color: C.accent1 }, line: { color: HEX.lt1, width: 6 }, rectRadius: 0.35, objectName: 'Parking sign motif' })
  T(s, 'P', { x: 9.7, y: 2.0, w: 2.9, h: 2.9, fontSize: 150, bold: true, color: C.text2, align: 'center', valign: 'middle' })
  T(s, 'Independent quality review: pending', { x: 0.7, y: 6.6, w: 8, h: 0.4, fontSize: 14, color: C.accent1 })
  s.addNotes('This briefing summarises an independent technical audit of the ParkMatiq app as it existed in code version c49bdea (main branch). The audit only examined and tested; it changed nothing. A second, independent quality review of this audit is still pending, and any fixes need your approval. Source: reports/TECHNICAL-REPORT.md.')

  // 2 — What we checked
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Introduction' })
  s.addText('What we checked', { placeholder: 'title' })
  const stats = [[String(COV.length), 'checks in 15 areas', C.text2], [String(cov('verified')), 'with evidence', C.accent3], [String(cov('partial')), 'partial', C.accent4], [String(cov('blocked')), 'blocked', C.accent2]]
  stats.forEach(([n, l, col], i) => { const x = 0.6 + i * 3.08; card(s, x, 1.7, 2.8, 2.2, HEX.lt2, 'Stat ' + l); T(s, n, { x, y: 1.85, w: 2.8, h: 1.2, fontSize: 60, bold: true, color: col, align: 'center' }); T(s, l, { x: x + 0.15, y: 3.05, w: 2.5, h: 0.6, fontSize: 16, color: C.text1, align: 'center' }) })
  const scope = [[md.MdCode, 'App code', true], [md.MdScience, 'Local tests', true], [md.MdCloudOff, 'Live service', false], [md.MdPhoneIphone, 'Phones', false]]
  for (const [i, [ic, l, ok]] of scope.entries()) { const x = 0.9 + i * 3.08; await iconCircle(s, ic, x, 4.55, 0.9, ok ? HEX.accent3 : HEX.accent2, HEX.lt1, l); T(s, l + (ok ? ': tested' : ': not tested'), { x: x + 1.05, y: 4.75, w: 1.95, h: 0.5, fontSize: 16, bold: true, color: C.text1 }) }
  T(s, 'Synthetic test data only', { x: 0.6, y: 5.95, w: 12, h: 0.45, fontSize: 16, color: C.accent5 })
  s.addNotes(`We expanded the 15 required audit areas into ${COV.length} specific checks. ${cov('verified')} were answered with evidence such as test runs or code review, ${cov('partial')} only partly, and ${cov('blocked')} could not be done because we had no access to a live Supabase test project, real phones, provider contracts, a screen reader or non-Chrome browsers. Source: COVERAGE.csv, ACCESS.md.`)

  // 3 — Driver journey
  pres.addSection({ title: 'The app' })
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'The app' })
  s.addText('Where the driver journey can go wrong', { placeholder: 'title' })
  const steps = [[md.MdMap, 'Find spot'], [md.MdEuro, 'See price'], [md.MdPlayArrow, 'Start'], [md.MdStop, 'Stop'], [md.MdReceipt, 'Receipt'], [md.MdHistory, 'History']]
  for (const [i, [ic, l]] of steps.entries()) { const x = 0.6 + i * 2.05; await iconCircle(s, ic, x + 0.35, 1.75, 1.1, HEX.dk2, HEX.accent1, l); T(s, l, { x, y: 2.95, w: 1.8, h: 0.4, fontSize: 18, bold: true, color: C.text1, align: 'center' }); if (i < 5) s.addShape(pres.shapes.LINE, { x: x + 1.55, y: 2.3, w: 0.55, h: 0, line: { color: HEX.accent6, width: 2, endArrowType: 'triangle' }, objectName: 'arrow ' + i }) }
  const risks = [[1, '"Free" may be a guess', 'F004 · F002'], [2.5, 'Sessions lost or revived', 'F003 · F009'], [4, 'Looks paid, is not', 'F001'], [5, 'Wrong savings', 'F008']]
  for (const [pos, txt, ids] of risks) { const x = 0.6 + pos * 2.05; card(s, x, 3.75, 1.8, 1.9, 'FBEAE8', 'Risk ' + txt); await iconCircle(s, md.MdWarning, x + 0.6, 3.9, 0.6, HEX.accent2, HEX.lt1, 'warning'); T(s, txt, { x: x + 0.1, y: 4.6, w: 1.6, h: 0.7, fontSize: 15, bold: true, color: C.text1, align: 'center', valign: 'top' }); T(s, ids, { x: x + 0.1, y: 5.3, w: 1.6, h: 0.3, fontSize: 12, color: C.accent2, align: 'center' }) }
  s.addNotes('This is the everyday path of a driver. Red cards show where the audit found the most serious problems. At "See price" the app can call a spot free when its data is missing (F004) or apply a resident permit in the wrong city (F002). Starting and stopping can go wrong when the phone was offline and accounts are used (F003), or sessions can be lost on the phone (F009). The receipt looks like proof of payment although nothing was paid (F001). The history screen can show negative "savings" (F008).')

  // 4 — Architecture
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'The app' })
  s.addText('How the app is built', { placeholder: 'title' })
  card(s, 0.8, 1.8, 4.2, 4.4, HEX.dk2, 'Phone')
  await iconCircle(s, md.MdPhoneIphone, 2.45, 2.0, 0.9, HEX.accent1, HEX.dk2, 'phone icon')
  T(s, "Driver's phone", { x: 0.9, y: 3.0, w: 4.0, h: 0.5, fontSize: 22, bold: true, color: C.background1, align: 'center' })
  T(s, [{ text: 'App + history stored on the phone', options: { breakLine: true } }, { text: 'Parking prices: copy of RDW data, August 2026' }], { x: 1.1, y: 3.7, w: 3.6, h: 1.8, fontSize: 16, color: C.background1, paraSpaceAfter: 10, valign: 'top' })
  const ext = [[1.7, md.MdPeople, 'Accounts and sync', 'Supabase (optional)', HEX.lt2, HEX.dk2], [3.3, md.MdTravelExplore, 'Maps, address search, EV points', 'Outside providers', HEX.lt2, HEX.dk2], [4.9, md.MdCreditCardOff, 'Payment to municipality', 'MISSING', 'FBEAE8', HEX.accent2]]
  for (const [y, ic, a, b, fill, col] of ext) { card(s, 7.3, y, 5.2, 1.3, fill, a); await iconCircle(s, ic, 7.5, y + 0.25, 0.8, col, HEX.lt1, a); T(s, a, { x: 8.5, y: y + 0.2, w: 3.9, h: 0.5, fontSize: 18, bold: true, color: C.text1 }); T(s, b, { x: 8.5, y: y + 0.7, w: 3.9, h: 0.4, fontSize: 15, bold: b === 'MISSING', color: b === 'MISSING' ? C.accent2 : C.accent5 }); s.addShape(pres.shapes.LINE, { x: 5.05, y: y + 0.65, w: 2.2, h: 0, line: { color: b === 'MISSING' ? HEX.accent2 : HEX.accent6, width: 2, dashType: b === 'MISSING' ? 'dash' : 'solid' }, objectName: 'link ' + a }) }
  s.addNotes('ParkMatiq has no server of its own. The app runs on the phone and keeps its history there. If accounts are switched on, it copies data to Supabase so a second device can see it. Prices come from a copy of national RDW open data made on 2 August 2026, bundled into the app. Maps, address search and EV charge points come from outside providers (CARTO, OpenStreetMap Nominatim, Open Charge Map). There is no payment connection to any municipality or licensed parking provider. Sources: phases/P01.md, AUD-001-E008, F001, F022.')

  // 5 — Strengths
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'The app' })
  s.addText('What already works well', { placeholder: 'title' })
  const good = [[md.MdTimer, 'Per-minute prices correct', 'even at clock changes'], [md.MdHelpOutline, 'No data means "unknown"', 'never a made-up price'], [md.MdLock, 'Accounts kept apart', 'by database rules*'], [md.MdVisibilityOff, 'No trackers found', 'fonts stay local']]
  for (const [i, [ic, a, b]] of good.entries()) { const x = 0.6 + (i % 2) * 6.15, y = 1.7 + Math.floor(i / 2) * 2.35; card(s, x, y, 5.95, 2.05, 'E8F3EA', a); await iconCircle(s, ic, x + 0.3, y + 0.5, 1.05, HEX.accent3, HEX.lt1, a); T(s, a, { x: x + 1.6, y: y + 0.45, w: 4.2, h: 0.6, fontSize: 22, bold: true, color: C.text1 }); T(s, b, { x: x + 1.6, y: y + 1.05, w: 4.2, h: 0.5, fontSize: 16, color: C.accent5 }) }
  T(s, '*code only; live database not tested', { x: 0.6, y: 6.5, w: 10, h: 0.35, fontSize: 12, color: C.accent5 })
  s.addNotes('Verified strengths. The per-minute price engine was correct in Dutch time for minute boundaries, midnight, New Year and both daylight-saving changes (AUD-001-E006). When price data cannot load the app says "tarief onbekend" rather than free (E013 T07-09). Database rules in the repository restrict each user to their own rows, and on a shared phone a new account does not inherit the previous user\'s data (E010, E011) — but the live database was not available to test. Fonts are bundled and the only outside hosts contacted during the test were map tiles (E013).')

  // 6 — Four high risks
  pres.addSection({ title: 'Risks' })
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Risks' })
  s.addText('Four risks block a public launch', { placeholder: 'title' })
  const high = F.filter(f => f.severity === 'High')
  const plain = { 'AUD-001-F001': [md.MdCreditCardOff, 'Looks paid, is not', 'Risk of fines'], 'AUD-001-F002': [md.MdBadge, 'Permit used in wrong city', 'Shown as free'], 'AUD-001-F003': [md.MdSyncProblem, 'Sync revives or deletes sessions', 'After offline use'], 'AUD-001-F004': [md.MdHelp, '"Free" where data is missing', 'Risk of fines'] }
  for (const [i, f] of high.entries()) { const [ic, a, b] = plain[f.id]; const x = 0.6 + (i % 2) * 6.15, y = 1.6 + Math.floor(i / 2) * 2.5; card(s, x, y, 5.95, 2.2, 'FBEAE8', a); await iconCircle(s, ic, x + 0.3, y + 0.55, 1.05, HEX.accent2, HEX.lt1, a); T(s, a, { x: x + 1.6, y: y + 0.35, w: 4.2, h: 0.6, fontSize: 22, bold: true, color: C.text1 }); T(s, b, { x: x + 1.6, y: y + 0.95, w: 4.2, h: 0.5, fontSize: 16, color: C.text1 }); T(s, `${f.id.replace('AUD-001-', '')} · ${f.confidence}`, { x: x + 1.6, y: y + 1.55, w: 4.2, h: 0.4, fontSize: 13, bold: true, color: C.accent2 }) }
  s.addNotes('These four High findings each block a public launch. F001: the app and its PDF look like paid parking ("Parkeerbewijs", "Totaalbedrag", a fake card in onboarding) but nothing is paid. F002: a resident permit for zone "C" in Leeuwarden also makes zone "C" in Delft free; 48 city pairs are affected. F003: with accounts on, a session stopped while offline comes back after reopening, one started offline is deleted, and offline settings changes are undone — reproduced with a simulated server, not yet on a live one. F004: where the app has no data it can say "Gratis parkeren hier", and special event or shopping-Sunday hours are ignored; how complete the national data is could not be verified, so confidence is "probable".')

  // 7 — Evidence: looks paid
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Risks' })
  s.addText('Example: drivers can think they have paid', { placeholder: 'title' })
  s.addImage({ path: path.join(A, 'reports/source/screens/onboarding-payment-demo.png'), x: 0.9, y: 1.5, w: 2.45, h: 5.3, altText: 'App onboarding screen showing a payment card ending 4291 with the text that a payment method lets ParkMatiq pay the meter directly', objectName: 'Onboarding screenshot' })
  s.addImage({ path: path.join(A, 'reports/source/screens/receipt-top.png'), x: 4.0, y: 1.5, w: 4.6, h: 3.84, altText: 'Generated PDF titled Parkeerbewijs showing Totaalbedrag 3,21 euro and tariff per minuut afgerekend for a synthetic session', objectName: 'Receipt screenshot' })
  const call = [[1.6, 'Fake card "●●●● 4291"'], [2.85, '"Parkeerbewijs" + "Totaalbedrag"'], [4.1, 'No municipality was paid']]
  for (const [y, t] of call) { card(s, 9.1, y, 3.6, 1.0, 'FBEAE8', t); T(s, t, { x: 9.3, y, w: 3.3, h: 1.0, fontSize: 17, bold: true, color: C.text1, valign: 'middle' }) }
  T(s, 'Synthetic test driver and plate', { x: 4.0, y: 5.5, w: 4.6, h: 0.35, fontSize: 12, color: C.accent5 })
  s.addNotes('Left: onboarding shows a payment card "●●●● 4291" and says a payment method lets ParkMatiq pay the meter; a small note says it is a demo. Right: the PDF the app produces after a 30-minute test session, titled "Parkeerbewijs" with "Totaalbedrag €3,21" and "per minuut afgerekend". No money goes anywhere. Finding AUD-001-F001, evidence AUD-001-E007 and E020. All data shown is synthetic.')

  // 8 — Evidence: permit in two cities
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Risks' })
  s.addText('Example: one permit, two cities', { placeholder: 'title' })
  card(s, 0.8, 2.0, 4.6, 2.6, 'E8F3EA', 'Permit city'); await iconCircle(s, md.MdBadge, 1.0, 2.3, 0.9, HEX.accent3, HEX.lt1, 'permit')
  T(s, 'Permit: Leeuwarden, zone C', { x: 2.05, y: 2.35, w: 3.3, h: 0.9, fontSize: 18, bold: true, color: C.text1 }); T(s, 'Correctly free here', { x: 2.05, y: 3.35, w: 3.2, h: 0.5, fontSize: 16, color: C.accent3 })
  s.addShape(pres.shapes.RIGHT_ARROW, { x: 5.6, y: 2.95, w: 1.6, h: 0.7, fill: { color: HEX.accent6 }, line: { color: HEX.accent6 }, objectName: 'arrow' })
  card(s, 7.4, 2.0, 5.2, 2.6, 'FBEAE8', 'Other city'); await iconCircle(s, md.MdWarning, 7.6, 2.3, 0.9, HEX.accent2, HEX.lt1, 'warning')
  T(s, 'Parked: Delft, zone C', { x: 8.65, y: 2.35, w: 3.8, h: 0.6, fontSize: 20, bold: true, color: C.text1 }); T(s, 'App: "Vergunning · gratis"', { x: 8.65, y: 3.05, w: 3.8, h: 0.5, fontSize: 18, bold: true, color: C.accent2 }); T(s, 'Real tariff applies', { x: 8.65, y: 3.6, w: 3.8, h: 0.5, fontSize: 16, color: C.text1 })
  T(s, [{ text: '48', options: { fontSize: 54, bold: true, color: C.accent2 } }, { text: '  city pairs affected in the price data', options: { fontSize: 20, color: C.text1 } }], { x: 0.8, y: 5.0, w: 11.5, h: 1.0, valign: 'middle' })
  s.addNotes('The national data reuses zone codes such as "C" or "1" in many municipalities. The app matches a resident permit on the code alone, so a permit holder from Leeuwarden parking in zone C in Delft is told parking is free. Our test on the bundled data found 48 such municipality pairs. Fix: match on municipality plus zone (small change). Finding AUD-001-F002, evidence AUD-001-E009.')

  // 9 — Findings overview chart
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Risks' })
  s.addText(`${F.length} findings, ${blockers} block a release`, { placeholder: 'title' })
  s.addChart(pres.charts.BAR, [{ name: 'Findings', labels: ['High', 'Medium', 'Low', 'Info'], values: ['High', 'Medium', 'Low', 'Informational'].map(sevCount) }], { x: 0.6, y: 1.5, w: 7.4, h: 5.2, barDir: 'col', chartColors: [HEX.accent2, HEX.accent4, HEX.accent5, HEX.accent6], showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 20, dataLabelColor: HEX.dk1, dataLabelFontFace: '+mn-lt', catAxisLabelFontSize: 18, catAxisLabelColor: HEX.dk1, catAxisLabelFontFace: '+mn-lt', valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, showLegend: false, showTitle: true, title: 'Findings by severity', titleFontSize: 18, titleColor: HEX.dk1, titleFontFace: '+mn-lt', objectName: 'Severity chart', altText: `Bar chart of findings by severity: High ${sevCount('High')}, Medium ${sevCount('Medium')}, Low ${sevCount('Low')}, Informational ${sevCount('Informational')}` })
  card(s, 8.6, 1.9, 4.1, 2.1, 'FBEAE8', 'Blockers'); T(s, String(blockers), { x: 8.6, y: 1.95, w: 4.1, h: 1.2, fontSize: 60, bold: true, color: C.accent2, align: 'center' }); T(s, 'release blockers', { x: 8.6, y: 3.15, w: 4.1, h: 0.5, fontSize: 18, color: C.text1, align: 'center' })
  card(s, 8.6, 4.3, 4.1, 2.1, HEX.lt2, 'Confidence'); T(s, String(F.filter(f => f.confidence === 'confirmed').length), { x: 8.6, y: 4.35, w: 4.1, h: 1.2, fontSize: 60, bold: true, color: C.text2, align: 'center' }); T(s, 'reproduced in tests', { x: 8.6, y: 5.55, w: 4.1, h: 0.5, fontSize: 18, color: C.text1, align: 'center' })
  s.addNotes(`Of ${F.length} findings, ${sevCount('High')} are High, ${sevCount('Medium')} Medium, ${sevCount('Low')} Low and ${sevCount('Informational')} Informational. ${blockers} block at least one type of release: F001, F002, F003, F004, plus F010 (native app), F016 (no tests before deploy), F017 (no monitoring/backups shown) and F018 (location history retention and privacy notice). ${F.filter(f => f.confidence === 'confirmed').length} were reproduced in tests; ${F.filter(f => f.confidence === 'probable').length} are probable and 1 unverified because live access was missing. Source: reports/FINDINGS.csv.`)

  // 10 — Coverage chart
  pres.addSection({ title: 'Coverage and plan' })
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Coverage and plan' })
  s.addText('What we could not test yet', { placeholder: 'title' })
  const doms = ['D01', 'D02', 'D03', 'D04', 'D05', 'D06', 'D07', 'D08', 'D09', 'D10', 'D11', 'D12', 'D13', 'D14', 'D15']
  const names = ['Journeys', 'Architecture', 'Money and time', 'Zone data', 'Sync', 'Login', 'Database', 'Security', 'Privacy', 'Accessibility', 'Offline', 'Native app', 'Speed', 'Testing', 'Operations']
  const by = st => doms.map(d => COV.filter(c => c.domain_id === d && c.status === st).length)
  s.addChart(pres.charts.BAR, [{ name: 'Verified', labels: names, values: by('verified') }, { name: 'Partial', labels: names, values: by('partial') }, { name: 'Blocked', labels: names, values: by('blocked') }],
    { x: 0.6, y: 1.4, w: 8.4, h: 5.5, barDir: 'bar', barGrouping: 'stacked', chartColors: [HEX.accent3, HEX.accent4, HEX.accent2], showValue: true, dataLabelPosition: 'ctr', dataLabelColor: HEX.lt1, dataLabelFontSize: 12, dataLabelFormatCode: '0;;;', dataLabelFontFace: '+mn-lt', catAxisLabelFontSize: 14, catAxisLabelColor: HEX.dk1, catAxisLabelFontFace: '+mn-lt', catAxisOrientation: 'maxMin', valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, showLegend: true, legendPos: 't', legendFontSize: 14, legendFontFace: '+mn-lt', objectName: 'Coverage chart', altText: 'Stacked bar chart of checks per audit area: verified, partial and blocked' })
  const need = [[md.MdCloud, 'Test database'], [md.MdPhoneAndroid, 'Real phones'], [md.MdGavel, 'Provider terms']]
  for (const [i, [ic, l]] of need.entries()) { const y = 1.8 + i * 1.6; await iconCircle(s, ic, 9.5, y, 0.95, HEX.dk2, HEX.accent1, l); T(s, l, { x: 10.6, y: y + 0.2, w: 2.2, h: 0.6, fontSize: 18, bold: true, color: C.text1 }) }
  s.addNotes(`Green checks were answered with evidence, orange only partly, red were blocked. The native app area is mostly blocked because no Android or iOS build tools or phones were available. Login and database checks need a disposable Supabase test project with two synthetic accounts. Provider terms for maps, search and charge points could not be read from the audit network. Totals: ${cov('verified')} verified, ${cov('partial')} partial, ${cov('blocked')} blocked. Source: COVERAGE.csv and ACCESS.md (A03, A04, A05, A07).`)

  // 11 — Roadmap
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Coverage and plan' })
  s.addText('Proposed order of fixes', { placeholder: 'title' })
  const cols = [['P0', 'First', ['F001 Wording', 'F002 Permit', 'F003 Sync', 'F004 "Free"', 'F016 Tests'], HEX.accent2], ['P1', 'Next', ['F005 Time zone', 'F006 Data checks', 'F007 Day max', 'F009 Data loss', 'F010 Native', 'F017 Operations', 'F018 Privacy'], HEX.accent4], ['P2', 'Then', ['F008 Savings', 'F011 Libraries', 'F013 Accessibility', 'F014 Export', 'F019 Speed', 'F022 Providers'], HEX.accent5], ['P3', 'Later', ['F012 Browser lock', 'F015 Login', 'F020 Docs', 'F021 Receipt rate'], HEX.accent6]]
  cols.forEach(([p, l, items, col], i) => { const x = 0.6 + i * 3.08; card(s, x, 1.55, 2.85, 0.85, col, p); T(s, `${p} · ${l}`, { x, y: 1.55, w: 2.85, h: 0.85, fontSize: 20, bold: true, color: C.background1, align: 'center', valign: 'middle' }); items.forEach((it, j) => { card(s, x, 2.6 + j * 0.6, 2.85, 0.5, HEX.lt2, it); T(s, it, { x: x + 0.15, y: 2.6 + j * 0.6, w: 2.6, h: 0.5, fontSize: 15, color: C.text1, valign: 'middle' }) }) })
  s.addNotes('Proposed, not approved. P0 must be done before any public use: honest wording about payment (F001), fix the permit match (F002), make sync safe offline (F003), stop calling missing data free (F004) and make tests run before every deployment (F016). P1 covers Dutch time handling, data validation, the personal day maximum, silent data loss, native readiness, operations and privacy retention. P2 and P3 are quality and polish. Effort ranges and acceptance tests per item are in reports/REMEDIATION-BACKLOG.csv; the audit gives no cost or date estimates.')

  // 12 — Release gates
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Coverage and plan' })
  s.addText('Release gates', { placeholder: 'title' })
  const gates = [['Closed demo, informed testers', 'OK with wording fix', HEX.accent3, 'F001'], ['Public web app, no accounts', 'Not ready', HEX.accent2, 'F001 F002 F004 F016 F018'], ['Public with accounts', 'Not ready', HEX.accent2, '+ F003 F017, live tests'], ['App stores', 'Not ready', HEX.accent2, '+ F010, phone tests'], ['Paid parking', 'Not ready', HEX.accent2, '+ licensed payment partner']]
  gates.forEach(([a, b, col, c], i) => { const y = 1.55 + i * 1.02; card(s, 0.6, y, 12.1, 0.85, HEX.lt2, a); T(s, a, { x: 0.85, y, w: 4.6, h: 0.85, fontSize: 19, bold: true, color: C.text1, valign: 'middle' }); s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 5.6, y: y + 0.15, w: 2.9, h: 0.55, fill: { color: col }, line: { color: col }, rectRadius: 0.27, objectName: 'status ' + a }); T(s, b, { x: 5.6, y: y + 0.15, w: 2.9, h: 0.55, fontSize: 16, bold: true, color: C.background1, align: 'center', valign: 'middle' }); T(s, c, { x: 8.8, y, w: 3.8, h: 0.85, fontSize: 15, color: C.text1, valign: 'middle' }) })
  s.addNotes('Readiness depends on how the app is released. A closed demo with testers who know nothing is paid is acceptable once the payment wording is fixed. Every public, account, app-store or paid release is not ready until the listed findings are fixed and verified with their acceptance tests. Live database tests (Supabase) and real-phone tests are part of the gates. A successful build alone proves none of this. Source: TECHNICAL-REPORT.md section 10, gates G1–G10.')

  // 13 — Decisions
  pres.addSection({ title: 'Decisions' })
  s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Decisions' })
  s.addText('Decisions we need from you', { placeholder: 'title' })
  const dec = ['Advice or payment product?', 'Wording when data is missing', 'Day maximum: warn or cap?', 'Location history retention', 'Test database and phones', 'Operations owner']
  dec.forEach((d, i) => { const x = 0.6 + (i % 2) * 6.15, y = 1.6 + Math.floor(i / 2) * 1.7; card(s, x, y, 5.95, 1.4, HEX.lt2, d); s.addShape(pres.shapes.OVAL, { x: x + 0.25, y: y + 0.3, w: 0.8, h: 0.8, fill: { color: C.accent1 }, line: { color: HEX.accent1 }, objectName: 'number ' + (i + 1) }); T(s, String(i + 1), { x: x + 0.25, y: y + 0.3, w: 0.8, h: 0.8, fontSize: 24, bold: true, color: C.text2, align: 'center', valign: 'middle' }); T(s, d, { x: x + 1.3, y, w: 4.5, h: 1.4, fontSize: 19, bold: true, color: C.text1, valign: 'middle' }) })
  s.addNotes('1: Decide whether ParkMatiq only advises on price and time or also pays — this drives F001 and the provider route. 2: What the app may say where it has no data (F004). 3: Whether a personal day maximum lowers the price shown or only warns (F007). 4: Retention for location history, with legal advice (F018). 5: Provide a disposable Supabase project and test phones so blocked checks can be completed (ACCESS A03, A04). 6: Name an owner for monitoring, backups and incidents (F017). Provider terms for maps and search also need confirming (F022).')

  // 14 — Next steps
  s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'Decisions' })
  s.addText('Next steps', { placeholder: 'title' })
  s.addText([{ text: '1  Independent quality review of this audit', options: { breakLine: true } }, { text: '2  Partners take the six decisions', options: { breakLine: true } }, { text: '3  Approve and schedule P0 fixes, then re-test' }], { placeholder: 'body' })
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.7, y: 2.0, w: 2.9, h: 2.9, fill: { color: C.accent1 }, line: { color: HEX.lt1, width: 6 }, rectRadius: 0.35, objectName: 'Parking sign motif' })
  T(s, 'P', { x: 9.7, y: 2.0, w: 2.9, h: 2.9, fontSize: 150, bold: true, color: C.text2, align: 'center', valign: 'middle' })
  s.addNotes('Nothing in the app has been changed. The next step is an independent quality review of this audit (pending). After that, partners take the decisions on the previous slide and approve which fixes to start. Each fix has an acceptance test so it can be checked independently afterwards. Full details: reports/TECHNICAL-REPORT.md, reports/REMEDIATION-BACKLOG.csv, reports/HANDOFF.md.')

  const out = path.join(A, 'reports/ParkMatiq-AUD-001-Partner-Briefing.pptx')
  await pres.writeFile({ fileName: out }); await applyTheme(out, THEME); console.log('wrote', out)
})().catch(e => { console.error(e); process.exit(1) })
