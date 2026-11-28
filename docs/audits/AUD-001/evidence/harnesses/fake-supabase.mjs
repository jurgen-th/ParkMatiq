// In-memory stand-in for src/services/backend/supabase.js used ONLY by the
// audit sync harness. Models the subset of supabase-js the app calls, with an
// RLS-like per-user filter, a network on/off switch and per-call latency.
// Errors are *returned* ({ error }) like supabase-js does for network failures.
export const backendEnabled = true
export const net = { online: true, latency: () => 0, log: [] }
export const server = { profiles: new Map(), sessions: new Map() } // sessions key `${uid}|${id}`
export const auth = { current: null } // { user: { id, email } } for the active "device"
const sleep = ms => new Promise(r => setTimeout(r, ms))
const offline = () => ({ data: null, error: { message: 'TypeError: fetch failed (audit: offline)' } })

function table(name) {
  const q = { filters: [], _order: null, _limit: null }
  const api = {
    async upsert(row) {
      const ms = net.latency(name, row); const wasOnline = net.online
      await sleep(ms)
      if (!wasOnline || !net.online) { net.log.push(['upsert-fail', name]); return offline() }
      const uid = auth.current?.user?.id
      if (name === 'profiles') {
        if (row.id !== uid) return { error: { message: 'RLS violation' } }
        server.profiles.set(uid, { ...(server.profiles.get(uid) || {}), ...row })
      } else {
        if (row.user_id !== uid) return { error: { message: 'RLS violation' } }
        server.sessions.set(`${uid}|${row.id}`, row)
      }
      net.log.push(['upsert', name, Object.keys(row).filter(k => k !== 'id' && k !== 'updated_at').join(',')])
      return { error: null }
    },
    select() { return api },
    eq(col, v) { q.filters.push([col, v]); return api },
    order(col, o) { q._order = [col, o]; return api },
    limit(n) { q._limit = n; return finish() },
    maybeSingle() { return finish(true) },
  }
  async function finish(single) {
    if (!net.online) return offline()
    const uid = auth.current?.user?.id
    if (name === 'profiles') return { data: server.profiles.get(uid) ?? null, error: null }
    const rows = [...server.sessions.values()].filter(r => r.user_id === uid).sort((a, b) => b.id - a.id)
    return { data: rows.slice(0, q._limit ?? 1000), error: null }
  }
  return api
}
export const supabase = {
  from: table,
  auth: {
    async getSession() { return { data: { session: auth.current } } },
    async signOut() { auth.current = null; return { error: null } },
    onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } } },
  },
  async rpc(fn) {
    if (!net.online) return offline()
    const uid = auth.current?.user?.id
    if (fn === 'delete_user' && uid) { server.profiles.delete(uid); for (const k of [...server.sessions.keys()]) if (k.startsWith(uid + '|')) server.sessions.delete(k) }
    return { error: null }
  },
}
