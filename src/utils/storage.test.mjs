// The demo at /demo/ shares its origin, and so its localStorage, with the app.
// It must never read, change or wipe what a real driver stored.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const store = new Map()
globalThis.localStorage = {
  getItem: k => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k),
}

async function loadStorage(mode) {
  const vite = await createServer({
    mode, configFile: false, appType: 'custom', logLevel: 'error',
    server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
  })
  try { return await vite.ssrLoadModule('/src/utils/storage.js') } finally { await vite.close() }
}

function fill(s, name) {
  s.saveProfile({ name })
  s.addSession({ id: 1, zoneDesc: name })
  s.setActiveSession({ id: 2, zoneDesc: name })
  s.saveSettings({ maxDailyCost: name })
  s.setLastPos([52, 4])
  s.logPrompt({ kind: 'start', acted: false })
}

test('the demo leaves the driver\'s data alone', async () => {
  const app = await loadStorage('production')
  const demo = await loadStorage('demo')
  fill(app, 'echt')
  const before = new Map(store)

  fill(demo, 'demo')
  Object.values(demo.KEYS).forEach(k => localStorage.removeItem(k))
  demo.clearAllData()

  assert.ok(before.size >= 6)
  for (const [k, v] of before) assert.equal(store.get(k), v, k)
  assert.equal(app.getProfile().name, 'echt')
})
