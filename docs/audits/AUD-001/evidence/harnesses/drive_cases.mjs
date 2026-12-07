// T13 (edition 2): drive-detection state machine (src/utils/driveDetect.js, unmodified) fed with
// synthetic position traces. Checks the prompt rules the app states to drivers.
// node docs/audits/AUD-001/evidence/harnesses/drive_cases.mjs   (exit 0 pass / 1 assertion failure / 2 harness error)
process.on('uncaughtException', e => { console.log(JSON.stringify({ harnessError: String(e.stack || e) })); process.exit(2) })
const D = await import('../../../../../src/utils/driveDetect.js')
const rows = []
const rec = (id, desc, expected, actual) => { const r = { id, kind: 'assert', desc, expected, actual, pass: JSON.stringify(expected) === JSON.stringify(actual) }; rows.push(r); console.log(JSON.stringify(r)) }
// Trace: drive north at `kmh` for `driveS` seconds, then stand still for `stillS` seconds; 1 sample/s.
function run({ kmh = 50, driveS = 90, stillS = 180, active = false, T = D.THRESHOLDS, reportSpeed = true, jitterM = 0 } = {}) {
  let s = D.initialDetectorState(0), lat = 52.0, t = 0; const prompts = []
  const v = kmh / 3.6
  for (let i = 0; i < driveS; i++) { t += 1000; lat += v / 111320; const r = D.step(s, { speed: reportSpeed ? v : null, lat, lon: 4.3, accuracy: 8, time: t, active }, T); s = r.state; if (r.prompt) prompts.push([r.prompt, t / 1000]) }
  for (let i = 0; i < stillS; i++) { t += 1000; const j = jitterM ? ((i % 2) ? jitterM : -jitterM) / 111320 : 0; const r = D.step(s, { speed: reportSpeed ? 0 : null, lat: lat + j, lon: 4.3, accuracy: 8, time: t, active }, T); s = r.state; if (r.prompt) prompts.push([r.prompt, t / 1000]) }
  return prompts.map(p => p[0])
}
rec('T13-01', 'Drive 90 s at 50 km/h, then park 3 min, no session → exactly one start prompt', ['start'], run())
rec('T13-02', 'Same trace with askToStart=false (driver chose "Nooit vragen") → no prompt', [], run({ T: { ...D.THRESHOLDS, askToStart: false } }))
rec('T13-03', 'Phone lying still with GPS wander (±15 m, no reported speed) for 5 min → no prompt', [], run({ kmh: 0, driveS: 0, stillS: 300, reportSpeed: false, jitterM: 15 }))
rec('T13-04', 'Session running, driving 90 s at 50 km/h → one stop prompt (balanced preference)', ['stop'], run({ active: true, stillS: 0, T: { ...D.THRESHOLDS, stopConfirmMs: D.stopConfirmMs('balanced') } }))
rec('T13-05', 'Walking pace (5 km/h) then still → no start prompt', [], run({ kmh: 5 }))
rec('T13-06', 'OVERRIDES is empty in the production module (only the demo build fills it)', {}, { ...D.OVERRIDES })
const failed = rows.filter(r => !r.pass)
console.log(JSON.stringify({ summary: true, assertions: rows.length, failed: failed.length, failedIds: failed.map(r => r.id) }))
process.exit(failed.length ? 1 : 0)
