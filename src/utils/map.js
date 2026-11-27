import L from 'leaflet'

// Basemap tiles.
//
// CARTO's keyless CDN stopped serving real tiles: every request now returns a
// 2 KB "API KEY REQUIRED" placeholder, which left the zone polygons floating
// on a blank background with no streets to place them against. Esri's World
// Street Map needs no key and renders, so it is the default.
//
// Both values are overridable, because the tile provider is a licensing
// decision rather than a code one. Set VITE_TILE_URL and VITE_TILE_ATTRIBUTION
// to move to a keyed plan (a CARTO key restores the previous look exactly)
// without touching this file.
const DEFAULT_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}'
const DEFAULT_TILE_ATTRIBUTION =
  'Tiles &copy; <a href="https://www.esri.com">Esri</a> &mdash; Esri, DeLorme, NAVTEQ'

export const TILE_URL = import.meta.env.VITE_TILE_URL || DEFAULT_TILE_URL
export const TILE_ATTRIBUTION =
  import.meta.env.VITE_TILE_ATTRIBUTION || DEFAULT_TILE_ATTRIBUTION

export const userIcon = L.divIcon({
  className: '',
  html: `<div class="user-dot"><span></span></div>`,
  iconSize: [44, 44],
  iconAnchor: [22, 22],
})

export const chargeIcon = L.divIcon({
  className: '',
  html: `<div class="charge-pin"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg></div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
})

export const parkIcon = L.divIcon({
  className: '',
  html: `<div class="park-pin">P<i></i></div>`,
  iconSize: [30, 38],
  iconAnchor: [15, 38],
})
