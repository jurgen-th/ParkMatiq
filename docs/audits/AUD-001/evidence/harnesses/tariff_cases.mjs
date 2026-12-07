// T03 (CP1 revision): tariff engine cases against baseline src/utils/tariff.js (unmodified).
// Run from repo root, once per device time zone:
//   TZ=<tz> node --import ./docs/audits/AUD-001/evidence/harnesses/register.mjs \
//     docs/audits/AUD-001/evidence/harnesses/tariff_cases.mjs
// Exit status: 0 = all assertions pass; 1 = at least one assertion failed (application
// behaviour differs from the expected value); 2 = harness error (exception, bad setup).
// Expected values = what a driver in the Netherlands should see: Europe/Amsterdam civil
// time, per-minute billing inside paid windows, day cap per calendar day.
// kind "assert" rows decide the exit status; kind "observe" rows record behaviour whose
// expected value is a product/policy decision that has not been made (no pass/fail).
process.on('uncaughtException', e => { console.log(JSON.stringify({ harnessError: String(e.stack || e) })); process.exit(2) })
const T = await import('../../../../../src/utils/tariff.js')

const tz = process.env.TZ || '(unset)'
const rows = []
const eur = n => Math.round(n * 100) / 100
// Build a UTC instant from an Amsterdam wall-clock time without relying on the process
// TZ: the offset (+1 CET / +2 CEST) is given explicitly per case.
const ams = (iso, offsetH) => Date.parse(iso + (offsetH === 2 ? '+02:00' : '+01:00'))
// Findings an assertion failure is already explained by (for the summary only; a known
// failure still fails the run).
const KNOWN = { OVERLAP: 'F008', PARSE: 'F025', LONG: 'F025' }  // edition 2 finding IDs
function check(id, cat, desc, expected, actual) {
  const pass = typeof expected === 'number' ? Math.abs(expected - actual) < 0.005 : expected === actual
  rows.push({ id, tz, cat, kind: 'assert', desc, expected, actual: typeof actual === 'number' ? eur(actual) : actual, pass })
}
function observe(id, cat, desc, actual, note) { rows.push({ id, tz, cat, kind: 'observe', desc, actual, note }) }
const MON_9_18_3 = [[1, 540, 1080, 3]]
const ALLWEEK_24H_1 = [0, 1, 2, 3, 4, 5, 6].map(d => [d, 0, 1440, 1])
const SUN_01_04_1 = [[0, 60, 240, 1]]

// ── TZ: Amsterdam-time correctness; in other device TZs these test time-zone invariance (F005)
// 2026-11-30 is a Monday (CET).
check('T03-01', 'TZ', 'Mon 10:00-10:30, €3/h window 09-18 → €1.50', 1.5, T.costBetween(MON_9_18_3, ams('2026-11-30T10:00', 1), ams('2026-11-30T10:30', 1)))
check('T03-02', 'TZ', 'Mon 08:30-09:30 starts before paid window → €1.50', 1.5, T.costBetween(MON_9_18_3, ams('2026-11-30T08:30', 1), ams('2026-11-30T09:30', 1)))
check('T03-03', 'TZ', 'Mon 17:59-18:01 minute boundary → €0.05', 0.05, T.costBetween(MON_9_18_3, ams('2026-11-30T17:59', 1), ams('2026-11-30T18:01', 1)))
check('T03-04', 'TZ', 'Mon 09:00-18:00 with €10 day cap → €10', 10, T.costBetween(MON_9_18_3, ams('2026-11-30T09:00', 1), ams('2026-11-30T18:00', 1), 10))
check('T03-05', 'TZ', 'Mon 09:00 → next Mon 09:00, one paid Monday window, no cap → €27', 27, T.costBetween(MON_9_18_3, ams('2026-11-30T09:00', 1), ams('2026-12-07T09:00', 1)))
const MIDNIGHT = [[1, 1380, 1440, 2], [2, 0, 60, 2]]
check('T03-06', 'TZ', 'Mon 23:30 → Tue 00:30 across midnight (€2/h both sides) → €2.00', 2, T.costBetween(MIDNIGHT, ams('2026-11-30T23:30', 1), ams('2026-12-01T00:30', 1)))
check('T03-07', 'TZ', 'Thu 31 Dec 23:00 → Fri 1 Jan 01:00, 24h €1/h → €2', 2, T.costBetween(ALLWEEK_24H_1, ams('2026-12-31T23:00', 1), ams('2027-01-01T01:00', 1)))
check('T03-08', 'TZ', 'DST spring: Sat 28 Mar 12:00 → Sun 29 Mar 12:00 (23 real h) at €1/h → €23', 23, T.costBetween(ALLWEEK_24H_1, ams('2026-03-28T12:00', 1), ams('2026-03-29T12:00', 2)))
check('T03-09', 'TZ', 'DST autumn: Sat 24 Oct 12:00 → Sun 25 Oct 12:00 (25 real h) at €1/h → €25', 25, T.costBetween(ALLWEEK_24H_1, ams('2026-10-24T12:00', 2), ams('2026-10-25T12:00', 1)))
check('T03-13', 'TZ', 'rateAt Mon 08:30 Amsterdam (before 09:00 window) → 0', 0, T.rateAt(MON_9_18_3, new Date(ams('2026-11-30T08:30', 1))))
check('T03-14', 'TZ', 'rateAt Mon 09:30 Amsterdam → €3', 3, T.rateAt(MON_9_18_3, new Date(ams('2026-11-30T09:30', 1))))
check('T03-15', 'TZ', 'costOf session Mon 08:30-09:30 Amsterdam → €1.50', 1.5, T.costOf({ startTime: new Date(ams('2026-11-30T08:30', 1)).toISOString(), windows: MON_9_18_3 }, ams('2026-11-30T09:30', 1)))
check('T03-21', 'TZ', 'paidUntil Mon 23:30 with touching windows → Tue 01:00 (instant)', ams('2026-12-01T01:00', 1), T.paidUntil(MIDNIGHT, new Date(ams('2026-11-30T23:30', 1)))?.getTime() ?? null)
// CP1 additions: paid window that spans the DST switch itself.
check('T03-22', 'TZ', 'DST spring: paid window Sun 01:00-04:00 (2 real h) at €1/h, stay Sun 00:00→05:00 → €2', 2, T.costBetween(SUN_01_04_1, ams('2026-03-29T00:00', 1), ams('2026-03-29T05:00', 2)))
check('T03-23', 'TZ', 'DST autumn: paid window Sun 01:00-04:00 (4 real h) at €1/h, stay Sun 00:00→05:00 → €4', 4, T.costBetween(SUN_01_04_1, ams('2026-10-25T00:00', 2), ams('2026-10-25T05:00', 1)))
check('T03-24', 'TZ', 'DST spring: paidUntil at Sun 01:30 CET → 04:00 CEST (instant)', ams('2026-03-29T04:00', 2), T.paidUntil(SUN_01_04_1, new Date(ams('2026-03-29T01:30', 1)))?.getTime() ?? null)
check('T03-25', 'TZ', 'DST spring: nextPaidStart from Sat 28 Mar 23:00 → Sun 01:00 CET (instant)', ams('2026-03-29T01:00', 1), T.nextPaidStart(SUN_01_04_1, new Date(ams('2026-03-28T23:00', 1)))?.getTime() ?? null)

// ── INVALID inputs
check('T03-10', 'INVALID', 'End before start → €0', 0, T.costBetween(MON_9_18_3, ams('2026-11-30T12:00', 1), ams('2026-11-30T11:00', 1)))
check('T03-11', 'INVALID', 'Unparseable startTime → €0 (no NaN)', 0, T.costOf({ startTime: 'not a date', windows: MON_9_18_3 }, ams('2026-11-30T12:00', 1)))

// ── OVERLAP: real schedule s536 (Oss) has duplicated weekday windows (F006)
const S536 = [[1, 540, 1200, 3], [1, 540, 1320, 3], [2, 540, 1200, 3], [2, 540, 1320, 3]]
check('T03-12', 'OVERLAP', 'Oss s536 Mon 10:00-12:00 at €3/h → €6 (minutes billed once)', 6, T.costBetween(S536, ams('2026-11-30T10:00', 1), ams('2026-11-30T12:00', 1)))

// ── PARSE: amounts typed into Settings ("Maandbudget", "Maximum per dag")
check('T03-17', 'PARSE', 'parseAmount("12,50") → 12.5', 12.5, T.parseAmount('12,50'))
check('T03-18', 'PARSE', 'parseAmount("1.000,50") (Dutch thousands separator) → 1000.5', 1000.5, T.parseAmount('1.000,50') ?? NaN)
check('T03-26', 'PARSE', 'parseAmount("1.000") (Dutch thousand) → 1000, not 1', 1000, T.parseAmount('1.000') ?? NaN)

// ── LONG: session length bound
check('T03-20', 'LONG', 'Session of 401 weeks bills 401 Monday windows (€10,827) or is bounded explicitly', 10827,
  T.costBetween(MON_9_18_3, ams('2026-11-30T09:00', 1), ams('2026-11-30T09:00', 1) + 401 * 7 * 86400000))

// ── Observations (policy undefined — product decision required; no pass/fail)
observe('T03-16', 'CAP', 'effectiveDayCap(zone 20, user 5): driver ceiling becomes the recorded day cap (F007 observed behaviour)', T.effectiveDayCap(20, 5), 'Whether a personal maximum warns, stops or caps is an open product decision')
observe('T03-19', 'ROUNDING', 'formatEuro(1.005) display rounding of a half-cent value', T.formatEuro(1.005), 'Binary float: 1.005 → "€1,00". Stored costs are unrounded floats; rounding policy (display vs stored, half-up vs banker\'s) is undefined')
observe('T03-27', 'ROUNDING', 'Stored cost of 7 min at €2.39/h is an unrounded float', T.costBetween([[1, 0, 1440, 2.39]], ams('2026-11-30T10:00', 1), ams('2026-11-30T10:07', 1)), 'Display shows 2 decimals; stored value keeps full precision')

const asserts = rows.filter(r => r.kind === 'assert'); const failed = asserts.filter(r => !r.pass)
for (const r of rows) console.log(JSON.stringify(r))
const byCat = {}
for (const r of asserts) { byCat[r.cat] ??= { pass: 0, fail: 0 }; byCat[r.cat][r.pass ? 'pass' : 'fail']++ }
console.log(JSON.stringify({ summary: true, tz, assertions: asserts.length, passed: asserts.length - failed.length, failed: failed.length,
  failedIds: failed.map(r => r.id), knownFindingLinks: failed.map(r => `${r.id}:${r.cat === 'TZ' ? 'F007' : KNOWN[r.cat] || 'UNEXPLAINED'}`),
  observations: rows.length - asserts.length, byCategory: byCat }))
process.exit(failed.length ? 1 : 0)
