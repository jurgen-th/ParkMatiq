# Access and execution prerequisites — AUD-001 edition 2

Updated by Claude Code during the edition-2 re-audit (2026-12-07 UTC). Never place credentials here.

No backend, production, mobile-device or external-provider access was requested or used. All
executable checks ran locally against baseline `0c905ef` with synthetic data and every non-local host
unresolvable. The live site (GitHub Pages) was not opened.

| ID | Required access/tool | Status | Affected checks / gates | Safe verification once available | Owner action | Work that proceeded independently |
| --- | --- | --- | --- | --- | --- | --- |
| A01 | Checkout and branch write access | **Available** (fetch, merge of main into the audit branch, push) | Persistence | — | — | — |
| A02 | Local runtime, package install, browser | **Available**: Node 22.23.5 (CI uses 24), npm 10.9.9, Playwright 1.63.0 + Chromium 158; only Chromium | D14-C03, D11-C05 | Rerun on Node 24; WebKit/Firefox | Provide runners or confirm CI result | All harnesses on Node 22/Chromium |
| A03 | Disposable Supabase project + 2 synthetic users | **Not supplied** | D05-C08, D06-C02/C03/C05, D07-C03/C04/C07, D09-C05, D15-C04, D16-C05 (live); account/native/paid gates | Apply `supabase/schema.sql` to a throwaway project; run F004 and F002 (S9) acceptance live; cross-user access; reset; deletion counts | Supply via a secure channel; never production | Simulated-backend sync harness (E009) |
| A04 | Android/iOS toolchain and devices | **Not supplied** | D12-C02..C04; native gate | F012 acceptance on one device per platform | Provide toolchain/devices | Static review (E021); browser permission-denied test; drive-detection rules on synthetic traces (E017) |
| A05 | Provider terms and contracts (Esri tiles, PDOK, Nominatim, Open Charge Map, RDW; payment provider) | **Not read in edition 2** | D04-C04, D04-C07, D15-C06; public (confirmation) and paid gates | Record terms, keys, limits and attribution per provider | Confirm terms / contracts | Code review of provider use (E022) |
| A06 | DOCX/PPTX authoring and render tools | **Available**: python-docx 1.2.0, python-pptx 1.0.2, LibreOffice 24.2.7.2, pdftoppm | Partner deliverables, visual QA | — | — | — |
| A07 | Deployed site and repository Actions variables | **Not in scope** (live target; variables not visible) | D08-C06, D13-C06, D16-C03, U4 (are accounts on in production?) | Read-only header fetch; perf.cjs against the live URL; owner checks `VITE_BACKEND` and opens `/demo/` in a clean browser | Authorise a scoped read-only check or perform it | Local reproduction of the published layout (E012); build-output inspection (E018) |
| A08 | Microsoft Word/PowerPoint | **Not available** | Partner-file appearance | Open both files in Microsoft Office and compare with previews | Owner opens files | LibreOffice rendering + structural reparse (E025) |
| A09 | Screen reader | **Not available** | D10-C04 | Manual VoiceOver/TalkBack script in F013 acceptance | Arrange manual test | Automated axe, keyboard, reflow checks |
