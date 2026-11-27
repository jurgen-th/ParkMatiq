import { formatEuro, formatWhen } from '../services/tariffs'

// What parking here costs *right now*, said plainly. Paid hours end in the
// evening and on Sunday in most of the country, so a zone being paid at all is
// not the same as it being paid at this moment.
//
// Lives here rather than on the Home screen because the start prompt has to
// say the same thing: two places quoting a price must never word it
// differently, or one of them is the one people stop trusting.
export function tariffHint(t) {
  switch (t.tariff) {
    case 'paid':
      return `${formatEuro(t.rate)}/uur · ${t.zoneDesc}` +
        (t.paidUntil ? ` · gratis vanaf ${formatWhen(t.paidUntil)}` : '')
    case 'permit':
      return `Vergunning · gratis in ${t.zoneDesc}`
    case 'evening':
      return 'Gratis nu · betaalde zone' +
        (t.nextPaid ? `, tarief vanaf ${formatWhen(t.nextPaid)}` : '')
    case 'free':
      return 'Gratis parkeren hier · geen betaalde zone'
    default:
      // Close enough to a paid zone that "gratis" would be a guess. Name the
      // zone and its rate: the driver is standing next to the sign that settles
      // it, and that is a better answer than anything we can infer from a fix.
      if (t.nearZone) {
        const rate = t.nearZone.maxRate
          ? ` (tot ${formatEuro(t.nearZone.maxRate)}/uur)`
          : ''
        return `${t.nearZone.desc}${rate} ligt ${t.nearZone.distance} m verderop · ` +
          'controleer het bord — we rekenen niets'
      }
      return t.zoneDesc
        ? `Betaalde zone · tarief onbekend, we rekenen niets`
        : 'Tarief onbekend · we rekenen niets'
  }
}
