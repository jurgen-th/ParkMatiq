// One month of sessions as a file an accounting package can import.
//
// Not the AVG export in dataExport.js: that one is everything the app holds,
// as JSON, for portability. This is the bookkeeping view — and it is shaped
// for a machine, not for reading. Moneybird, e-Boekhouden and the rest expect
// a clean rectangle: a header row, then nothing but data. Totals, blank lines
// and anything decorative at the bottom are what make an import fail or
// silently book a junk row, so none of that is here. The totals live on the
// history screen, where a person reads them.
//
// Every column has to earn its place by being something a bookkeeping entry
// needs: when, what it was, how much, and enough reference to trace it back.
// Start and end times, duration and the hourly rate are session trivia — they
// are on the PDF receipt if a line is ever queried.

import { sessionCost } from '../services/tariffs'
import { purposeLabel } from './purpose'
import { download } from './dataExport'

const COLUMNS = ['Datum', 'Omschrijving', 'Bedrag', 'Doel', 'Referentie']

// Excel in a Dutch locale reads ; as the separator and , as the decimal mark.
// A comma-separated file with dotted decimals opens as one column per row,
// which is exactly the moment someone gives up on the feature.
const SEP = ';'

function cell(value) {
  const s = value == null ? '' : String(value)
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function euro(n) {
  return (Math.round(n * 100) / 100).toFixed(2).replace('.', ',')
}

// ISO dates: every importer accepts them, and 03-04 is a different day in
// Amsterdam than it is in a package expecting month first.
function isoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function rowsFor(sessions) {
  return sessions.map(s => {
    const start = new Date(s.startTime)
    // What the line will say in the ledger. The zone and the plate are the two
    // things that make a parking charge recognisable months later.
    const where = s.zoneDesc || 'parkeersessie'
    // The marker sits in the description because that is the one text field
    // every importer keeps: the amount is our estimate, not a payment.
    const omschrijving = 'Schatting, niet betaald via ParkMatiq: ' + (s.plate
      ? `Parkeren ${where} (${s.plate})`
      : `Parkeren ${where}`)
    return [
      isoDate(start),
      omschrijving,
      euro(sessionCost(s)),
      purposeLabel(s.purpose),
      s.zoneId ? `${s.zoneId}-${s.id}` : String(s.id),
    ]
  })
}

export function monthSessions(sessions, date = new Date()) {
  return sessions
    .filter(s => {
      const d = new Date(s.startTime)
      return d.getMonth() === date.getMonth() && d.getFullYear() === date.getFullYear()
    })
    .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
}

// The month the export should offer: this one while it has sessions in it,
// otherwise the most recent one that does. On the first of the month there is
// usually nothing yet, which is exactly when someone sits down to file the
// month that just ended — hiding the button then would be the one moment it
// was wanted. Null when there are no sessions at all.
export function monthToExport(sessions, now = new Date()) {
  if (monthSessions(sessions, now).length) return now
  let latest = null
  for (const s of sessions) {
    const d = new Date(s.startTime)
    if (!Number.isNaN(+d) && (!latest || d > latest)) latest = d
  }
  return latest
}

export function monthLabel(date) {
  return date.toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' })
}

export function isSameMonth(a, b) {
  return a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()
}

// The totals the CSV deliberately leaves out, for the screen to show instead.
export function totalsFor(sessions) {
  const sum = list => Math.round(list.reduce((a, s) => a + sessionCost(s), 0) * 100) / 100
  const business = sessions.filter(s => s.purpose === 'business')
  return { total: sum(sessions), business: sum(business), businessCount: business.length }
}

export function buildCsv(sessions) {
  const lines = [
    COLUMNS.map(cell).join(SEP),
    ...rowsFor(sessions).map(r => r.map(cell).join(SEP)),
  ]

  // The BOM is what makes Excel read it as UTF-8; without it "Privé" arrives
  // mangled, on the one screen where that looks unprofessional.
  return '﻿' + lines.join('\r\n') + '\r\n'
}

export function exportMonth(sessions, date = new Date()) {
  const rows = monthSessions(sessions, date)
  if (!rows.length) return 0

  const stamp = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
  download(
    new Blob([buildCsv(rows)], { type: 'text/csv;charset=utf-8' }),
    `ParkMatiq_kostenschatting_${stamp}.csv`,
  )
  return rows.length
}
