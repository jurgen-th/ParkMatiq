// T03: tariff engine cases against baseline src/utils/tariff.js (unmodified).
// Run from repo root, once per TZ:
//   TZ=Europe/Amsterdam node --import ./docs/audits/AUD-001/evidence/harnesses/register.mjs \
//     docs/audits/AUD-001/evidence/harnesses/tariff_cases.mjs
// Expected values are what a driver in the Netherlands should see (Europe/Amsterdam
// civil time, per-minute billing inside paid windows, day cap per calendar day).
import * as T from '../../../../../src/utils/tariff.js'

const tz = process.env.TZ || '(unset)'
const rows = []
const eur = n => Math.round(n * 100) / 100
// Build a UTC instant from an Amsterdam wall-clock time without relying on the
// process TZ: offset is +1 (CET) or +2 (CEST) and given explicitly per case.
const ams = (iso, offsetH) => Date.parse(iso + (offsetH === 2 ? '+02:00' : '+01:00'))
function check(id, desc, expected, actual) {
  const pass = typeof expected === 'number' ? Math.abs(expected - actual) < 0.005 : expected === actual
  rows.push({ id, tz, desc, expected, actual: typeof actual === 'number' ? eur(actual) : actual, pass })
}
const MON_9_18_3 = [[1, 540, 1080, 3]]
const ALLWEEK_24H_1 = [0,1,2,3,4,5,6].map(d => [d, 0, 1440, 1])

// 2026-11-30 is a Monday (CET, +1)
check('T03-01', 'Mon 10:00-10:30, €3/h window 09-18 → €1.50', 1.5,
  T.costBetween(MON_9_18_3, ams('2026-11-30T10:00', 1), ams('2026-11-30T10:30', 1)))
check('T03-02', 'Mon 08:30-09:30 starts before paid window → €1.50', 1.5,
  T.costBetween(MON_9_18_3, ams('2026-11-30T08:30', 1), ams('2026-11-30T09:30', 1)))
check('T03-03', 'Mon 17:59-18:01 minute boundary → €0.05', 0.05,
  T.costBetween(MON_9_18_3, ams('2026-11-30T17:59', 1), ams('2026-11-30T18:01', 1)))
check('T03-04', 'Mon 09:00-18:00 with €10 day cap → €10', 10,
  T.costBetween(MON_9_18_3, ams('2026-11-30T09:00', 1), ams('2026-11-30T18:00', 1), 10))
check('T03-05', 'Mon 09:00 → Mon+7 09:00 (one paid Monday window, no cap) → €27', 27,
  T.costBetween(MON_9_18_3, ams('2026-11-30T09:00', 1), ams('2026-12-07T09:00', 1)))
const MIDNIGHT = [[1, 1380, 1440, 2], [2, 0, 60, 2]]
check('T03-06', 'Mon 23:30 → Tue 00:30 across midnight (€2/h both sides) → €2.00', 2,
  T.costBetween(MIDNIGHT, ams('2026-11-30T23:30', 1), ams('2026-12-01T00:30', 1)))
check('T03-07', 'Year boundary Thu 31 Dec 23:00 → Fri 1 Jan 01:00, 24h €1/h → €2', 2,
  T.costBetween(ALLWEEK_24H_1, ams('2026-12-31T23:00', 1), ams('2027-01-01T01:00', 1)))
// DST: spring forward Sun 29 Mar 2026 02:00 CET → 03:00 CEST; fall back Sun 25 Oct 2026
check('T03-08', 'DST spring: Sat 28 Mar 12:00 → Sun 29 Mar 12:00 (23 real hours) at €1/h → €23', 23,
  T.costBetween(ALLWEEK_24H_1, ams('2026-03-28T12:00', 1), ams('2026-03-29T12:00', 2)))
check('T03-09', 'DST autumn: Sat 24 Oct 12:00 → Sun 25 Oct 12:00 (25 real hours) at €1/h → €25', 25,
  T.costBetween(ALLWEEK_24H_1, ams('2026-10-24T12:00', 2), ams('2026-10-25T12:00', 1)))
check('T03-10', 'Invalid: end before start → €0', 0,
  T.costBetween(MON_9_18_3, ams('2026-11-30T12:00', 1), ams('2026-11-30T11:00', 1)))
check('T03-11', 'Invalid: NaN start → €0 (no NaN)', 0,
  T.costOf({ startTime: 'not a date', windows: MON_9_18_3 }, ams('2026-11-30T12:00', 1)))
// Real schedule from the bundled data (Oss, schedule s536): duplicated windows.
const S536 = [[1,540,1200,3],[1,540,1320,3],[2,540,1200,3],[2,540,1320,3]]
check('T03-12', 'Oss s536 Mon 10:00-12:00 at €3/h → €6 (data has overlapping windows)', 6,
  T.costBetween(S536, ams('2026-11-30T10:00', 1), ams('2026-11-30T12:00', 1)))
check('T03-13', 'rateAt Mon 08:30 Amsterdam inside window 09-18? → 0 (before window)', 0,
  T.rateAt(MON_9_18_3, new Date(ams('2026-11-30T08:30', 1))))
check('T03-14', 'rateAt Mon 09:30 Amsterdam → €3 (paid)', 3,
  T.rateAt(MON_9_18_3, new Date(ams('2026-11-30T09:30', 1))))
check('T03-15', 'Mon 08:30-09:30 Amsterdam, driver phone in this TZ → €1.50', 1.5,
  T.costOf({ startTime: new Date(ams('2026-11-30T08:30', 1)).toISOString(), windows: MON_9_18_3 }, ams('2026-11-30T09:30', 1)))
check('T03-16', 'effectiveDayCap(zone 20, user 5) → 5 (user ceiling lowers recorded cost)', 5, T.effectiveDayCap(20, 5))
check('T03-17', 'parseAmount("12,50") → 12.5', 12.5, T.parseAmount('12,50'))
check('T03-18', 'parseAmount("1.000,50") → 1000.5', 1000.5, T.parseAmount('1.000,50') ?? NaN)
check('T03-19', 'formatEuro(1.005) → €1,01 (half-up cents)', '€1,01', T.formatEuro(1.005))
check('T03-20', 'Session ≥ 400 days is fully billed (400 → 401 Mondays at €27)', 401 * 27 / 400 * 400 > 0 ? 10827 : 0,
  T.costBetween(MON_9_18_3, ams('2026-11-30T09:00', 1), ams('2026-11-30T09:00', 1) + 401 * 7 * 86400000))
check('T03-21', 'paidUntil Mon 23:30 with touching windows → Tue 01:00', ams('2026-12-01T01:00', 1),
  T.paidUntil(MIDNIGHT, new Date(ams('2026-11-30T23:30', 1)))?.getTime())

let fail = 0
for (const r of rows) { if (!r.pass) fail++; console.log(JSON.stringify(r)) }
console.log(JSON.stringify({ summary: true, tz, cases: rows.length, failed: fail }))
