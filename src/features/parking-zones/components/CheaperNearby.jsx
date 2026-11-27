// "There is a cheaper zone next to this one" — said before parking, not after.
//
// The history screen has priced this walk retrospectively for a while. Saying
// it here is the same lookup at the only moment the driver can still act on
// it. Silent unless the zone next door is genuinely cheaper and genuinely
// adjacent: a suggestion that sends someone on a pointless walk costs more
// trust than it saves money.

import { useEffect, useState } from 'react'
import { cheaperZoneAt } from '../../../utils/insights'
import { loadZones } from '../../../utils/zones'
import { formatEuro } from '../../../services/tariffs'

export default function CheaperNearby({ lat, lon }) {
  const [alt, setAlt] = useState(null)

  useEffect(() => {
    let live = true
    setAlt(null)
    if (lat == null || lon == null) return
    // The polygons are several MB and load lazily, so this fills in after the
    // rest of the screen rather than holding it up.
    loadZones().then(data => {
      if (!live || !data) return
      setAlt(cheaperZoneAt(lat, lon, data))
    })
    return () => { live = false }
  }, [lat, lon])

  if (!alt) return null

  const saving = alt.hereRate - alt.rate
  const walk = alt.metres === 0 ? 'grenst hieraan' : `${alt.metres} m verderop`

  return (
    <p className="cheaper-nearby">
      <strong>{formatEuro(saving)}/uur goedkoper</strong> in {alt.label} — {walk}
      <span className="cheaper-nearby-sub">
        {formatEuro(alt.rate)}/uur in plaats van {formatEuro(alt.hereRate)}/uur.
        Buurzones kunnen andere betaalde tijden hebben.
      </span>
    </p>
  )
}
