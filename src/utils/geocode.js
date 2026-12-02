// Turning what the driver typed into a point on the map.
//
// PDOK's Locatieserver first: it is the Dutch government's own address
// service, built on the BAG, so it knows every street, postcode and house
// number in the country. Nominatim does not — "Jaffadwarsstraat" in Rotterdam
// returns nothing there, while PDOK finds it from a postcode alone. No key,
// no registration, and it sends CORS headers, so the browser can call it.
//
// Nominatim stays as a fallback for the things PDOK does not index, mainly
// points of interest ("Efteling", "Rotterdam Centraal").
const PDOK = 'https://api.pdok.nl/bzk/locatieserver/search/v3_1/free'
const PDOK_TYPES = 'type:(adres OR postcode OR weg OR woonplaats)'

// centroide_ll arrives as WKT: POINT(lon lat) — longitude first, which is the
// opposite order to everything else in this app.
function pointOf(wkt) {
  const m = /POINT\(\s*([-\d.]+)\s+([-\d.]+)\s*\)/.exec(wkt || '')
  return m ? [parseFloat(m[2]), parseFloat(m[1])] : null
}

async function askPdok(query) {
  const url = `${PDOK}?rows=1&fq=${encodeURIComponent(PDOK_TYPES)}&q=${encodeURIComponent(query)}`
  const res = await fetch(url)
  if (!res.ok) return null
  const doc = (await res.json())?.response?.docs?.[0]
  const pos = doc && pointOf(doc.centroide_ll)
  return pos ? { pos, label: doc.weergavenaam } : null
}

// Solr fuzzy matching, one edit per word. "Jaffadwarstraat" is a street the
// driver is half-remembering, not a street that does not exist; a single
// missing letter should still find it. Short words are left alone, where one
// edit is the difference between two real places.
function fuzzify(query) {
  const words = query.trim().split(/\s+/)
  const out = words.map(w => (w.length >= 5 && /^[\p{L}]+$/u.test(w) ? `${w}~` : w))
  return out.join(' ') === words.join(' ') ? null : out.join(' ')
}

async function askNominatim(query) {
  const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=nl&q='
    + encodeURIComponent(query)
  const res = await fetch(url, { headers: { 'Accept-Language': 'nl' } })
  const data = await res.json()
  if (!Array.isArray(data) || !data.length) return null
  return {
    pos: [parseFloat(data[0].lat), parseFloat(data[0].lon)],
    label: data[0].display_name,
  }
}

// User-initiated search only. Scoped to NL for relevant results.
export async function geocode(query) {
  const q = (query || '').trim()
  if (!q) return null
  try {
    const exact = await askPdok(q)
    if (exact) return exact

    const fuzzy = fuzzify(q)
    if (fuzzy) {
      const near = await askPdok(fuzzy)
      if (near) return near
    }

    return await askNominatim(q)
  } catch {
    return null
  }
}
