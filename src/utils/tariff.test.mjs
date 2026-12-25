// The promises a driver relies on: no permit outside its own city, no "gratis"
// without data, and only paid minutes counted. Run with `npm test`.
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

// Loaded through Vite so the modules resolve exactly as they do in the app.
const vite = await createServer({
  configFile: false, appType: 'custom', logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
})
after(() => vite.close())

const square = (lon, lat, size = 0.002) => ({
  type: 'Polygon',
  coordinates: [[[lon, lat], [lon + size, lat], [lon + size, lat + size], [lon, lat + size], [lon, lat]]],
})
const zone = (areaid, municipality, desc, sched, lon, lat) => ({
  type: 'Feature', geometry: square(lon, lat),
  properties: { areaid, municipality, desc, sched, maxEurPerHour: sched ? 3 : null, dayCap: null },
})
const DATA = {
  schedules: { work: [1, 2, 3, 4, 5].map(d => [d, 540, 1080, 3]) },  // Mon-Fri 09:00-18:00, €3
  features: [
    zone('C', 'Delft', 'Gebied C', 'work', 4.35, 52.01),
    zone('C', 'Leeuwarden', 'Centrum', 'work', 5.79, 53.20),
    zone('X', 'Maastricht', 'Vrijthof', null, 5.68, 50.84),
  ],
}
let online = true
globalThis.fetch = async () => (online
  ? new Response(JSON.stringify(DATA), { status: 200 })
  : Promise.reject(new Error('offline')))

const T = await vite.ssrLoadModule('/src/utils/tariff.js')
const { tariffHint } = await vite.ssrLoadModule('/src/utils/tariffText.js')

const MON_10 = new Date(2026, 10, 30, 10, 0)
const MON_20 = new Date(2026, 10, 30, 20, 0)
const DELFT = [52.011, 4.351]
const NOWHERE = [52.75, 5.9]
const permit = (municipality, desc) => [{ areaid: 'C', municipality, desc }]

// First, while nothing is cached yet.
test('zone data that fails to load is unknown, not free', async () => {
  online = false
  assert.equal((await T.rateForSession(...DELFT)).tariff, 'unknown')
  online = true
})

test('a permit counts in its own municipality', async () => {
  const t = await T.rateForSession(...DELFT, permit('Delft', 'Gebied C'), { when: MON_10 })
  assert.equal(t.tariff, 'permit')
})

test('a permit with the same zone id elsewhere does not count', async () => {
  const t = await T.rateForSession(...DELFT, permit('Leeuwarden', 'Centrum'), { when: MON_10 })
  assert.equal(t.tariff, 'paid')
  assert.equal(t.rate, 3)
})

test('a spot without zone data never reads as free', async () => {
  const t = await T.rateForSession(...NOWHERE, [], { when: MON_10 })
  assert.equal(t.tariff, 'unknown')
  assert.doesNotMatch(tariffHint(t), /gratis/i)
  assert.match(tariffHint(t), /controleer het bord/)
})

test('a spot just outside a zone names that zone', async () => {
  const t = await T.rateForSession(52.011, 4.3525, [], { when: MON_10 })
  assert.equal(t.tariff, 'unknown')
  assert.equal(t.nearZone.desc, 'Gebied C')
})

test('a zone with an unresolved tariff is unknown', async () => {
  const t = await T.rateForSession(50.841, 5.681, [], { when: MON_10 })
  assert.equal(t.tariff, 'unknown')
  assert.equal(t.zoneDesc, 'Vrijthof')
})

test('outside paid hours nothing is due', async () => {
  const t = await T.rateForSession(...DELFT, [], { when: MON_20 })
  assert.equal(t.tariff, 'evening')
  assert.equal(t.rate, 0)
})

test('only minutes inside paid hours are counted, up to the day cap', () => {
  const w = DATA.schedules.work
  const at = (h, m = 0) => new Date(2026, 10, 30, h, m).getTime()
  assert.equal(T.costBetween(w, at(17, 30), at(20)), 1.5)
  assert.equal(T.costBetween(w, at(18), at(23)), 0)
  assert.equal(T.costBetween(w, at(9), at(18), 10), 10)
})
