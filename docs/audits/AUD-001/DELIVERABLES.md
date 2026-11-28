# Deliverable specifications

All outputs must describe the same baseline, findings, scope limits and release
gates. Partner artifacts are audit results, not setup placeholders; create them
after investigation. Use plain English for partner materials, preserve Dutch app
labels with brief explanations, and define unavoidable technical terms.

## Technical source of truth

Under this audit folder create:
- `phases/P00.md` through `P06.md`, following the phase template.
- `evidence/inventory.csv`: path, review classification, domain, evidence, reason.
- `evidence/test-log.csv`: test ID, domain, target/baseline, command or steps,
  environment, expected, actual, status, exit code, evidence ID and date.
- `findings/AUD-001-F###.md` from the finding template.
- `reports/FINDINGS.csv`: ID, title, domains, severity, confidence, release blocker,
  evidence IDs, status and recommended owner role.
- `reports/TECHNICAL-REPORT.md`: scope, architecture/data flows, method, coverage,
  test summary, verified strengths, findings, unknowns and readiness gates.
- `reports/REMEDIATION-BACKLOG.csv`: finding ID, proposed action, priority,
  dependency, owner role, effort range with assumptions, acceptance test and
  approval status (initially pending). Proposals only; no implementation.
- `reports/MANIFEST.csv`: output path, purpose, version/date, baseline and
  SHA-256 for final deliverables, previews and source assets; exclude the manifest
  itself from hash recursion.
- `reports/HANDOFF.md`: independent-review checklist, access gaps, exact commands
  run, remaining decisions and resumption instructions.

## Editable partner Word report

File: `reports/ParkMatiq-AUD-001-Partner-Report.docx`.
Keep an editable source outline/assets under `reports/source/`.
Use a professional cover with date, baseline and evidence limitations; a short
executive summary; what works; the most important risks in everyday language;
driver/business impact; a simple system/data-flow diagram; domain coverage;
prioritized proposed roadmap; explicit release gates, unknowns and decisions
needed from partners. Put detailed technical references in an appendix.

Use real heading styles, readable tables, page numbers, meaningful alt text and
consistent typography. Include source finding IDs for every risk and evidence
references for positive claims. Quantify only supported results; do not invent
costs, delivery dates or readiness scores.

## Visual partner PowerPoint

File: `reports/ParkMatiq-AUD-001-Partner-Briefing.pptx`.
Editable 16:9 slides, normally 10–14, scaled to findings. One key message per
slide; aim for no more than 35 visible words per slide excluding source footer.
Prefer diagrams, user journeys, annotated screenshots, risk matrices and a
prioritized roadmap over paragraphs. Use large readable type (normally 24pt+
body), accessible contrast, and labels/icons in addition to color.

Suggested narrative: purpose/scope; driver journey; simple architecture;
verified strengths; main risks by business impact; key evidence examples;
coverage and unknowns; proposed priorities; release gates; partner decisions.
Adapt to actual findings. No invented scores or decorative charts with fake data.
Speaker notes explain each slide in jargon-free language and include finding/
evidence IDs, uncertainty and source references. Use real, sanitized screenshots
where useful. Keep diagrams and charts editable where possible.

## Render and verify

Generate actual valid DOCX/PPTX files, not renamed text, PDFs or promised files.
Render every Word page and slide to PDF or images using available tooling.
Visually inspect every page/slide for clipping, overflow, small type, overlap,
bad breaks, missing fonts/images and chart-label errors; repair and rerender.
Store sanitized previews under `reports/previews/` and a
`reports/VISUAL-QA.md` with tool versions, commands, page/slide counts,
inspection result and any unresolved issue. Open/reparse both Office files to
verify structure and editability. Cross-check counts, severity, baseline,
finding IDs, readiness language and roadmap against technical sources.
If generation/render tools are unavailable, record the exact missing tool and
leave P05 incomplete; do not imply the files or visual checks exist.
