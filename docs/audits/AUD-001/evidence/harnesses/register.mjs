import { register } from 'node:module'
import { readFile } from 'node:fs/promises'
register('./url-loader.mjs', import.meta.url)
// zones.js calls fetch(zonesUrl) with a file:// URL; Node's fetch has no file
// support, so serve file:// reads from disk. Everything else is refused: the
// harnesses must never reach the network.
const realFetch = globalThis.fetch
globalThis.fetch = async (u, opts) => {
  const s = String(u)
  if (s.startsWith('file://')) {
    const body = await readFile(new URL(s))
    return new Response(body, { status: 200 })
  }
  throw new Error('network disabled in audit harness: ' + s)
}
