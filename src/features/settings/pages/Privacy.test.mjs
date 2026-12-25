// The privacy page must name every outside service the app can contact. A new
// host in the source fails here until it is added to the page and to this list.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const NAMED_AS = {
  'server.arcgisonline.com': 'Esri',
  'www.esri.com': 'Esri',
  'api.pdok.nl': 'PDOK',
  'nominatim.openstreetmap.org': 'Nominatim',
  'api.openchargemap.io': 'Open Charge Map',
  'www.google.com': 'Google Maps',
  'maps.apple.com': 'Apple Kaarten',
  'waze.com': 'Waze',
}
const SRC = new URL('../../../', import.meta.url)
// Whitespace collapsed, because a name may wrap across lines in the JSX.
const page = readFileSync(new URL('./Privacy.jsx', import.meta.url), 'utf8').replace(/\s+/g, ' ')

test('every outside service in the source is named on the privacy page', () => {
  const hosts = new Set()
  for (const f of readdirSync(SRC, { recursive: true })) {
    if (!/\.jsx?$/.test(f)) continue
    const text = readFileSync(new URL(f.replaceAll('\\', '/'), SRC), 'utf8')
    for (const [, host] of text.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) hosts.add(host)
  }
  hosts.delete('www.w3.org')   // SVG namespace, never requested
  assert.ok(hosts.size > 0)
  for (const host of hosts) {
    assert.ok(NAMED_AS[host], `${host} is not covered by the privacy page`)
    assert.ok(page.includes(NAMED_AS[host]), `the privacy page does not name ${NAMED_AS[host]}`)
  }
})

test('accounts and hosting are named', () => {
  assert.ok(page.includes('Supabase'))
  assert.ok(page.includes('GitHub Pages'))
})
