// T04/T05/T10 (CP1 revision): real-data checks via baseline tariff/zones/insights modules.
// TZ=Europe/Amsterdam node --import ./docs/audits/AUD-001/evidence/harnesses/register.mjs docs/audits/AUD-001/evidence/harnesses/zone_cases.mjs
// Exit: 0 all assertions pass, 1 assertion failure(s), 2 harness error.
process.on('uncaughtException', e => { console.log(JSON.stringify({ harnessError: String(e.stack || e) })); process.exit(2) })
const { loadZones, featureBBox } = await import('../../../../../src/utils/zones.js')
const T = await import('../../../../../src/utils/tariff.js')
const { zoneUsage, cheaperAlternatives, totalDifference } = await import('../../../../../src/utils/insights.js')

const data = await loadZones()
if (!data) { console.log(JSON.stringify({ harnessError: 'zone data did not load' })); process.exit(2) }
const rows = []
const out = o => { rows.push(o); console.log(JSON.stringify(o)) }
const WHEN = new Date('2026-11-30T10:00:00+01:00')
out({ id: 'T04-load', kind: 'observe', features: data.features.length, generated: data.metadata.generated })

// ── T05: permit identity across municipalities — exhaustive.
// Definition: a "wrong-municipality permit case" is an ordered pair (permit zone P, parked
// zone Z) where P is any zone a driver can add as a permit (PermitZones.jsx offers every
// feature, deduplicated by municipality|desc), Z is a priced zone (only priced zones reach
// the permit check in rateForZone), P.municipality ≠ Z.municipality, and zoneHasPermit
// returns true. Results are deduplicated to (a) distinct (permit municipality, parked
// municipality, areaid) triples and (b) distinct unordered municipality pairs.
const permitOptions = new Map()
for (const f of data.features) { const p = f.properties; const k = `${p.municipality || ''}|${p.desc}`; if (!permitOptions.has(k)) permitOptions.set(k, { areaid: p.areaid, desc: p.desc, municipality: p.municipality || '' }) }
const pricedZones = new Map()
for (const f of data.features) { const p = f.properties; if (!p.sched) continue; const k = `${p.municipality || ''}|${p.areaid}|${p.desc}`; if (!pricedZones.has(k)) pricedZones.set(k, { windows: data.schedules[p.sched], dayCap: p.dayCap, desc: p.desc, areaid: p.areaid, municipality: p.municipality || '' }) }
const byAid = new Map()
for (const z of pricedZones.values()) { if (!byAid.has(z.areaid)) byAid.set(z.areaid, []); byAid.get(z.areaid).push(z) }
const triples = new Set(), munPairs = new Set(); let orderedZonePairs = 0; let example = null
for (const p of permitOptions.values()) {
  for (const z of byAid.get(p.areaid) || []) {
    if (z.municipality === p.municipality) continue
    if (T.rateForZone(z, [p], { when: WHEN }).tariff !== 'permit') continue
    orderedZonePairs++
    triples.add(`${p.municipality}→${z.municipality}|${p.areaid}`)
    munPairs.add([p.municipality, z.municipality].sort().join('↔'))
    if (!example && p.municipality === 'Leeuwarden') example = { permitFor: `${p.municipality} / ${p.desc}`, parkedIn: `${z.municipality} / ${z.desc}`, areaid: p.areaid }
  }
}
// Positive control: a permit honoured in its own municipality.
const own = [...pricedZones.values()][0]
const ownOk = T.rateForZone(own, [{ areaid: own.areaid, desc: own.desc, municipality: own.municipality }], { when: WHEN }).tariff === 'permit'
out({ id: 'T05-00', kind: 'assert', desc: 'Positive control: permit for a zone is honoured in that zone', expected: true, actual: ownOk, pass: ownOk })
out({ id: 'T05-01', kind: 'assert', desc: 'No permit is honoured in a different municipality (exhaustive over permit options × priced zones)', expected: 0, actual: orderedZonePairs,
  orderedPermitZoneToParkedZonePairs: orderedZonePairs, distinctMunicipalityAreaidTriples: triples.size, distinctUnorderedMunicipalityPairs: munPairs.size, permitOptions: permitOptions.size, pricedZones: pricedZones.size, example, pass: orderedZonePairs === 0 })

// ── T04-02: overlapping priced polygons with different max rates (SAMPLE: one point per
// priced zone = its bbox centre when inside the zone). Observation, not exhaustive.
let overlaps = 0; const ex = []; let sampled = 0
const priced = data.features.filter(f => f.properties.sched)
for (const f of priced) {
  const [a, b, c, d] = featureBBox(f); const lat = (b + d) / 2, lon = (a + c) / 2
  if (!T.zoneForPoint(lat, lon, { schedules: data.schedules, features: [f] })) continue
  sampled++
  const hits = priced.filter(g => { const [x1, y1, x2, y2] = featureBBox(g); return lon >= x1 && lon <= x2 && lat >= y1 && lat <= y2 && T.zoneForPoint(lat, lon, { schedules: data.schedules, features: [g] }) })
  const rates = new Set(hits.map(g => g.properties.maxEurPerHour))
  if (rates.size > 1) { overlaps++; if (ex.length < 3) ex.push({ at: [+lat.toFixed(5), +lon.toFixed(5)], zones: hits.map(g => `${g.properties.municipality}/${g.properties.desc}/€${g.properties.maxEurPerHour}`) }) }
}
out({ id: 'T04-02', kind: 'observe', desc: 'Sample (bbox-centre points inside priced zones): points covered by >1 priced zone with different max rate', sampledPoints: sampled, pointsWithConflict: overlaps, examples: ex })

// ── T04-03: verdicts at synthetic coordinates
const pts = {
  'North Sea (no zones)': [52.6, 3.9, 'free'],
  'Maastricht Vrijthof area (all-unknown municipality)': [50.8487, 5.6889, 'unknown'],
  'RDW test municipality "Parkmeren" (in the sea)': [52.9712, 2.7985, 'paid'],
}
for (const [k, [lat, lon, observedExpect]] of Object.entries(pts)) {
  const r = await T.rateForSession(lat, lon, [], { accuracy: 10, when: WHEN })
  out({ id: 'T04-03', kind: 'observe', point: k, tariff: r.tariff, zone: r.zoneDesc ?? r.nearZone?.desc ?? null, note: k.startsWith('North') ? 'No data within reach is reported as "free" (F004)' : k.startsWith('RDW test') ? 'Test data is priced (F006)' : 'Unresolved tariff reported as unknown' })
}

// ── T09-01 measurement (observation)
const tt = performance.now(); for (let i = 0; i < 200; i++) await T.rateForSession(51.92 + i * 1e-4, 4.47, [], { accuracy: 20 })
out({ id: 'T09-01', kind: 'observe', desc: 'rateForSession mean ms over 200 Rotterdam lookups (Node, warm cache, single run)', ms: +((performance.now() - tt) / 200).toFixed(2) })

// ── T10-ins: savings insight must not be negative
const f = priced.find(x => x.properties.municipality === 'Rotterdam' && x.properties.areaid === '10')
const [a, b, c, d] = featureBBox(f)
const s1 = { id: 1, zoneId: f.properties.areaid, zoneDesc: f.properties.desc, lat: (b + d) / 2, lon: (a + c) / 2, duration: 14 * 3600, cost: 4.0, startTime: '2026-11-30T18:00:00+01:00' }
const alts = cheaperAlternatives(zoneUsage([s1]), data, { when: WHEN })
const total = totalDifference(alts)
out({ id: 'T10-ins', kind: 'assert', desc: 'Synthetic 14 h overnight session costing €4.00: "Had je kunnen besparen" total is ≥ 0 or no card', expected: '>= 0 or no card', actual: alts.length ? total : 'no card', alternatives: alts.map(x => x.alt), pass: !alts.length || total >= 0 })

const asserts = rows.filter(r => r.kind === 'assert'); const failed = asserts.filter(r => !r.pass)
console.log(JSON.stringify({ summary: true, assertions: asserts.length, failed: failed.length, failedIds: failed.map(r => r.id), knownFindingLinks: failed.map(r => r.id === 'T05-01' ? 'T05-01:F003' : r.id === 'T10-ins' ? 'T10-ins:F010' : r.id + ':UNEXPLAINED') }))
process.exit(failed.length ? 1 : 0)
