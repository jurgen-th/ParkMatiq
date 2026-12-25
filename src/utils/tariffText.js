import { formatEuro, formatWhen } from '../services/tariffs'

// ParkMatiq times a stay and estimates its cost; it pays nobody. Shown wherever
// a timer starts or runs, so a running timer is never mistaken for paid parking.
export const PAY_YOURSELF =
  'ParkMatiq betaalt niet voor je. Moet je hier betalen? Doe dat zelf bij de automaat of in je parkeerapp.'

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
        (t.nextPaid ? `, tarief vanaf ${formatWhen(t.nextPaid)}` : '') +
        // RDW's shopping-Sunday rows are not in our data, so a Sunday without
        // paid hours is the one "gratis" we know can be wrong.
        (new Date().getDay() === 0 ? ' · koopzondag kan afwijken, controleer het bord' : '')
    default:
      // Close enough to a paid zone that it may well be the answer. Name the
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
        : 'Geen tariefgegevens · controleer het bord'
  }
}
