// T06: local-first sync scenarios against baseline storage/sync/session modules.
// AUDIT_FAKE_SUPABASE=1 TZ=Europe/Amsterdam node --import ./docs/audits/AUD-001/evidence/harnesses/register.mjs \
//   docs/audits/AUD-001/evidence/harnesses/sync_cases.mjs
// Synthetic users/plates only. No network: fake-supabase.mjs is in-memory.
// Exit: 0 all assertions pass, 1 assertion failure(s) (client-logic behaviour under the fake),
// 2 harness error. Modelled semantics and limits: FAKE-SUPABASE-SEMANTICS.md.
process.on('uncaughtException', e => { console.log(JSON.stringify({ harnessError: String(e.stack || e) })); process.exit(2) })
class MemStorage { constructor() { this.m = new Map() } getItem(k) { return this.m.has(k) ? this.m.get(k) : null } setItem(k, v) { this.m.set(k, String(v)) } removeItem(k) { this.m.delete(k) } }
globalThis.window = globalThis
const devices = { A: new MemStorage(), B: new MemStorage() }
globalThis.localStorage = devices.A
const fake = await import('./fake-supabase.mjs')
const storage = await import('../../../../../src/services/storage/index.js')
const sync = await import('../../../../../src/services/backend/sync.js')
const { startSession } = await import('../../../../../src/features/parking-session/startSession.js')
const { stopSession } = await import('../../../../../src/features/parking-session/stopSession.js')
const settle = () => new Promise(r => setTimeout(r, 60))
const USER = { user: { id: '00000000-0000-4000-8000-000000000001', email: 'driver1@example.invalid' } }
const T = { tariff: 'paid', rate: 3, windows: [[1, 540, 1080, 3]], zoneDesc: 'Testzone', zoneId: 'T1', zoneDayCap: null }
const results = []
const rec = (id, desc, expected, actual) => results.push({ id, desc, expected, actual, pass: JSON.stringify(expected) === JSON.stringify(actual) })
function fresh() {
  fake.server.profiles.clear(); fake.server.sessions.clear(); fake.net.online = true; fake.net.latency = () => 0
  devices.A = new MemStorage(); devices.B = new MemStorage(); globalThis.localStorage = devices.A
  fake.auth.current = USER
  storage.saveProfile({ name: 'Test Driver', plate: 'XX999X' }); storage.saveSettings({ onboardingDone: true })
}
async function signedInSetup() { fresh(); await sync.pushAll(); await settle() }

// S1 stop while offline, reopen online → stopped session must not come back
await signedInSetup()
startSession({ plate: 'XX999X', purpose: 'personal', pos: [52.0, 4.0], t: T }); await settle()
fake.net.online = false
const done = stopSession(); await settle()
fake.net.online = true
await sync.pullAll({ adopt: true }); await settle()   // what App.jsx runs on next start
rec('T06-S1', 'Offline stop then app restart online: active session after pull', null, storage.getActiveSession() ? 'resurrected' : null)
rec('T06-S1b', 'Offline stop then restart: completed session kept in history', 1, storage.getSessions().filter(s => s.id === done.id).length)

// S2 start while offline, reopen online → running session must survive
await signedInSetup()
fake.net.online = false
startSession({ plate: 'XX999X', purpose: 'personal', pos: [52.0, 4.0], t: T }); await settle()
fake.net.online = true
await sync.pullAll({ adopt: true }); await settle()
rec('T06-S2', 'Offline start then app restart online: running session still present', 'present', storage.getActiveSession() ? 'present' : 'deleted')

// S3 settings edited offline (permit zone added), reopen online
await signedInSetup()
fake.net.online = false
storage.saveSettings({ permitZones: [{ areaid: 'P1', desc: 'Vergunning Testwijk', municipality: 'Testgemeente' }] }); await settle()
fake.net.online = true
await sync.pullAll({ adopt: true }); await settle()
rec('T06-S3', 'Offline settings change survives next pull', 1, storage.getSettings().permitZones.length)

// S4 logout while a completed session is unsynced
await signedInSetup()
startSession({ plate: 'XX999X', purpose: 'personal', pos: [52.0, 4.0], t: T }); await settle()
fake.net.online = false
const s4 = stopSession(); await settle()
await sync.logout(); storage.clearAllData()           // Settings › Uitloggen while offline
fake.net.online = true; fake.auth.current = USER
await sync.pullAll({ adopt: false }); await settle()
rec('T06-S4', 'Unsynced session after offline logout + re-login', 'kept', storage.getSessions().some(s => s.id === s4.id) ? 'kept' : 'lost')

// S5 out-of-order delivery: slow "set active" lands after fast "clear active"
await signedInSetup()
fake.net.latency = (tbl, row) => (tbl === 'profiles' && row.active_session ? 150 : 5)
startSession({ plate: 'XX999X', purpose: 'personal', pos: [52.0, 4.0], t: T })
await new Promise(r => setTimeout(r, 20)); stopSession()
await new Promise(r => setTimeout(r, 300)); fake.net.latency = () => 0
rec('T06-S5', 'Quick start→stop with variable latency: server active_session', null, fake.server.profiles.get(USER.user.id)?.active_session ? 'stale session' : null)

// S6 positive control: account switch clears previous owner's local data
await signedInSetup()
startSession({ plate: 'XX999X', purpose: 'personal', pos: [52.0, 4.0], t: T }); stopSession(); await settle()
fake.auth.current = { user: { id: '00000000-0000-4000-8000-000000000002', email: 'driver2@example.invalid' } }
await sync.pullAll({ adopt: false }); await settle()
rec('T06-S6', 'Second account signs in on same device: previous sessions visible locally', 0, storage.getSessions().length)
rec('T06-S6b', 'Second account: previous account rows pushed into new account', 0, [...fake.server.sessions.keys()].filter(k => k.startsWith('00000000-0000-4000-8000-000000000002')).length)

// S7 positive control: guest data declined at login is not uploaded
fresh(); await settle(); fake.auth.current = null
startSession({ plate: 'XX999X', purpose: 'personal', pos: [52.0, 4.0], t: T }); stopSession(); await settle()
fake.auth.current = USER
await sync.pullAll({ adopt: false }); await settle()
rec('T06-S7', 'Guest history declined at login: server sessions for account', 0, fake.server.sessions.size)

// S8 two devices stop the same session → one record, last writer wins
await signedInSetup()
startSession({ plate: 'XX999X', purpose: 'personal', pos: [52.0, 4.0], t: T }); await settle()
globalThis.localStorage = devices.B; storage.saveProfile({ name: 'Test Driver', plate: 'XX999X' })
await sync.pullAll({ adopt: true }); await settle()
const activeOnB = !!storage.getActiveSession()
globalThis.localStorage = devices.A; stopSession(); await settle()
globalThis.localStorage = devices.B; await new Promise(r => setTimeout(r, 1100)); stopSession(); await settle()
const rows = [...fake.server.sessions.values()]
rec('T06-S8', 'Device B sees running session after pull (positive control)', true, activeOnB)
rec('T06-S8b', 'Both devices stop: server keeps one row per session id', 1, rows.length)

// S9 (edition 2): demo seed lands in a signed-in user's local storage (same origin, see
// demo_isolation.cjs). Writes are replicated from src/demo/boot.jsx seed() lines 24-40,
// using the real buildMonth() from src/demo/seed.js; then the app's own start-up pull runs.
{
  await signedInSetup()
  const before = [...fake.server.sessions.keys()].length
  const { buildMonth } = await import('../../../../../src/demo/seed.js')
  const { sessions, prompts } = buildMonth(new Date('2026-12-07T12:00:00+01:00'))
  localStorage.setItem('pw_profile', JSON.stringify({ name: 'Chris', email: 'demo@parkmatiq.app' }))
  localStorage.setItem('pw_sessions', JSON.stringify(sessions)); localStorage.setItem('pw_prompts', JSON.stringify(prompts))
  localStorage.removeItem('pw_active')
  await sync.pullAll({ adopt: true }); await settle()   // App.jsx start-up refresh while signed in
  const uploaded = [...fake.server.sessions.values()].filter(r => r.user_id === USER.user.id && r.data.plate === 'G-123-BB').length
  rec('T06-S9', 'Demo-seeded sessions in shared storage are not uploaded into the signed-in account', 0, uploaded)
}

const KNOWN = { 'T06-S1': 'F004', 'T06-S2': 'F004', 'T06-S3': 'F004', 'T06-S5': 'F004', 'T06-S4': 'F011', 'T06-S9': 'F002' }  // edition 2 finding IDs
let failed = 0
for (const r of results) { if (!r.pass) failed++; console.log(JSON.stringify({ kind: 'assert', ...r })) }
const f = results.filter(r => !r.pass).map(r => r.id)
console.log(JSON.stringify({ summary: true, assertions: results.length, failed, failedIds: f, knownFindingLinks: f.map(i => `${i}:${KNOWN[i] || 'UNEXPLAINED'}`) }))
process.exit(failed ? 1 : 0)
