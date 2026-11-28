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
fp = sec.footer.paragraphs[0]; fp.text = "ParkMatiq · AUD-001 · baseline c49bdea · independent review pending · page "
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

# ── Cover ───────────────────────────────────────────────────────────────────
for _ in range(1): doc.add_paragraph()
t = doc.add_paragraph("ParkMatiq audit", style="Title")
sub = doc.add_paragraph(); r = sub.add_run("Is the app ready for drivers? Partner report"); r.font.size = Pt(18); r.font.color.rgb = SLATE
doc.add_paragraph()
table(["Item", "Detail"], [
    ["Audit", "AUD-001 — technical audit of the ParkMatiq app"],
    ["Date", "28 November 2026"],
    ["Code version (baseline)", "c49bdea6589d56bb5939662ae4930303526c5da9 (main)"],
    ["What was done", "Code read in full and tested on a local copy with synthetic data. Nothing in the app was changed or fixed."],
    ["Limits of the evidence", "No live database, no real phones, no provider contracts, no payment provider, no legal review. Those checks are marked blocked."],
    ["Status", "Independent quality review pending. Fixes need owner approval."],
], [4.5, 12])
p = doc.add_paragraph(); r = p.add_run("Technical source of truth: reports/TECHNICAL-REPORT.md, findings/, evidence/. Finding IDs (F###) and evidence IDs (E###) in this report refer to AUD-001-F### and AUD-001-E### records."); r.font.size = Pt(9.5); r.font.color.rgb = SLATE

# ── Contents ────────────────────────────────────────────────────────────────
H("Contents", 2)
for line in ["1. Executive summary", "2. What already works well", "3. How the app works", "4. The most important risks in everyday language", "5. What was covered and what was not", "6. Proposed priorities", "7. Release gates and readiness", "8. Decisions and access needed from partners", "Appendix A — Method · B — Glossary · C — Full finding register · D — Evidence references"]:
    doc.add_paragraph(line, style="List Bullet")
doc.add_page_break()

# ── 1 Executive summary ─────────────────────────────────────────────────────
H("1. Executive summary", 1)
doc.add_paragraph("ParkMatiq is a phone app (a web app that can be installed) that shows what street parking costs in the Netherlands, times a parking stay per minute, keeps a history and produces a PDF receipt. Accounts with cloud sync are optional.")
doc.add_paragraph(f"The price engine itself works well. But the app is not ready for a public or paid launch. The audit found {len(F)} issues ('findings'): {sev('High')} High, {sev('Medium')} Medium, {sev('Low')} Low and {sev('Informational')} Informational. {len(blockers)} of them block at least one type of release.")
H("What partners need to know", 2)
bullets([("Nothing is paid. ", "The app looks like a paid parking app (a 'Parkeerbewijs' with a total amount, a sample bank card in the set-up screens), but no money goes to any municipality. Drivers could be fined (F001)."),
         ("Some 'free' messages are wrong. ", "A resident permit is accepted in the wrong city (F002), and places without data can be shown as free (F004)."),
         ("Offline use with accounts can corrupt sessions. ", "A stopped session can come back, or a running one can disappear, after the phone was offline (F003)."),
         ("Several checks could not be done. ", f"{cov('blocked')} of {len(COV)} checks need access we did not have: a test database, real phones, provider terms.")])
H("What partners need to decide", 2)
bullets(["Is ParkMatiq a price helper, or a product that pays for parking? (drives F001 and the choice of a licensed partner)",
         "What may the app say where it has no data: 'free' or 'check the sign'? (F004)",
         "Who provides a test database and test phones so the blocked checks can be completed?"])

# ── 2 What works ────────────────────────────────────────────────────────────
H("2. What already works well", 1)
doc.add_paragraph("These strengths were verified by tests, not just by reading the code. Evidence IDs are listed so they can be checked.")
table(["Strength", "Why it matters", "Evidence"], [
    ["Per-minute prices are correct in Dutch time, including at midnight, New Year and the clock changes", "The core promise ('pay only the minutes you use') is calculated correctly", "E006"],
    ["Live cost, summary and receipt agree (€3,21 for 30 minutes at €6,42 per hour)", "Drivers see one consistent amount", "E013"],
    ["If price data cannot load, the app says 'tarief onbekend' (unknown), not 'free'", "Avoids one way of giving a wrong free verdict", "E013"],
    ["Zone names from outside data cannot inject code into the app", "Protects against a common web attack", "E001, E008"],
    ["Database rules (as written) let each user see only their own data; the delete function is safe", "Basis for privacy between accounts (live check still pending)", "E010"],
    ["On a shared phone, a new account does not silently take over the previous user's history", "Protects a previous user's plate and locations", "E011"],
    ["No hidden trackers; fonts are bundled; only map tiles were requested from outside", "Less data shared with third parties", "E013, E016"],
], [6.2, 7.3, 3])

# ── 3 Journey and system ────────────────────────────────────────────────────
H("3. How the app works", 1)
H("The driver journey", 2)
doc.add_paragraph("A driver opens the map, sees the price at their location, starts a session, stops it when leaving, gets a receipt and can look back at their history. The red boxes show where the most important risks sit.")
picture(f"{A}/reports/source/diagrams/journey.png", 16.5, "Six-step driver journey: find spot, see price, start, stop, receipt, history. Risk boxes: at see price, free may be a guess and permit in wrong city (F004, F002); at start, offline use can revive or delete a session (F003, F009); at receipt, looks like paid parking (F001, F021); at history, savings can be negative (F008).", "Figure 1 — Driver journey and where the main risks sit")
H("The system in one picture", 2)
doc.add_paragraph("ParkMatiq has no server of its own. The app runs on the phone and stores the history there first. Prices come from a copy of national RDW open data from 2 August 2026 that is shipped inside the app. Optional accounts copy data to Supabase, a hosted database. Maps, address search and EV charge points come from outside providers. There is no connection to any payment provider.")
picture(f"{A}/reports/source/diagrams/arch.png", 16.5, "System diagram: the driver's phone runs the app, stores history locally and contains a copy of RDW price data from 2 August 2026. It connects to optional Supabase accounts and sync, and to map, address search and EV charge point providers. Payment to a municipality or licensed provider is not built.", "Figure 2 — Simple system and data-flow diagram")

# ── 4 Main risks ────────────────────────────────────────────────────────────
H("4. The most important risks in everyday language", 1)
plain = {
 "F001": ("Drivers can think they have paid when they have not.", "Fines for drivers, complaints and reputational damage; possible consumer-law questions (not assessed)."),
 "F002": ("A resident permit for one city is accepted in another city with the same zone code.", "A permit holder is told parking is free and can be fined. 48 city pairs are affected in the data."),
 "F003": ("With accounts on, being offline can make a stopped session restart, delete a running one, or undo settings.", "Wrong running costs and lost records; hard to explain to customers."),
 "F004": ("Where the app has no price data, it can say 'free parking here'. Special event and shopping-Sunday hours are ignored.", "Drivers rely on a 'free' message that is really a gap in the data."),
 "F005": ("Prices are worked out in the phone's own time zone, not Dutch time.", "A phone set to another time zone gets the wrong paid/free answer."),
 "F006": ("The price data is not checked before release: two Oss zones charge double, test data from RDW is included, the data is four months old with no warning.", "Wrong amounts in specific zones; outdated prices go unnoticed."),
 "F007": ("A driver's own 'maximum per day' lowers the price the app records.", "Receipts can show less than the municipality really charges."),
 "F008": ("'Had je kunnen besparen' (you could have saved) can show a negative amount.", "Undermines trust in the insights."),
 "F009": ("Sessions can be lost when logging out offline, when phone storage is full, or with two browser tabs open.", "Lost records of stays, with no warning."),
 "F010": ("The native app versions are not ready and use a library version with a known critical security issue.", "Blocks app-store release until fixed and tested on phones."),
 "F013": ("Some text has too little contrast and animations ignore 'reduce motion'.", "Harder to read for some drivers, especially in sunlight."),
 "F014": ("'Download everything' and 'delete all data' miss a small activity log.", "The privacy promises in the app are not fully true."),
 "F016": ("There are almost no automated tests and every change goes live without them.", "Mistakes reach users unchecked."),
 "F017": ("There is no evidence of monitoring, backups or a restore procedure.", "Problems may go unnoticed; data recovery is untested."),
 "F018": ("Exact parking locations are kept indefinitely and the privacy text has not had a legal review.", "Privacy and regulatory exposure (legal review needed)."),
 "F019": ("On a slow connection the first price took about 20 seconds.", "Drivers may start without seeing a price."),
}
rows = []
for f in F:
    k = f["id"].replace("AUD-001-", "")
    if k in plain:
        rows.append([k, plain[k][0], plain[k][1], (f["severity"], SEVCOL[f["severity"]]), f["confidence"], "Yes" if f["release_blocker"] == "yes" else "No"])
table(["ID", "What happens", "Impact for drivers and business", "Severity", "Confidence", "Blocks release"], rows, [1.2, 5.6, 5.0, 1.8, 1.9, 1.5], font=9)
doc.add_paragraph(f"The remaining {len(F) - len(rows)} findings (F011, F012, F015, F020, F021, F022) are lower-impact technical items; see Appendix C. 'Confidence' says how sure we are: confirmed = reproduced in a test; probable = strong evidence but a live check is missing; unverified = could not be checked.")

# ── 5 Coverage ──────────────────────────────────────────────────────────────
H("5. What was covered and what was not", 1)
doc.add_paragraph(f"The 15 required audit areas were split into {len(COV)} specific checks. {cov('verified')} were answered with evidence, {cov('partial')} only partly, and {cov('blocked')} were blocked because access was missing.")
picture(f"{A}/reports/source/diagrams/coverage.png", 16.5, f"Bar chart of checks per area: verified, partial and blocked. Totals {cov('verified')} verified, {cov('partial')} partial, {cov('blocked')} blocked. Native app has the most blocked checks (3 of 5).", "Figure 3 — Checks per area by status")
H("Main unknowns", 2)
table(["What we could not check", "Why", "What is needed"], [
    ["The live Supabase database: access rules, login and password reset, deletion, backups", "No test project was provided", "A disposable test project with two test accounts"],
    ["Behaviour on real Android and iPhone devices", "No phones or build tools", "Test phones and a native build"],
    ["Provider terms for maps, address search and EV data; completeness of RDW data", "Provider pages unreachable from the audit network; no contracts", "Owner confirms terms and plans"],
    ["Security headers of the live website", "Live site not in scope", "Owner checks live headers"],
    ["Screen-reader use; Safari and Firefox", "Not available in the audit environment", "Manual accessibility test on devices"],
], [6, 5, 5.5])

# ── 6 Roadmap ───────────────────────────────────────────────────────────────
H("6. Proposed priorities", 1)
doc.add_paragraph("These are proposals only; none has been approved or started. Effort ranges are rough orders of magnitude for one experienced developer and are not cost or date estimates. Every item has an acceptance test in reports/REMEDIATION-BACKLOG.csv so the fix can be checked independently.")
pr = {"P0": "Before any public use", "P1": "Before a wider or account-based launch", "P2": "Quality improvements", "P3": "Polish and defence in depth"}
rows = []
for p_, lbl in pr.items():
    ids = [k for k, v in BL.items() if v["priority"] == p_]
    rows.append([(p_, NAVY), lbl, ", ".join(i.replace("AUD-001-", "") for i in ids)])
table(["Priority", "When", "Findings"], rows, [2.2, 6, 8.3])
H("P0 in detail", 2)
for k, v in BL.items():
    if v["priority"] != "P0": continue
    p = doc.add_paragraph(style="List Bullet"); r = p.add_run(k.replace("AUD-001-", "") + ": "); r.bold = True
    p.add_run(v["proposed_action"].split(";")[0].rstrip(".") + ". "); r2 = p.add_run("Owner: " + v["owner_role"] + "; effort: " + v["effort_range_and_assumptions"].split(";")[0] + "."); r2.font.color.rgb = SLATE

# ── 7 Release gates ─────────────────────────────────────────────────────────
H("7. Release gates and readiness", 1)
doc.add_paragraph("Readiness depends on how the app is released. A successful build is not evidence of readiness. Each gate is met only when the listed findings pass their acceptance tests.")
table(["Type of release", "Readiness today", "Gates to meet"], [
    ["Closed demo with informed testers (no accounts)", ("Acceptable with conditions", RGBColor(0x1E, 0x7B, 0x34)), "Testers told nothing is paid; F001 wording fixed"],
    ["Public web app, no accounts, no payment", ("Not ready", RED), "F001, F002, F004, F016, F018 (privacy notice, retention, legal review)"],
    ["Public with accounts and sync", ("Not ready", RED), "All above + F003, F017 and live database tests"],
    ["App-store release (Android/iOS)", ("Not ready", RED), "All above + F010 with tests on real phones"],
    ["Paid parking service", ("Not ready", RED), "All above + licensed payment partner, F005, F006, F007, F021, F022, legal review"],
], [5.2, 3.8, 7.5])

# ── 8 Decisions ─────────────────────────────────────────────────────────────
H("8. Decisions and access needed from partners", 1)
for i, d in enumerate([
    "Product scope: is ParkMatiq a price and timing assistant, or will it pay for parking through a licensed provider? (F001)",
    "Wording where data is missing: 'free' or 'check the sign'? (F004)",
    "Personal day maximum: a warning, or a cap on the recorded price? (F007)",
    "Retention: how long to keep exact parking locations, and whether to store them on the server at all. Requires legal advice. (F018)",
    "Access: a disposable Supabase test project and Android/iPhone test devices to complete blocked checks.",
    "Ownership: who runs monitoring, backups and incident response? (F017)",
    "Providers: confirm terms or paid plans for map tiles, address search and EV data. (F022)"], 1):
    p = doc.add_paragraph(style="List Number"); p.add_run(d)

# ── Appendices ──────────────────────────────────────────────────────────────
H("Appendix A — Method", 1)
doc.add_paragraph("The audit followed the AUD-001 framework (SCOPE.md, METHOD.md) in seven phases, P00 to P06. All 81 application files were read. Tests ran only on a local copy with invented ('synthetic') drivers, number plates and locations. The browser used for tests was blocked from contacting any outside service. Existing tests were run, plus purpose-built test scripts kept in the audit folder (evidence/harnesses); the app's own code was not modified. Severity and confidence were judged separately. Tools: Node.js 22, Chromium 158 with Playwright, axe-core 4.10.3 for accessibility, Python 3.13. Every test is listed in evidence/test-log.csv.")
H("Appendix B — Glossary", 1)
table(["Term", "Meaning"], [
    ["RDW open data", "National Dutch dataset of parking zones and tariffs that the app copies"],
    ["Supabase", "Hosted database and login service used for optional accounts"],
    ["Sync", "Copying data between the phone and the online database"],
    ["PWA", "Progressive web app: a website that can be installed and work offline"],
    ["Capacitor", "Toolkit to package the web app as Android/iOS apps"],
    ["Release blocker", "A finding that must be fixed before a given type of release"],
    ["Confirmed / probable / unverified", "Reproduced in a test / strong evidence but live check missing / could not be checked"],
    ["Synthetic data", "Invented test data; no real person's information"],
    ["Parkeerbewijs, Totaalbedrag", "Dutch app/receipt labels: 'parking proof/receipt', 'total amount'"],
    ["Tarief onbekend, Gratis", "Dutch app labels: 'tariff unknown', 'free'"],
], [5, 11.5])
H("Appendix C — Full finding register", 1)
table(["ID", "Title", "Severity", "Confidence", "Blocker", "Owner role"],
      [[f["id"].replace("AUD-001-", ""), f["title"], (f["severity"], SEVCOL[f["severity"]]), f["confidence"], f["release_blocker"], f["recommended_owner_role"]] for f in F],
      [1.2, 6.3, 2.6, 2.0, 1.4, 3.5], font=9)
H("Appendix D — Evidence references", 1)
doc.add_paragraph("Evidence records are in evidence/AUD-001-E###.md with exact commands, environment, expected and actual results. Raw logs are in evidence/logs/.")
table(["Finding", "Evidence records"], [[f["id"].replace("AUD-001-", ""), f["evidence_ids"].replace("AUD-001-", "").replace(";", ", ")] for f in F], [2.5, 14])
out = f"{A}/reports/ParkMatiq-AUD-001-Partner-Report.docx"; doc.save(out); print("wrote", out)
