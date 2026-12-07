# Visual QA — partner deliverables (AUD-001 edition 2, 2026-12-07 UTC)

Rendering: LibreOffice 24.2.7.2 headless → PDF → pdftoppm PNG (`reports/previews/docx/`, `reports/previews/pptx/`).
Microsoft Office rendering not available (ACCESS A08). Structural reparse: `evidence/logs/E025-office-structure.txt` (exit 0, 58 checks).

## Word report — `ParkMatiq-AUD-001-Partner-Report.docx` (10 pages)

| Page | Content | Inspected | Issues found → correction |
| --- | --- | --- | --- |
| 1 | Cover, summary table, contents | yes | — |
| 2 | 1 Executive summary; start of 2 | yes | — |
| 3 | Strengths; Figure 1 journey; system text | yes | Journey figure first placed the presentation-version risk under "Find spot" with the wording "wipes real data"; reworded to "overwrites real data" (the test shows deletion of the running session and overwriting, not a full wipe, except via the panel button) |
| 4 | Figure 2 system; 4 High risks | yes | Figure 2 had three connector arrows for four boxes → fourth arrow added |
| 5 | Other significant risks table; section 5 start | yes | — |
| 6 | Section 5 results table (continues with repeated header); section 6, Figure 3 | yes | T12-02 wording "number plate removed" corrected to "name and number plate replaced by the demo's" (profile plate removed, demo plate set in settings) |
| 7 | Gaps; 7 priorities; 8 release gates, Figure 4 | yes | — |
| 8 | Gate table; remaining risks; 9 decisions; Appendix A | yes | — |
| 9 | Appendix A cont.; Appendix B glossary | yes | — |
| 10 | Appendix C finding register | yes | — |

## PowerPoint briefing — `ParkMatiq-AUD-001-Partner-Briefing.pptx` (14 slides, 16:9, notes on every slide)

| Slide | Title | Inspected | Issues found → correction |
| --- | --- | --- | --- |
| 1 | ParkMatiq audit: is the app ready for the public? | yes | — |
| 2 | What we checked | yes | — |
| 3 | Where the driver journey can go wrong | yes | — |
| 4 | How the app is built | yes | Four provider cards re-spaced to fit the new presentation-version card |
| 5 | What already works, within what we tested | yes | — |
| 6 | Five serious risks block a public launch | yes | Layout changed from 2×2 to 3+2 for five High findings |
| 7 | Example: drivers can think they have paid | yes | Receipt crop regenerated from the edition-2 synthetic receipt |
| 8 | Example: the demo link overwrites real data | yes | New slide; screenshots captured with synthetic data (E024) |
| 9 | 26 findings: how sure we are | yes | — |
| 10 | What we could not test yet | yes | Coverage chart extended with Demo tooling; fourth "Live website" need added |
| 11 | Proposed order of fixes | yes | — |
| 12 | Release gates | yes | — |
| 13 | Decisions we need from you | yes | — |
| 14 | Next steps | yes | — |

All figures and charts are generated from `reports/FINDINGS.csv` and `COVERAGE.csv`; no manual numbers.
