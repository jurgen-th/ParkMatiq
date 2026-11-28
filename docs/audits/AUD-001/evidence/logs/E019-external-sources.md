# E019 source log — external sources consulted (accessed 2026-11-28)

| Source | Result | Used for |
| --- | --- | --- |
| https://github.com/CartoDB/basemap-styles (README) | Loaded. States an API key is required for CARTO basemaps; free use thresholds quoted as non-commercial up to 5M tile requests/month and commercial up to 1M/month, above which a commercial plan is needed; attribution "© OpenStreetMap, © CARTO". | F022 (provider terms) — app calls `basemaps.cartocdn.com` raster tiles without a key (`src/utils/map.js:3`) |
| https://carto.com/legal/basemap-terms/ | **Not reachable** from audit environment (DNS blocked) | — unverified |
| https://operations.osmfoundation.org/policies/nominatim/ | **Not reachable** (DNS blocked) | — Nominatim policy unverified |
| https://openchargemap.org/site/develop/api | **Not reachable** (DNS blocked) | — OCM terms unverified |
| https://github.com/advisories?query=capacitor+proxy | Loaded. Lists GHSA-rvm3-566m-v7fv "Capacitor Android and iOS: remote content can be loaded at the app origin via the internal HTTP proxy path", severity Critical. Affected range taken from local `npm audit` (E005): `>=8.3.5 <8.4.3`; installed 8.4.1. | F010 |

Sources were fetched by a read-only web fetch; no project or personal data was sent.
