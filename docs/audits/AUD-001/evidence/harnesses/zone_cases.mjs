// T04/T05: real-data checks via baseline tariff/zones/insights modules (unmodified).
// TZ=Europe/Amsterdam node --import ./docs/audits/AUD-001/evidence/harnesses/register.mjs docs/audits/AUD-001/evidence/harnesses/zone_cases.mjs
import { loadZones, featureBBox } from '../../../../../src/utils/zones.js'
import * as T from '../../../../../src/utils/tariff.js'
import { zoneUsage, cheaperAlternatives, totalDifference } from '../../../../../src/utils/insights.js'

const data = await loadZones()
const out = (o) => console.log(JSON.stringify(o))
const t0 = performance.now(); const d2 = JSON.parse(JSON.stringify(data)); const parseMs = performance.now() - t0
out({ id: 'T04-load', features: data.features.length, generated: data.metadata.generated, cloneMs: Math.round(parseMs) })

// --- T05 permit identity across municipalities
const byAid = new Map()
for (const f of data.features) {
  const p = f.properties
  if (!p.sched) continue
  if (!byAid.has(p.areaid)) byAid.set(p.areaid, [])
  byAid.get(p.areaid).push(p)
}
let pairs = 0, example = null
for (const [aid, list] of byAid) {
  const muns = [...new Set(list.map(p => p.municipality))]
  if (muns.length < 2) continue
  const a = list.find(p => p.municipality === muns[0])
  const b = list.find(p => p.municipality === muns[1])
  const permit = [{ areaid: a.areaid, desc: a.desc, municipality: a.municipality }]
  const zoneB = { windows: data.schedules[b.sched], dayCap: b.dayCap, desc: b.desc, areaid: b.areaid, municipality: b.municipality }
  const r = T.rateForZone(zoneB, permit, { when: new Date('2026-11-30T10:00:00+01:00') })
  if (r.tariff === 'permit') { pairs++; if (!example) example = { permitFor: `${a.municipality} / ${a.desc}`, parkedIn: `${b.municipality} / ${b.desc}`, areaid: aid, verdict: r.tariff, zoneMaxRate: b.maxEurPerHour } }
}
out({ id: 'T05-01', desc: 'permit for zone X in municipality A treated as permit for same areaid in municipality B', expected: 'not permit', municipalityPairsWrong: pairs, example, pass: pairs === 0 })

// --- T04 overlap of priced zones with different prices (first-in-file wins)
let overlaps = 0; const ex = []
const priced = data.features.filter(f => f.properties.sched)
for (let i = 0; i < priced.length && ex.length < 3; i += 1) {
  const f = priced[i]; const [a, b, c, d] = featureBBox(f)
  const lat = (b + d) / 2, lon = (a + c) / 2
  const one = { schedules: data.schedules, features: [f] }
  if (!T.zoneForPoint(lat, lon, one)) continue
  const hits = priced.filter(g => { const [x1, y1, x2, y2] = featureBBox(g); return lon >= x1 && lon <= x2 && lat >= y1 && lat <= y2 && T.zoneForPoint(lat, lon, { schedules: data.schedules, features: [g] }) })
  const rates = new Set(hits.map(g => g.properties.maxEurPerHour))
  if (rates.size > 1) { overlaps++; ex.push({ at: [+lat.toFixed(5), +lon.toFixed(5)], zones: hits.map(g => `${g.properties.municipality}/${g.properties.desc}/€${g.properties.maxEurPerHour}`) }) }
}
out({ id: 'T04-02', desc: 'sample: priced zone centroids covered by >1 priced zone with different max rate', found: overlaps, examples: ex })

// --- T04 verdicts at synthetic coordinates (no real person's location)
const when = { when: new Date('2026-11-30T11:00:00+01:00') }
const pts = {
  'North Sea (no zones)': [52.6, 3.9],
  'Maastricht Vrijthof area (all-unknown municipality)': [50.8487, 5.6889],
  'Rotterdam Kop van Zuid sample': [51.9066, 4.4884],
  'RDW test municipality "Parkmeren" (in the sea)': [52.9712, 2.7985],
}
for (const [k, [lat, lon]] of Object.entries(pts)) {
  const r = await T.rateForSession(lat, lon, [], { accuracy: 10, ...when })
  out({ id: 'T04-03', point: k, tariff: r.tariff, zone: r.zoneDesc ?? r.nearZone?.desc ?? null, rate: r.rate })
}
// lookup cost
const tt = performance.now(); for (let i = 0; i < 200; i++) await T.rateForSession(51.92 + i * 1e-4, 4.47, [], { accuracy: 20 }); 
out({ id: 'T09-01', desc: 'rateForSession average ms over 200 Rotterdam lookups (Node, warm cache)', ms: +((performance.now() - tt) / 200).toFixed(2) })

// --- Insights "Had je kunnen besparen" with a long overnight session
const f = priced.find(x => x.properties.municipality === 'Rotterdam' && x.properties.maxEurPerHour >= 3)
const [a, b, c, d] = featureBBox(f); let lat = (b + d) / 2, lon = (a + c) / 2
const s1 = { id: 1, zoneId: f.properties.areaid, zoneDesc: f.properties.desc, lat, lon, duration: 14 * 3600, cost: 4.0, startTime: '2026-11-30T18:00:00+01:00' }
const usage = zoneUsage([s1])
const alts = cheaperAlternatives(usage, data, { when: new Date('2026-11-30T11:00:00+01:00') })
out({ id: 'T10-ins', desc: 'overnight 14 h session that cost €4.00 (1 paid hour); savings card value', zone: f.properties.desc, alternatives: alts.map(x => x.alt), total: totalDifference(alts), expected: 'non-negative saving or no card' })
