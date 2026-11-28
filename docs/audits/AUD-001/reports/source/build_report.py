#!/usr/bin/env python3
"""Builds reports/ParkMatiq-AUD-001-Partner-Report.docx (editable Word, real heading styles,
page numbers, alt text). Content follows templates/PARTNER-REPORT-OUTLINE.md; counts and
the register are read from FINDINGS.csv, COVERAGE.csv and REMEDIATION-BACKLOG.csv.
Run from docs/audits/AUD-001 after diagrams.py + render_diagrams.cjs."""
import csv, os
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.section import WD_ORIENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

A = os.getcwd()
F = list(csv.DictReader(open(f"{A}/reports/FINDINGS.csv")))
COV = list(csv.DictReader(open(f"{A}/COVERAGE.csv")))
BL = {r["finding_id"]: r for r in csv.DictReader(open(f"{A}/reports/REMEDIATION-BACKLOG.csv"))}
sev = lambda s: sum(f["severity"] == s for f in F)
cov = lambda s: sum(c["status"] == s for c in COV)
blockers = [f for f in F if f["release_blocker"] == "yes"]
NAVY = RGBColor(0x00, 0x2D, 0x72); INK = RGBColor(0x0B, 0x1F, 0x3A); RED = RGBColor(0xB4, 0x23, 0x18); SLATE = RGBColor(0x4A, 0x5B, 0x78)

doc = Document()
sec = doc.sections[0]; sec.page_width, sec.page_height = Cm(21), Cm(29.7)
for m in ("left_margin", "right_margin"): setattr(sec, m, Cm(2.2))
sec.top_margin, sec.bottom_margin = Cm(2.0), Cm(2.0)
st = doc.styles
st["Normal"].font.name = "Calibri"; st["Normal"].font.size = Pt(11); st["Normal"].font.color.rgb = INK
st["Normal"].element.rPr.rFonts.set(qn("w:eastAsia"), "Calibri")
st["Normal"].paragraph_format.space_after = Pt(6); st["Normal"].paragraph_format.line_spacing = 1.15
for name, size in (("Title", 30), ("Heading 1", 18), ("Heading 2", 14), ("Heading 3", 12)):
    s = st[name]; s.font.name = "Calibri"; s.font.size = Pt(size); s.font.bold = True; s.font.color.rgb = NAVY
    rpr = s.element.get_or_add_rPr(); rf = rpr.find(qn("w:rFonts"))
    if rf is None: rf = OxmlElement("w:rFonts"); rpr.append(rf)
    for k in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"): rf.set(qn(k), "Calibri")
    s.paragraph_format.space_before = Pt(14 if name == "Heading 1" else 10); s.paragraph_format.space_after = Pt(6)
    s.paragraph_format.keep_with_next = True
doc.core_properties.title = "ParkMatiq AUD-001 Partner Report"; doc.core_properties.author = "AUD-001 (Claude Code)"
doc.core_properties.subject = "Audit of ParkMatiq at baseline c49bdea"; doc.core_properties.language = "en-GB"

def field(par, instr):
    r = par.add_run(); b = OxmlElement("w:fldChar"); b.set(qn("w:fldCharType"), "begin"); r._r.append(b)
    r2 = par.add_run(); t = OxmlElement("w:instrText"); t.set(qn("xml:space"), "preserve"); t.text = instr; r2._r.append(t)
    r3 = par.add_run(); s = OxmlElement("w:fldChar"); s.set(qn("w:fldCharType"), "separate"); r3._r.append(s)
    r4 = par.add_run("1"); r5 = par.add_run(); e = OxmlElement("w:fldChar"); e.set(qn("w:fldCharType"), "end"); r5._r.append(e)
fp = sec.footer.paragraphs[0]; fp.text = "ParkMatiq · AUD-001 (revised) · baseline c49bdea · re-review pending · page "
field(fp, "PAGE"); fp.runs[0].font.size = Pt(9); fp.runs[0].font.color.rgb = SLATE
sec.different_first_page_header_footer = True

def shade(cell, hex_):
    tcPr = cell._tc.get_or_add_tcPr(); sh = OxmlElement("w:shd"); sh.set(qn("w:val"), "clear"); sh.set(qn("w:color"), "auto"); sh.set(qn("w:fill"), hex_); tcPr.append(sh)
def table(headers, rows, widths, header_fill="002D72", font=10):
    t = doc.add_table(rows=1, cols=len(headers)); t.style = "Table Grid"; t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, h in enumerate(headers):
        c = t.rows[0].cells[i]; c.text = ""; r = c.paragraphs[0].add_run(h); r.bold = True; r.font.size = Pt(font); r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF); shade(c, header_fill)
    trPr = t.rows[0]._tr.get_or_add_trPr(); th = OxmlElement("w:tblHeader"); th.set(qn("w:val"), "true"); trPr.append(th)
    for row in rows:
        cells = t.add_row().cells
        for i, v in enumerate(row):
            cells[i].text = ""; p = cells[i].paragraphs[0]; p.paragraph_format.space_after = Pt(0)
            if isinstance(v, tuple): r = p.add_run(v[0]); r.bold = True; r.font.color.rgb = v[1]
            else: r = p.add_run(str(v))
            r.font.size = Pt(font)
    t.autofit = False
    tblPr = t._tbl.tblPr; lay = OxmlElement("w:tblLayout"); lay.set(qn("w:type"), "fixed"); tblPr.append(lay)
    for gc, w in zip(t._tbl.tblGrid.findall(qn("w:gridCol")), widths): gc.set(qn("w:w"), str(int(Cm(w).twips)))
    for row in t.rows:
        for i, w in enumerate(widths): row.cells[i].width = Cm(w)
        tr = row._tr.get_or_add_trPr(); cs = OxmlElement("w:cantSplit"); cs.set(qn("w:val"), "true"); tr.append(cs)
    doc.add_paragraph()
    return t
def picture(path, width_cm, alt, caption):
    doc.add_picture(path, width=Cm(width_cm)); p = doc.paragraphs[-1]; p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    docpr = p._p.xpath(".//wp:docPr")[0]; docpr.set("descr", alt); docpr.set("title", caption)
    c = doc.add_paragraph(caption); c.alignment = WD_ALIGN_PARAGRAPH.CENTER; c.runs[0].italic = True; c.runs[0].font.size = Pt(9.5); c.runs[0].font.color.rgb = SLATE
def bullets(items):
    for it in items:
        p = doc.add_paragraph(style="List Bullet")
        if isinstance(it, tuple): r = p.add_run(it[0]); r.bold = True; p.add_run(it[1])
        else: p.add_run(it)
H = doc.add_heading
SEVCOL = {"High": RED, "Medium": RGBColor(0xA1, 0x5C, 0x07), "Low": SLATE, "Informational": SLATE}

# ── CP1 data ────────────────────────────────────────────────────────────────
import collections
REL = ["demo", "public", "account", "native", "paid"]
RN = {"demo": "Informed closed demo (no accounts)", "public": "Public price/timing assistant (no accounts, no payment)", "account": "Public with accounts and sync", "native": "App-store apps (Android/iOS)", "paid": "Paid parking service"}
sid = lambda f: f["id"].replace("AUD-001-", "")
Bk = {r: [sid(f) for f in F if f[f"gate_{r}"].startswith("B")] for r in REL}
Rk = {r: [sid(f) for f in F if f[f"gate_{r}"].startswith("R")] for r in REL}
conf = collections.Counter(f["confidence"] for f in F); ecl = collections.Counter(f["evidence_class"] for f in F)
def para(text, size=None, color=None, bold=False, italic=False):
    p = doc.add_paragraph(); r = p.add_run(text); r.bold = bold; r.italic = italic
    if size: r.font.size = Pt(size)
    if color: r.font.color.rgb = color
    return p
def ev(text): return para(text, 9.5, SLATE)

# ── Cover ───────────────────────────────────────────────────────────────────
doc.add_paragraph()
doc.add_paragraph("ParkMatiq audit", style="Title")
para("Is the app ready for drivers? Partner report — revised", 18, SLATE)
doc.add_paragraph()
table(["Item", "Detail"], [
    ["Audit", "AUD-001 — technical audit of the ParkMatiq app (revised after an independent quality review)"],
    ["Date", "28 November 2026"],
    ["Code version", "c49bdea6589d56bb5939662ae4930303526c5da9 (main)"],
    ["What was done", "Code read in full and tested on a local copy with invented test data. Nothing in the app was changed or fixed."],
    ["Limits", "No live database, no real phones, no provider contracts, no payment provider, no legal review. Those checks are marked blocked."],
    ["Status", "Revised audit ready for independent re-review. Fixes need owner approval."],
], [4, 12.5], font=10.5)
ev("Technical source of truth: reports/TECHNICAL-REPORT.md. Finding IDs (F###) and evidence IDs (E###) refer to AUD-001-F### and AUD-001-E### records. The earlier version of this report is kept in reports/history/.")
H("Contents", 2)
for line in ["1. Executive summary", "2. What works, and how far that goes", "3. How the app works", "4. The most important risks", "5. What was covered and what was not", "6. Proposed priorities", "7. Release gates", "8. Decisions needed from partners", "Appendices: method · glossary · finding register with evidence references"]:
    doc.add_paragraph(line, style="List Bullet")
doc.add_page_break()

# ── 1 Executive summary ─────────────────────────────────────────────────────
H("1. Executive summary", 1)
doc.add_paragraph("ParkMatiq is a phone app (a web app that can be installed) that shows what street parking costs in the Netherlands, times a parking stay per minute, keeps a history and produces a PDF receipt. Accounts with cloud sync are optional. The app does not pay for parking: amounts it shows are estimates based on open data.")
doc.add_paragraph(f"The audit found {len(F)} issues ('findings'): {sev('High')} High, {sev('Medium')} Medium, {sev('Low')} Low and {sev('Informational')} Informational. "
                  f"Whether an issue blocks a release depends on the kind of release: none blocks a closed demo with informed testers, {len(Bk['public'])} block a public version without accounts, and {len(Bk['paid'])} block a paid parking service.")
H("What partners need to know", 2)
bullets([("Nothing is paid. ", "The app and its PDF look like paid parking ('Parkeerbewijs', 'Totaalbedrag', a sample bank card during set-up), but no money goes to any municipality. Drivers could be fined (F001)."),
         ("Some 'free' messages are wrong. ", "A resident permit is accepted in other municipalities with the same zone code (F002), and places without price data can be shown as free (F004)."),
         ("Accounts and offline use do not mix safely yet. ", "In a simulation of the online database, a stopped session came back and a running one disappeared after the phone had been offline (F003). This still needs confirming on a real test database."),
         ("Some checks need access we did not have. ", f"{cov('blocked')} of {len(COV)} checks are blocked: a test database, real phones, provider terms, a screen reader and other browsers.")])
H("What partners need to decide", 2)
bullets(["Is ParkMatiq a price helper, or a product that pays for parking? (F001)",
         "What may the app say where it has no data: 'free' or 'check the sign'? (F004)",
         "Which remaining risks you accept for the release you choose (section 7), and who provides test access."])

# ── 2 What works ────────────────────────────────────────────────────────────
H("2. What works, and how far that goes", 1)
doc.add_paragraph("Each strength below says exactly what was tested. Where something was only read in the code, or only tried against a simulation, that is stated.")
strengths = [
 ("Per-minute prices are calculated correctly when the phone is set to Dutch time.", "Tested at minute boundaries, midnight, New Year and both clock changes. Not true for phones set to another time zone (F005) or for two Oss zones with duplicated data (F006).", "E023"),
 ("A running session survives closing the app, reopening it offline and an app update.", "Start time, price basis and cost stay the same. Tested in Chrome on a local copy.", "E026, E027"),
 ("Old sessions keep the price they started with when price data changes.", "Tested by changing the price data mid-session; the new data was shown for new sessions only.", "E026"),
 ("If the price file cannot be loaded, the app says 'tarief onbekend' (unknown).", "This covers a failed download only. Where the file loads but has no zone near you, the app can still say 'free' (F004).", "E026, E024"),
 ("If the driver refuses location access, the app says the price is unknown and charges nothing.", "Tested in the browser; not on phones.", "E026"),
 ("The database rules written in the code keep each user's data separate.", "This is what the repository says. The live database was not available to test.", "E010"),
 ("On a shared phone, a second account does not see the previous user's history.", "Tested against a simulation of the online database, not the real one.", "E025"),
 ("No advertising or tracking software was found.", "Fonts are bundled. In our test journeys only map tiles were requested from outside. Address search (sends the typed text to OpenStreetMap) and the charging-point layer were not exercised.", "E001, E026"),
]
for head, scope, e in strengths:
    p = doc.add_paragraph(style="List Bullet"); r = p.add_run(head + " "); r.bold = True; p.add_run(scope + " "); r2 = p.add_run(f"({e})"); r2.font.color.rgb = SLATE

# ── 3 Journey and system ────────────────────────────────────────────────────
H("3. How the app works", 1)
H("The driver journey", 2)
doc.add_paragraph("A driver opens the map, sees the price, starts a session, stops it, gets a receipt and can look back at their history. The red boxes show where the main risks sit.")
picture(f"{A}/reports/source/diagrams/journey.png", 16.5, "Six-step driver journey: find spot, see price, start, stop, receipt, history. Risk boxes: at see price, free may be a guess and permit in wrong city (F004, F002); at start, offline use can revive or delete a session (F003, F009); at receipt, looks like paid parking (F001, F021); at history, savings can be negative (F008).", "Figure 1 — Driver journey and where the main risks sit")
H("The system in one picture", 2)
doc.add_paragraph("ParkMatiq has no server of its own. The app runs on the phone and stores the history there first. Prices come from a copy of national RDW open data from 2 August 2026, shipped inside the app. Optional accounts copy data to Supabase, a hosted database. Maps, address search and EV charge points come from outside providers. There is no connection to any payment provider.")
picture(f"{A}/reports/source/diagrams/arch.png", 15.5, "System diagram: the driver's phone runs the app, stores history locally and contains a copy of RDW price data from 2 August 2026. It connects to optional Supabase accounts and sync, and to map, address search and EV charge point providers. Payment to a municipality or licensed provider is not built.", "Figure 2 — Simple system and data-flow diagram")

# ── 4 Main risks ────────────────────────────────────────────────────────────
H("4. The most important risks", 1)
highs = [
 ("F001", "Drivers can think they have paid when they have not.", "The set-up screens show a sample bank card and say the app can pay the meter; the PDF is titled 'Parkeerbewijs' with a total amount. Nothing is paid. Risk: fines and complaints."),
 ("F002", "A resident permit is accepted in the wrong municipality.", "Zone codes like 'C' repeat across municipalities, and the app matches on the code alone. Checking every combination in the price data found 465 such cases across 147 pairs of municipalities. Risk: a permit holder is told parking is free and is fined."),
 ("F003", "With accounts, offline use can bring back a stopped session or delete a running one.", "Shown in a simulation of the online database; settings changed offline were also undone. Still to be confirmed on a real test database. Risk: wrong running costs and lost records."),
 ("F004", "'Free parking here' can mean 'we have no data here'.", "Where no zone is near, the app says free. Special event and shopping-Sunday hours are ignored. How complete the national data is could not be checked. Risk: drivers rely on a gap in the data."),
]
for k, head, body in highs:
    H(f"{k} — {head}", 3); doc.add_paragraph(body)
H("Other significant risks", 2)
mids = [
 ("F005", "Prices are worked out in the phone's own time zone, not Dutch time; a phone set to another zone can get paid/free wrong."),
 ("F006", "Price data is not checked before release: two Oss zones show double cost, RDW test data is included, and the data is from August with no age warning."),
 ("F007", "A driver's own 'maximum per day' lowers the price the app records. Whether it should warn, stop or cap is your decision."),
 ("F009", "Sessions can be lost without warning: when logging out offline, when phone storage is full, or with two browser tabs."),
 ("F010", "The Android/iOS versions are not ready and use a library version with a known critical security issue."),
 ("F016", "There are almost no automated tests, and changes go live without them."),
 ("F017", "The code repository contains no monitoring, backup or restore set-up; arrangements outside it (for example in the hosting dashboard) were not checked."),
 ("F018", "The app stores exact parking locations with no deletion period in its code; whether the hosted database removes them, and where it is hosted, was not checked. The privacy text has not had a legal review."),
 ("F019", "On a slow connection the first price took about 22 seconds locally, or about 7 seconds with compression (measured locally, not on the live site)."),
]
table(["ID", "What happens"], [[k, t] for k, t in mids], [1.4, 15.1], font=10.5)
ev("Lower-impact items (F008, F011–F015, F020–F023) are listed in Appendix C. Confidence: 'confirmed' = shown by a test or by the code itself; 'probable' = strong evidence but a live check is missing; 'unverified' = could not be checked.")

# ── 5 Coverage ──────────────────────────────────────────────────────────────
H("5. What was covered and what was not", 1)
doc.add_paragraph(f"The 15 audit areas were split into {len(COV)} specific checks. {cov('verified')} were answered with evidence, {cov('partial')} only partly and {cov('blocked')} were blocked because access was missing. After the independent review some checks were split so that tested and untested behaviour are no longer mixed, and a few were downgraded where only the code had been read.")
picture(f"{A}/reports/source/diagrams/coverage.png", 15.5, f"Bar chart of checks per area: verified, partial and blocked. Totals {cov('verified')} verified, {cov('partial')} partial, {cov('blocked')} blocked. Native app has the most blocked checks.", "Figure 3 — Checks per area by status")
H("What could not be checked yet", 2)
bullets([("Live database: ", "access rules, login, password reset, deletion, backups — needs a disposable test project."),
         ("Phones: ", "Android and iPhone behaviour — needs test devices and build tools."),
         ("Providers: ", "terms for maps, address search and EV data, and how complete the national price data is — needs owner confirmation."),
         ("Live website: ", "security headers and real loading speed — needs your permission to inspect it."),
         ("People and browsers: ", "screen-reader use, Safari and Firefox — needs a manual test.")])

# ── 6 Roadmap ───────────────────────────────────────────────────────────────
H("6. Proposed priorities", 1)
doc.add_paragraph("These are proposals only; none has been approved or started. Every item has a precise acceptance test in reports/REMEDIATION-BACKLOG.csv, so a fix can be checked independently. Effort ranges are rough and are not cost or date estimates.")
themes = [("P0 — before any public use", "Honest wording about payment, the permit fix, safe offline sync, no 'free' from missing data, and tests that must pass before every release."),
          ("P1 — before a wider launch", "Dutch-time pricing, checked price data, your decision on the personal day maximum, no silent data loss, native readiness, operations and privacy retention."),
          ("P2 — quality", "Savings insight, library updates, accessibility, complete export and deletion, loading speed, provider terms."),
          ("P3 — polish", "Browser security policy, login details, documentation, receipt rate line, number parsing and rounding rules.")]
for h_, t_ in themes:
    p = doc.add_paragraph(style="List Bullet"); r = p.add_run(h_ + ": "); r.bold = True; p.add_run(t_)

# ── 7 Release gates ─────────────────────────────────────────────────────────
H("7. Release gates", 1)
doc.add_paragraph("Readiness depends on the kind of release. A release is ready only when its blocking findings pass their acceptance tests and someone with the authority to do so has explicitly accepted each remaining risk. The audit accepts no risk on your behalf.")
picture(f"{A}/reports/source/diagrams/gates.png", 16, "Release readiness by type: informed closed demo only with conditions (no blocking findings); public assistant not ready (5 blocking); with accounts not ready (8 blocking); app-store apps not ready (9 blocking); paid parking service not ready (16 blocking).", "Figure 4 — Readiness by type of release")
rows = []
extra = {"demo": "Testers told in writing that nothing is paid", "public": "Legal review of the privacy text", "account": "Tests on a real test database", "native": "Tests on real phones", "paid": "A licensed payment partner, legal review, rounding rules and everything above"}
for r in REL: rows.append([RN[r], ", ".join(Bk[r]) or "none", extra[r]])
table(["Release type", "Blocking findings", "Also needed"], rows, [5.3, 6.2, 5], font=10)
H("Three risks to weigh carefully", 2)
bullets([("Time zone (F005): ", "blocks a paid service. For other releases it is a remaining risk for phones not set to Dutch time; the product owner must accept it or have it fixed."),
         ("Price data checks (F006): ", "blocks a paid service. For other releases the product owner and data owner must accept double prices in two Oss zones, test zones and data age."),
         ("Silent data loss (F009): ", "blocks account, app-store and paid releases. For a demo or the no-accounts version it is a rarer remaining risk the product owner must accept.")])

# ── 8 Decisions ─────────────────────────────────────────────────────────────
H("8. Decisions needed from partners", 1)
for d in ["Product scope: price and timing helper, or paying for parking through a licensed provider? (F001)",
          "Wording where data is missing: 'free' or 'check the sign'? (F004)",
          "Personal day maximum: a warning, stopping the session, or a cap on the recorded price? (F007)",
          "Rounding of amounts and the longest allowed session. (F023)",
          "How long to keep exact parking locations. Requires legal advice. (F018)",
          "Which remaining risks you accept for the release you choose. (section 7)",
          "Access: a disposable test database, test phones, provider terms; an operations owner (F017); the loading-time target (F019)."]:
    doc.add_paragraph(d, style="List Number")

# ── Appendices ──────────────────────────────────────────────────────────────
H("Appendix A — Method", 1)
doc.add_paragraph("The audit followed the AUD-001 framework in phases P00–P06, followed by a correction pass after the independent review. All 81 application files were read. Tests ran only on a local copy with invented drivers, plates and locations; the test browser could not reach any outside service. Purpose-built test scripts in the audit folder (evidence/harnesses) now stop with an error when the app behaves differently from what is expected, so they can be reused as regression tests. The app's own code was not modified. Tools: Node.js 22, Chromium 158 with Playwright, axe-core 4.10.3, Python 3.13.")
doc.add_paragraph(f"How findings are supported: {ecl['exec']} by tests on the app itself, {ecl['sim']} by a test against a simulated online database, {ecl['tool']} by tool output or build inspection, {ecl['static']} by reading the code only, and {ecl['external']} by outside sources only.")
H("Appendix B — Glossary", 1)
table(["Term", "Meaning"], [
    ["RDW open data", "National Dutch dataset of parking zones and tariffs that the app copies"],
    ["Supabase", "Hosted database and login service used for optional accounts"],
    ["Simulated database", "A stand-in for Supabase used in tests; it behaves like the real one in the ways described in the audit, but is not the real service"],
    ["Sync", "Copying data between the phone and the online database"],
    ["PWA", "A website that can be installed and work offline"],
    ["Release blocker", "A finding that must be fixed before a given type of release"],
    ["Remaining risk", "A known problem that does not block a release but must be explicitly accepted by a named person"],
    ["Parkeerbewijs, Totaalbedrag", "Dutch app/receipt labels: 'parking proof/receipt', 'total amount'"],
    ["Tarief onbekend, Gratis", "Dutch app labels: 'tariff unknown', 'free'"],
], [4.5, 12], font=10)
doc.add_page_break()
H("Appendix C — Finding register and evidence references", 1)
doc.add_paragraph("Evidence records are in evidence/AUD-001-E###.md with exact commands, environment, expected and actual results; raw logs are in evidence/logs/ and evidence/logs/cp1/.")
table(["ID", "Title", "Severity", "Confidence", "Evidence"],
      [[sid(f), f["title"], (f["severity"], SEVCOL[f["severity"]]), f["confidence"], f["evidence_ids"].replace("AUD-001-", "").replace(";", ", ")] for f in F],
      [1.2, 8.0, 2.4, 2.1, 2.8], font=9.5)

out = f"{A}/reports/ParkMatiq-AUD-001-Partner-Report.docx"; doc.save(out); print("wrote", out)
