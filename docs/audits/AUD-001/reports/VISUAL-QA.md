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

---

# Correction pass CP1 — revised partner files (2026-11-28 UTC)

The section above records the original P05 QA and is kept as history. The original Office files
are archived in `reports/history/`. This section covers the regenerated files.

| File | SHA-256 of the file the previews were rendered from | Pages/slides |
| --- | --- | --- |
| reports/ParkMatiq-AUD-001-Partner-Report.docx | `bbee55c4ebc4a927bbf241d88c07fb4a53101666404e2d5bcd76e95bb3f271de` | 8 pages |
| reports/ParkMatiq-AUD-001-Partner-Briefing.pptx | `0b0f72f29729865799c15239f6befe5b2dfd7c73118b5693a7debffd76d4eb37` | 14 slides |

Previews: `reports/previews/docx/page-1.png … page-8.png` (+ PDF), `reports/previews/pptx/slide-01.png … slide-14.png` (+ PDF),
rendered from exactly these files (same build; hashes above match `reports/MANIFEST.csv`).
Tools: LibreOffice 24.2.7.2 headless → PDF, pdftoppm 24.02; **Microsoft Word/PowerPoint were not
available, so appearance in Microsoft Office was not observed.** Calibri is rendered with the
metric-compatible Carlito.

## Content corrections reflected

- Strengths scoped (Word §2, slide 5): pricing correct only for tested cases with the phone on Dutch time;
  "unknown" applies to a failed zone-file download, not to missing coverage (F004); database isolation is
  repository-only; shared-phone isolation tested against a simulated database; "no trackers" limited to
  inspected code and exercised journeys (search and EV layer not exercised).
- Slide 9: "17 reproduced in tests" replaced by evidence classes with a stated counting rule (14 executable,
  1 simulated backend, 7 tools/code reading, 1 external).
- Permit count corrected to 465 cases / 147 municipality pairs (Word §4, slide 8).
- Release gates per release type with blocking findings and conditions; paid row lists all gates (Word §7,
  slide 12 and notes); residual risks require named acceptance.
- Loading time described as local measurements (22.3 s uncompressed, 6.9 s gzip, 5 runs each), not production.

## Layout corrections

| Round | Defects | Fix | Result |
| --- | --- | --- | --- |
| DOCX CP1-1 | Dense 9-pt risk table; strengths table orphan row on p.3; near-empty pages | Strengths as scoped bullet list; four High risks as short paragraphs; one 10.5-pt table for other risks; register merged with evidence column | 9 pages, last page had 5 rows |
| DOCX CP1-2 | Near-empty last page; Appendix C heading stranded at page bottom | Evidence references merged into register; page break before Appendix C | 8 pages, no stranded headings, last page full table |
| PPTX CP1-1 | Slide 11: 22 small chips; slide 12 small text and incomplete paid conditions | Four visual priority themes, full register in notes; gates at ≥16 pt with blocking count and conditions | Re-rendered |
| PPTX CP1-2 | Slides 5 and 11 over word aim; slide 11 cards half empty | Shorter labels; card height reduced | Re-rendered; no overflow/overlap/clipping |

Visible words per slide (script count, footer excluded; IDs and numbers count): 1:30, 2:33, 3:37, 4:38,
5:52, 6:50, 7:23, 8:31, 9:32, 10:13, 11:49, 12:55, 13:38, 14:26. Slides 5, 6, 11 and 12 remain above the
~35-word aim because they carry scope qualifiers and gate conditions the review asked to keep visible.
Minimum visible font 12 pt (footnotes); body text 14–22 pt.

Structural checks (E031, `evidence/harnesses/office_check.py`, exit 0): heading styles, alt text on all
4 DOCX images and all PPTX pictures, page field, all 23 finding IDs referenced with none unknown, counts
equal FINDINGS.csv/COVERAGE.csv, native chart values equal registers, notes on every slide, previews page
counts equal document pages/slides, no stale figures ("48", "17 reproduced").

---

# Final cleanup FC (2026-11-28 UTC)

- Inspection of both partner files and their sources for the FC statements (unqualified full-suite pass
  requirements, "Exit 0" reproduction claims, F017/F018 stated as confirmed fact):
  - **PPTX**: no affected wording (slide text and notes contain no acceptance criteria or exit codes; F017/F018
    appear only as register titles in notes). **Not regenerated**; file unchanged (SHA-256 `0b0f72f29729865799c15239f6befe5b2dfd7c73118b5693a7debffd76d4eb37`).
  - **DOCX**: §4 "Other significant risks" stated F017 ("no evidence of monitoring…") and F018 ("kept
    indefinitely") as fact. Corrected in `reports/source/build_report.py` to separate repository facts from
    unchecked outside arrangements; **regenerated** (SHA-256 `f0d4ba6ee43cec6dd05a75089c185e1018988216e4005ad35252f48c582c6207`).
- Rendering: LibreOffice 24.2.7.2 → PDF → pdftoppm; 8 pages; all 8 newly rendered pages inspected (page 4 is
  the only page whose image changed; pages 1–3 and 5–8 rendered byte-identical). No overflow, clipping or
  layout change. Microsoft Office appearance not observed (A08).
- Structure re-check: `evidence/harnesses/office_check.py` → `evidence/logs/fc/FC-office-structure.txt`, exit 0.
  The CP1 log `evidence/logs/cp1/E031-office-structure.txt` is left as recorded at 681a3d8.
