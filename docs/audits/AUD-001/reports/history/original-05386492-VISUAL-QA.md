# Visual QA — partner deliverables (AUD-001)

Date: 2026-11-28 (UTC). Baseline described: `c49bdea6589d56bb5939662ae4930303526c5da9`.
Structural evidence: [AUD-001-E022](../evidence/AUD-001-E022.md) /
[`evidence/logs/E022-office-structure.txt`](../evidence/logs/E022-office-structure.txt).

## Tools and versions

| Purpose | Tool |
| --- | --- |
| DOCX authoring | python-docx 1.2.0 (`reports/source/build_report.py`) |
| PPTX authoring | pptxgenjs 3.12.0 + pptx-skill `apply_theme.js` (`reports/source/build_deck.cjs`) |
| Figures | HTML source `reports/source/diagrams/diagrams.html` rendered by Playwright 1.63.0/Chromium 158 (`render_diagrams.cjs`) |
| Validation | pptx-skill `scripts/office/validate.py` (PPTX: "All validations PASSED!") |
| Rendering | LibreOffice 24.2.7.2 headless → PDF; pdftoppm 24.02 → PNG (DOCX 60 dpi, PPTX 80 dpi; spot checks at 100 dpi) |
| Fonts | Calibri specified; rendered with metric-compatible Carlito |

## Commands

```bash
# from docs/audits/AUD-001
python3 reports/source/diagrams.py && NODE_PATH=<global node_modules> node reports/source/render_diagrams.cjs
python3 reports/source/build_report.py
NODE_PATH=<pptxgenjs/react-icons/sharp> APPLY_THEME=<pptx skill>/scripts/apply_theme.js node reports/source/build_deck.cjs
python3 <pptx skill>/scripts/office/validate.py reports/ParkMatiq-AUD-001-Partner-Briefing.pptx
python3 <pptx skill>/scripts/office/soffice.py --headless --convert-to pdf --outdir reports/previews/<docx|pptx> <file>
pdftoppm -png -r 60|80 <pdf> reports/previews/<docx|pptx>/<page|slide>
```

## Counts

- Word report: **9 pages** rendered (`reports/previews/docx/page-1.png … page-9.png`, PDF alongside).
- PowerPoint: **14 slides**, 16:9 (13.33 × 7.5 in) (`reports/previews/pptx/slide-01.png … slide-14.png`, PDF alongside).

## Inspection log (every page and slide viewed)

| Round | Defects found | Fix | Result |
| --- | --- | --- | --- |
| PPTX 1 | Titles centred (inconsistent with left-aligned body); slide 3 risk cards 5 and 6 touching; slide 10 zero-value labels ("0", clipped "(") in stacked chart; slide 8 orphaned "C" in title line | Left-aligned title placeholders; card width/positions aligned to journey steps; label format `0;;;`; 18 pt and wider box | Fixed, re-rendered |
| PPTX 2 | Visible text above the ~35-word aim on several slides | Shortened labels on slides 2, 3, 5, 6, 13; P2/P3 roadmap chips given short names | Re-rendered; no overflow, overlap or clipping |
| DOCX 1 | Table column widths ignored (equal columns, cramped risk table); contents field rendered as "1" (fields not updated by LibreOffice); diagram text small | Fixed grid widths (`tblLayout fixed` + `gridCol`); static contents list on cover; diagrams re-laid out at 1100 px with larger type | Fixed, re-rendered (13 → 10 pages) |
| DOCX 2 | Near-empty page before appendices; orphan sentence on last page; "Informational" wrapping | Removed page break; moved sentence above Appendix D table; widened column | Re-rendered: 9 pages, no clipping/overflow; tables repeat header rows across pages |

Final check, all pages/slides: no text overflow or clipping, no overlapping elements, footers
clear of content, charts labelled with values, severity always shown as text as well as colour,
contrast of text on cards ≥ dark ink on light tint or white on navy/red/green.

## Accessibility and editability checks

- DOCX: real `Title`/`Heading 1`/`Heading 2` styles; tables with repeating header rows and
  `cantSplit` rows; 3 figures all with alt text (`descr`) and captions; page-number field in
  footer; document language set (en-GB); Dutch app labels kept with explanation (glossary).
- PPTX: 2 slide layouts (DARK, CONTENT) with title/body placeholders; all text in editable text
  boxes (`isTextBox`); native, editable charts (severity counts 4/12/5/1; per-domain coverage);
  diagrams built from editable shapes; every image has alt text; speaker notes on all 14 slides
  in plain language with finding/evidence IDs and uncertainty.

## Consistency cross-check (automated, E022)

- All 22 finding IDs appear in the DOCX; PPTX references only known IDs.
- Counts are read from `reports/FINDINGS.csv` and `COVERAGE.csv` at build time:
  22 findings (High 4, Medium 12, Low 5, Informational 1), 8 release blockers,
  100 checks (70 verified, 17 partial, 13 blocked) — matches TECHNICAL-REPORT.md.
- Baseline `c49bdea…` and "independent review pending" appear in both.

## Known deviations / unresolved

- Visible words per slide (script count excluding footer; numbers and finding IDs count as words):
  1:27, 2:33, 3:37, 4:38, 5:40, 6:46, 7:23, 8:31, 9:14, 10:13, 11:63, 12:47, 13:35, 14:25.
  Slides 3–6, 11 and 12 exceed the ~35-word aim, mostly because they carry finding IDs for
  traceability (slide 11 lists all 22 IDs with one-word labels). Accepted trade-off; flagged for
  the independent reviewer.
- The deck/report were rendered with LibreOffice, not Microsoft PowerPoint/Word; Carlito
  substitutes Calibri with the same metrics, so layout should match, but final appearance in
  Office was not observed.
- The Word table of contents is a static list (no automatic page numbers) because field
  updates are not executed during headless rendering.
- Screenshots and the receipt image are from a local build with synthetic data and neutral
  map tiles (no real map background).
