// One month of sessions as a spreadsheet, for the person who has to file them.
//
// This is not the AVG export in dataExport.js: that one is everything the app
// holds, as JSON, for portability. This is the bookkeeping view — one row per
// session, privé and zakelijk labelled, totals at the bottom — so a month can
// be claimed back without opening twenty PDF receipts.

import { sessionCost } from '../services/tariffs'
import { purposeLabel } from './purpose'
import { download } from './dataExport'

const COLUMNS = [
  'Datum', 'Starttijd', 'Eindtijd', 'Duur (min)', 'Kenteken',
  'Zone', 'Zone-ID', 'Doel', 'Tarief/uur', 'Bedrag (EUR)',
]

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

function rowsFor(sessions) {
  return sessions.map(s => {
    const start = new Date(s.startTime)
    const end = s.endTime ? new Date(s.endTime) : null
    const time = d => d
      ? d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })
      : ''
    return [
      start.toLocaleDateString('nl-NL'),
      time(start),
      time(end),
      Math.round((s.duration || 0) / 60),
      s.plate || '',
      s.zoneDesc || '',
      s.zoneId || '',
      purposeLabel(s.purpose),
      s.rate != null ? euro(s.rate) : '',
      euro(sessionCost(s)),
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

export function buildCsv(sessions) {
  const rows = rowsFor(sessions)
  const total = sessions.reduce((sum, s) => sum + sessionCost(s), 0)
  const business = sessions.filter(s => s.purpose === 'business')
  const businessTotal = business.reduce((sum, s) => sum + sessionCost(s), 0)

  const lines = [
    COLUMNS.map(cell).join(SEP),
    ...rows.map(r => r.map(cell).join(SEP)),
    '',
    // Both totals, because the business one is the number being claimed and
    // nobody should have to re-add the column to find it.
    [...Array(8).fill(''), cell('Totaal'), cell(euro(total))].join(SEP),
    [...Array(8).fill(''), cell(`Totaal zakelijk (${business.length})`), cell(euro(businessTotal))].join(SEP),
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
    `ParkMatiq_parkeerkosten_${stamp}.csv`,
  )
  return rows.length
}
