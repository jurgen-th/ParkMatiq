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
doc.core_properties.subject = "Audit of ParkMatiq at code version 0c905ef (edition 2)"; doc.core_properties.language = "en-GB"

def field(par, instr):
    r = par.add_run(); b = OxmlElement("w:fldChar"); b.set(qn("w:fldCharType"), "begin"); r._r.append(b)
    r2 = par.add_run(); t = OxmlElement("w:instrText"); t.set(qn("xml:space"), "preserve"); t.text = instr; r2._r.append(t)
    r3 = par.add_run(); s = OxmlElement("w:fldChar"); s.set(qn("w:fldCharType"), "separate"); r3._r.append(s)
    r4 = par.add_run("1"); r5 = par.add_run(); e = OxmlElement("w:fldChar"); e.set(qn("w:fldCharType"), "end"); r5._r.append(e)
fp = sec.footer.paragraphs[0]; fp.text = "ParkMatiq · AUD-001 edition 2 · code version 0c905ef · independent review pending · page "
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

# ── Register data ───────────────────────────────────────────────────────────
import collections
REL = ["demo", "public", "account", "native", "paid"]
RN = {"demo": "Informed closed demo", "public": "Public price/timing assistant (no accounts, no payment)", "account": "Public with accounts and sync", "native": "App-store apps (Android/iOS)", "paid": "Paid parking service"}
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
para("Is the app ready for the public? Partner report — edition 2", 18, SLATE)
doc.add_paragraph()
table(["Item", "Detail"], [
    ["Audit", "AUD-001, edition 2 — a full re-audit of the current ParkMatiq app. It replaces the earlier edition, which looked at an older version."],
    ["Date", "7 December 2026"],
    ["Code version", "0c905ef2b47b1adc27818d3e06517a774b5906a5 (main)"],
    ["What was done", "All code read; the app and its presentation version tested on a local copy with invented test data. Nothing in the app was changed or fixed."],
    ["Limits", "No live database, live website, real phones, provider contracts, payment provider or legal review. Those checks are marked blocked."],
    ["Status", "Ready for independent review. Every fix needs owner approval."],
], [4, 12.5], font=10.5)
ev("Technical source of truth: reports/TECHNICAL-REPORT.md. Finding IDs (F###) and evidence IDs (E###) refer to AUD-001-F### and AUD-001-E### records. Edition-2 IDs are new and do not match the earlier edition.")
H("Contents", 2)
for line in ["1. Executive summary", "2. What works, and how far that goes", "3. How the app works", "4. The most important risks", "5. The presentation version and developer tools", "6. What was covered and what was not", "7. Proposed priorities", "8. Release gates", "9. Decisions needed from partners", "Appendices: method · glossary · finding register with evidence references"]:
    doc.add_paragraph(line, style="List Bullet")
doc.add_page_break()

# ── 1 Executive summary ─────────────────────────────────────────────────────
H("1. Executive summary", 1)
doc.add_paragraph("ParkMatiq is a phone app (a website that can be installed) that shows what street parking costs in the Netherlands, times a parking stay per minute, keeps a history, and produces a PDF receipt and a monthly export for bookkeeping. While the app is open it can now suggest starting or stopping a session when the phone notices the car has parked or is driving again. Accounts with cloud sync are optional. The app does not pay for parking: amounts it shows are estimates from open data.")
doc.add_paragraph(f"Since the last audit a second version of the app is published next to the real one: a presentation version with invented history, a simulated car and a developer panel. This edition audits both. It found {len(F)} issues ('findings'): {sev('High')} High, {sev('Medium')} Medium, {sev('Low')} Low and {sev('Informational')} Informational. "
                  f"None blocks a closed demo with informed testers; {len(Bk['public'])} block a public version without accounts, and {len(Bk['paid'])} block a paid parking service.")
H("What partners need to know", 2)
bullets([("Nothing is paid, but the app looks as if it is. ", "The receipt is titled 'Parkeerbewijs', the new bookkeeping export lists each stay as a parking expense, and set-up still shows a sample bank card. None of it says that nothing was paid (F001)."),
         ("The presentation version can damage real users' data. ", "It is published on the same web address as the app, so a phone shares one storage between them. Opening it once deleted a running session, replaced the driver's profile and settings and added 18 invented parking stays; its 'wipe' button deleted real history. With accounts switched on, the invented stays were copied into the user's account in our simulation (F002)."),
         ("Developer tools are reachable by anyone. ", "The presentation version has a 'DEV' button that fakes driving and changes timings, and the real app still labels prices 'demo' (F006). The real app itself contains none of the developer tools."),
         ("Some 'free' messages are wrong. ", "A resident permit is accepted in other municipalities (F003), and places without price data can be shown as free (F005)."),
         ("Accounts and offline use do not mix safely yet. ", "In a simulated online database, stopped sessions came back and running ones disappeared after offline use (F004)."),
         ("Some checks need access we did not have. ", f"{cov('blocked')} of {len(COV)} checks are blocked: a test database, the live website, real phones, provider terms, a screen reader and other browsers.")])
H("What partners need to decide", 2)
bullets(["Is ParkMatiq a price helper, or a product that pays for parking? (F001)",
         "Do you want a public demo at all, and if so, where should it live so that it cannot touch real users? (F002, F006)",
         "What may the app say where it has no data: 'free' or 'check the sign'? (F005)",
         "Which remaining risks you accept for the release you choose (section 8), and who provides test access."])

# ── 2 What works ────────────────────────────────────────────────────────────
H("2. What works, and how far that goes", 1)
doc.add_paragraph("Each strength below says exactly what was tested. Where something was only read in the code, or only tried against a simulation, that is stated.")
strengths = [
 ("Per-minute prices are correct when the phone is set to Dutch time.", "Tested at minute boundaries, midnight, New Year and both clock changes. Not true for phones set to another time zone (F007) or for two Oss zones with duplicated data (F008).", "E006"),
 ("A running session survives closing the app, reopening it offline and an app update.", "Start time, price basis and cost stay the same. Tested in Chrome on a local copy.", "E011, E013"),
 ("Old sessions keep the price they started with when price data changes.", "Tested by changing the price data mid-session.", "E011"),
 ("If prices cannot be loaded, or location is refused, the app says the price is unknown and charges nothing.", "This covers a failed download and refused location. Where the data has no zone nearby, the app can still say 'free' (F005).", "E011"),
 ("The real app contains none of the developer tools.", "No developer button, invented history, fake location or fake notifications were found in the real app's code package or on its screens. The problems are in how the separate presentation version is published (section 5).", "E018, E011"),
 ("Parking suggestions behave as described.", "On simulated car journeys the app asked once to start after parking, not at all when the driver had chosen 'never ask', not from a phone lying still or from walking, and once to stop when driving with a session open. Tested with simulated location data; foreground only.", "E017"),
 ("The database rules written in the code keep each user's data separate.", "This is what the repository says. The live database was not available.", "E010"),
 ("No advertising or tracking software was found.", "Fonts are bundled; the last known position is kept on the phone only, rounded to about 100 m (but see F014 on deletion).", "E001, E019"),
]
for head, scope, e in strengths:
    p = doc.add_paragraph(style="List Bullet"); r = p.add_run(head + " "); r.bold = True; p.add_run(scope + " "); r2 = p.add_run(f"({e})"); r2.font.color.rgb = SLATE

# ── 3 Journey and system ────────────────────────────────────────────────────
H("3. How the app works", 1)
H("The driver journey", 2)
doc.add_paragraph("A driver opens the map, sees the price, starts a session, stops it, gets a receipt and looks back at their history. The red boxes show where the main risks sit.")
picture(f"{A}/reports/source/diagrams/journey.png", 16.5, "Six-step driver journey: find spot, see price, start, stop, receipt, history. Risk boxes: at find spot, opening the presentation version on the same phone overwrites real data (F002); at see price, free may be a guess and permit accepted in the wrong city (F005, F003); at start, offline use can revive or delete a session (F004, F011); at receipt, looks like paid parking (F001, F024); at history, savings can be negative (F010).", "Figure 1 — Driver journey and where the main risks sit")
H("The system in one picture", 2)
doc.add_paragraph("ParkMatiq has no server of its own. The app runs on the phone and stores history there first. Prices come from a copy of national RDW open data from 2 August 2026, shipped inside the app. Optional accounts copy data to Supabase, a hosted database. Maps come from Esri, address search from PDOK and OpenStreetMap, charge points from Open Charge Map. There is no connection to any payment provider. The presentation version is published under /demo/ on the same web address as the app.")
picture(f"{A}/reports/source/diagrams/arch.png", 15.5, "System diagram: the driver's phone runs the app, stores history locally and holds a copy of RDW price data from 2 August 2026. It connects to optional Supabase accounts, to Esri maps, PDOK and Nominatim search and Open Charge Map. A red box shows the presentation version at /demo/, on the same web address, sharing the phone's storage with the real app (F002, F006). Payment to a municipality or licensed provider is not built (F001).", "Figure 2 — Simple system and data-flow diagram")

# ── 4 Main risks ────────────────────────────────────────────────────────────
H("4. The most important risks", 1)
highs = [
 ("F001", "Drivers and bookkeepers can think parking was paid when it was not.", "The receipt says 'Parkeerbewijs' and 'per minuut afgerekend'; the new monthly export lists each stay as a parking expense with an amount; set-up shows a sample bank card. Nothing is paid and none of these say so. Risk: fines, complaints, and expenses booked that never happened."),
 ("F002", "The presentation version can delete and overwrite a real driver's data.", "See section 5. Risk: a driver who taps a demo link on their own phone loses a running session and finds invented stays in their history — and, with accounts on, in their account."),
 ("F003", "A resident permit is accepted in the wrong municipality.", "Zone codes such as 'C' repeat across municipalities and the app matches on the code alone: 465 such cases across 147 pairs of municipalities. Risk: a permit holder is told parking is free and is fined."),
 ("F004", "With accounts, offline use can bring back a stopped session or delete a running one.", "Shown with a simulated online database; offline settings changes were also undone. To be confirmed on a real test database."),
 ("F005", "'Free parking here' can mean 'we have no data here'.", "Where no zone is near, the app says free; special event and shopping-Sunday hours are ignored. Risk: drivers rely on a gap in the data."),
]
for k, head, body in highs:
    H(f"{k} — {head}", 3); doc.add_paragraph(body)
H("Other significant risks", 2)
mids = [(sid(f), f["title"]) for f in F if f["severity"] == "Medium"]
table(["ID", "What happens"], [[k, t] for k, t in mids], [1.4, 15.1], font=10.5)
ev("Lower-impact items (F020–F026) are listed in Appendix C. Confidence: 'confirmed' = shown by a test or by the code itself; 'probable' = strong evidence but a live check is missing; 'unverified' = could not be checked.")

# ── 5 Presentation version ──────────────────────────────────────────────────
H("5. The presentation version and developer tools", 1)
doc.add_paragraph("The code can be built in two ways. The normal build is the real app. A second build, meant for presentations, adds a month of invented parking history, a simulated car whose speed is set with a slider, notifications shown as on-screen messages, waiting times shortened from minutes to seconds, and a floating 'DEV' button that opens a developer panel ('drive', 'park', 'refill the month', 'wipe everything'). Every update of the website builds both and publishes the presentation build at /ParkMatiq/demo/, next to the real app at /ParkMatiq/.")
H("What is good", 2)
bullets(["The real app contains none of these tools: no developer button, invented history, fake location or fake notifications (E018, E011).",
         "The shortened waiting times can only be switched on by the presentation build; the real app never changes them (E017)."])
H("What goes wrong", 2)
doc.add_paragraph("Browsers keep one storage per web address, and both versions live on the same one and use the same storage names. We reproduced the published set-up on a local test server and found:")
table(["Test", "What happened", "Evidence"], [
    ["A driver with a running session opens /demo/", "The running session was deleted", "E012 T12-01"],
    ["Same driver, profile and settings", "Name and number plate replaced by the demo's, and a €17.50 daily maximum set", "E012 T12-02"],
    ["Same driver, history", "18 invented parking stays added to the real app", "E012 T12-03"],
    ["A driver with real history uses 'wipe everything' in the demo", "Real history deleted, then refilled with 18 invented stays", "E012 T12-04"],
    ["Signed-in driver after opening /demo/ (simulated database)", "The 18 invented stays were uploaded into the driver's account", "E009 S9"],
    ["Phone with the real app installed opens /demo/", "Blank page on the first visit: the real app's offline layer answers for /demo/; works after a reload", "E012 T12-05"],
], [5.2, 8.5, 2.8], font=9.5)
doc.add_paragraph("The project documentation says the real app 'is never the one carrying invented data'. That holds for the code package but not for a phone that also opens the demo, because the two share storage. Separately, the real app still shows prototype wording: the map legend says 'Tarieven indicatief · demo' and set-up shows a 'Demo' payment row (F006).")
ev("Whether accounts are switched on for the live website is set outside the code and was not visible to the audit; the account-upload step is therefore shown only in simulation (open question U4).")

# ── 6 Coverage ──────────────────────────────────────────────────────────────
H("6. What was covered and what was not", 1)
doc.add_paragraph(f"The 15 required audit areas, plus a new area for the presentation version and developer tools, were split into {len(COV)} specific checks. {cov('verified')} were answered with evidence, {cov('partial')} only partly and {cov('blocked')} were blocked because access was missing.")
picture(f"{A}/reports/source/diagrams/coverage.png", 15.5, f"Bar chart of checks per area: verified, partial and blocked. Totals {cov('verified')} verified, {cov('partial')} partial, {cov('blocked')} blocked. The native app area has the most blocked checks; the new demo tooling area has 8 verified checks.", "Figure 3 — Checks per area by status")
H("What could not be checked yet", 2)
bullets([("Live database: ", "access rules, login, password reset, deletion, backups — needs a disposable test project."),
         ("Live website: ", "whether accounts are switched on, what /demo/ serves today, security headers and loading speed — needs your check or permission."),
         ("Phones: ", "Android and iPhone behaviour — needs test devices and build tools."),
         ("Providers: ", "terms for Esri maps, PDOK and OpenStreetMap search and EV data, and completeness of the national price data."),
         ("People and browsers: ", "screen-reader use, Safari and Firefox — needs a manual test.")])

# ── 7 Roadmap ───────────────────────────────────────────────────────────────
H("7. Proposed priorities", 1)
doc.add_paragraph("These are proposals only; none has been approved or started. Every item has a precise acceptance test in reports/REMEDIATION-BACKLOG.csv, so a fix can be checked independently. Effort ranges are rough and are not cost or date estimates.")
byp = lambda p_: ", ".join(sid({"id": k}) for k, v in BL.items() if v["priority"] == p_)
themes = [(f"P0 — before any public use ({byp('P0')})", "Honest wording about payment; keep the presentation version away from real users' data and developer tools off the public site; the permit fix; safe offline sync; no 'free' from missing data; a correct privacy page; tests that must pass before every release."),
          (f"P1 — before a wider launch ({byp('P1')})", "Dutch-time pricing, checked price data, your decision on the personal day maximum, no silent data loss, native readiness, retention and operations."),
          (f"P2 — quality ({byp('P2')})", "Savings insight, accessibility, complete export and deletion, loading speed and offline prices, library updates, provider terms."),
          (f"P3 — polish ({byp('P3')})", "Browser security policy, login form, documentation, receipt rate line, number parsing and rounding rules.")]
for h_, t_ in themes:
    p = doc.add_paragraph(style="List Bullet"); r = p.add_run(h_ + ": "); r.bold = True; p.add_run(t_)

# ── 8 Release gates ─────────────────────────────────────────────────────────
H("8. Release gates", 1)
doc.add_paragraph("Readiness depends on the kind of release. A release is ready only when its blocking findings pass their acceptance tests and someone with the authority to do so has explicitly accepted each remaining risk. The audit accepts no risk on your behalf.")
picture(f"{A}/reports/source/diagrams/gates.png", 16, f"Release readiness by type: informed closed demo only with conditions (no blocking findings); public assistant not ready ({len(Bk['public'])} blocking); with accounts not ready ({len(Bk['account'])}); app-store apps not ready ({len(Bk['native'])}); paid parking service not ready ({len(Bk['paid'])}).", "Figure 4 — Readiness by type of release")
rows = []
extra = {"demo": "Testers told in writing that nothing is paid, and not to open /demo/ in the browser where they use the real app", "public": "Presentation version moved off the app's web address; legal review of the privacy text; provider terms", "account": "Tests on a real test database; monitoring and restore", "native": "Tests on real phones", "paid": "A licensed payment partner, legal review, rounding rules and everything above"}
for r in REL: rows.append([RN[r], ", ".join(Bk[r]) or "none", extra[r]])
table(["Release type", "Blocking findings", "Also needed"], rows, [4.8, 6.5, 5.2], font=10)
H("Remaining risks to weigh", 2)
bullets([("Time zone (F007): ", "blocks a paid service; for other releases, phones not set to Dutch time see shifted paid hours — accept or fix."),
         ("Price data checks (F008): ", "blocks a paid service; elsewhere double prices in two Oss zones, test zones and data age must be accepted by the product and data owners."),
         ("Silent data loss (F011): ", "blocks account, app-store and paid releases; for a demo or a version without accounts it is a rarer risk the product owner must accept.")])

# ── 9 Decisions ─────────────────────────────────────────────────────────────
H("9. Decisions needed from partners", 1)
for d in ["Product scope: price and timing helper, or paying for parking through a licensed provider? (F001)",
          "A public demo: not at all, on a separate web address, or only on presenters' own devices? (F002, F006)",
          "Wording where data is missing: 'free' or 'check the sign'? (F005)",
          "Personal day maximum: a warning, stopping the session, or a cap on the recorded price? (F009)",
          "Rounding of amounts and the longest allowed session. (F025)",
          "How long to keep exact parking locations. Requires legal advice. (F016)",
          "Which remaining risks you accept for the release you choose. (section 8)",
          "Access: a disposable test database, test phones, provider terms; confirm whether accounts are on in the live app; an operations owner (F018); the loading-time target (F019)."]:
    doc.add_paragraph(d, style="List Number")

# ── Appendices ──────────────────────────────────────────────────────────────
H("Appendix A — Method", 1)
doc.add_paragraph("The audit followed the AUD-001 framework in phases P00–P06 against code version 0c905ef. All 93 application files were read. Tests ran only on a local copy with invented drivers, plates and locations; the test browser could not reach any outside service. The published website layout (app and presentation version on one address) was rebuilt on a local test server. Purpose-built test scripts in the audit folder (evidence/harnesses) stop with an error when the app behaves differently from what is expected, so they can be reused as regression tests. The app's own code was not modified. Tools: Node.js 22, Chromium 158 with Playwright, axe-core 4.10.3, Python 3.13.")
doc.add_paragraph(f"How findings are supported: {ecl['exec']} by tests on the app itself, {ecl['sim']} by a test against a simulated online database, {ecl['tool']} by tool output or build inspection, {ecl['static']} by reading the code only, and {ecl['external']} by outside sources only.")
H("Appendix B — Glossary", 1)
table(["Term", "Meaning"], [
    ["RDW open data", "National Dutch dataset of parking zones and tariffs that the app copies"],
    ["Supabase", "Hosted database and login service used for optional accounts"],
    ["Simulated database", "A stand-in for Supabase used in tests; it behaves like the real one in the ways described in the audit, but is not the real service"],
    ["Presentation version (/demo/)", "A second build of the app with invented data and developer tools, published next to the real app"],
    ["Web address / storage", "Browsers keep saved data per web address; two apps on the same address share it"],
    ["Offline layer (service worker)", "The part of an installable website that serves pages when there is no connection"],
    ["Release blocker", "A finding that must be fixed before a given type of release"],
    ["Remaining risk", "A known problem that does not block a release but must be explicitly accepted by a named person"],
    ["Parkeerbewijs, afgerekend, Gratis, Tarief onbekend", "Dutch app labels: 'parking proof', 'settled', 'free', 'tariff unknown'"],
], [4.8, 11.7], font=10)
doc.add_page_break()
H("Appendix C — Finding register and evidence references", 1)
doc.add_paragraph("Evidence records are in evidence/AUD-001-E###.md with exact commands, environment, expected and actual results; raw logs are in evidence/logs/.")
table(["ID", "Title", "Severity", "Confidence", "Evidence"],
      [[sid(f), f["title"], (f["severity"], SEVCOL[f["severity"]]), f["confidence"], f["evidence_ids"].replace("AUD-001-", "").replace(";", ", ")] for f in F],
      [1.2, 8.0, 2.4, 2.1, 2.8], font=9.5)

out = f"{A}/reports/ParkMatiq-AUD-001-Partner-Report.docx"; doc.save(out); print("wrote", out)
