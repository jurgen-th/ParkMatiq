// ESM loader hook for audit harnesses only (never part of the app build).
// 1. Resolves Vite's `?url` imports (e.g. '../data/nl-parking-zones.geojson?url')
//    to a module exporting the file URL, so baseline modules run unmodified.
// 2. Resolves extensionless relative imports the way Vite does ('./zones' → './zones.js').
// 3. With AUDIT_FAKE_SUPABASE=1, swaps src/services/backend/supabase.js for an
//    in-memory fake (fake-supabase.mjs) so sync.js can be exercised offline.
export async function resolve(specifier, context, next) {
  if (specifier.endsWith('?url')) {
    const target = new URL(specifier.slice(0, -4), context.parentURL).href
    return { url: 'audit-url:' + encodeURIComponent(target), shortCircuit: true }
  }
  let r
  if ((specifier.startsWith('./') || specifier.startsWith('../')) && !/\.[cm]?[jt]sx?$|\.json$/.test(specifier)) {
    try { r = await next(specifier + '.js', context) } catch {
      try { r = await next(specifier + '/index.js', context) } catch {}
    }
  }
  if (!r) r = await next(specifier, context)
  if (process.env.AUDIT_FAKE_SUPABASE && r.url.endsWith('/src/services/backend/supabase.js')) {
    return { url: new URL('./fake-supabase.mjs', import.meta.url).href, shortCircuit: true }
  }
  return r
}
export async function load(url, context, next) {
  if (url.startsWith('audit-url:')) {
    const target = decodeURIComponent(url.slice('audit-url:'.length))
    return { format: 'module', source: `export default ${JSON.stringify(target)}`, shortCircuit: true }
  }
  return next(url, context)
}
