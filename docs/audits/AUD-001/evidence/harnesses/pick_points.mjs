// Picks synthetic test coordinates verified to lie inside specific zones (for E2E).
// TZ=Europe/Amsterdam node --import ./docs/audits/AUD-001/evidence/harnesses/register.mjs docs/audits/AUD-001/evidence/harnesses/pick_points.mjs
import * as T from '../../../../../src/utils/tariff.js'
const cand = [[51.92277, 4.49407], [51.9225, 4.4792], [51.9200, 4.4800], [51.9180, 4.4820], [51.9244, 4.4777]]
for (const [lat, lon] of cand) {
  const r = await T.rateForSession(lat, lon, [], { accuracy: 5, when: new Date('2026-11-30T10:00:00+01:00') })
  console.log(JSON.stringify({ point: [lat, lon], tariff: r.tariff, zone: r.zoneDesc, rate: r.rate, dayCap: r.zoneDayCap, municipality: r.municipality, windows: r.windows?.slice(0, 3) }))
}
