# AUD-001 — Audit correction response (correction pass CP1)

- Reviewed commit: `05386492cea32a8477cb573675e1056de4837ec1` (also CP1 starting HEAD).
- Application baseline unchanged: `c49bdea6589d56bb5939662ae4930303526c5da9`; application files identical.
- Scope: audit-only changes under `docs/audits/AUD-001/`. No application remediation, deployment, merge,
  PR or issue. Proposed fixes remain pending approval.
- Status: **ready for independent re-review; not independently approved.**
- Original outputs preserved: `reports/history/` (byte copies at 05386492) and git history; original
  phase reports P00–P06 unchanged; CP1 summary in `phases/CP1.md`; CP1 checkpoints in `CHECKPOINTS.md`.

## 1. Correct claims to match the evidence

| Item | Correction | Files | Evidence | Remaining limitation |
| --- | --- | --- | --- | --- |
| Slide 5 "No data means unknown" | Now "Failed download → 'unknown'" with "no-data areas may say free"; Word §2 and report §5 make the same split (load failure vs missing coverage → F004) | `reports/source/build_deck.cjs`, `build_report.py`, `build_technical_report.py`; DOCX/PPTX; TECHNICAL-REPORT §5 | E026 T07-09; E024 T04-03 | — |
| Pricing strengths over-broad | Scoped to tested cases with the device on Europe/Amsterdam; exclusions named (F005 other TZs, F006 overlapping windows, autumn repeated hour untested) | same | E023 (TZ category 17/17 Amsterdam) | Autumn repeated hour not tested |
| Slide 9 "17 reproduced in tests" | Replaced by evidence classes with a counting rule (strongest evidence demonstrating the behaviour, ordered executable > simulated backend > tool/inspection > static > external): 14 / 1 / 3 / 4 / 1 | `registers_cp1.py` (ECLASS), FINDINGS.csv `evidence_class`, TECHNICAL-REPORT §6, slide 9 + notes, Word App. A | E023–E031 | Mixed-evidence findings counted once under the strongest class; weaker evidence still cited |
| Word "all strengths verified by tests" | Removed; each strength states its basis; repository-only DB rules and simulated-backend observations labelled | `build_report.py`; DOCX §2 | E010, E025 | — |
| Repository vs simulated vs deployed | Labels added throughout (coverage descriptions "(repository)", "(client logic, simulated backend)"); F003 confidence wording split | `registers_cp1.py` COV_UPDATE, F003; TECHNICAL-REPORT §5–7 | E010, E025, `FAKE-SUPABASE-SEMANTICS.md` | Deployed service unverified (A03) |
| "No trackers" | Limited to: no tracking SDK in `package.json`/`src/`; fonts self-hosted; only CARTO tiles requested in exercised journeys; search (Nominatim) and EV layer (OCM) not exercised; tiles reveal viewed area | TECHNICAL-REPORT §5; DOCX §2; slide 5 notes | E001, E026 T07-net | Search/EV traffic not exercised |
| No inferred payments | Executive summaries state amounts are estimates; nothing is paid; receipts are not payment proof | TECHNICAL-REPORT §1, DOCX §1 | E026 T07-05 | — |

## 2. Reconcile coverage and add focused validation

| Item | Correction | Files | Evidence | Remaining limitation |
| --- | --- | --- | --- | --- |
| All 100 rows reviewed | Of the 100 original rows: 23 reworded/narrowed, 33 re-evidenced with CP1 runs, 3 downgraded verified→partial (D01-C07, D03-C10, D10-C03); 14 new rows (114 total); none deleted; 41 rows carry a `cp1_change` note | `COVERAGE.csv`, `registers_cp1.py` | build_registers.py cross-check | — |
| D03-C12 reload recovery | Executed: after 45 min + reload, stored session identical, start "10:00", timer 00:45, cost = elapsed × stored rate (T07-16a–d, pass). Duplicate start (two tabs) split to D03-C14; duplicate stop (two devices, simulated) to D03-C15 | `e2e.cjs`; COVERAGE | E026, E025 | Chromium only |
| Snapshot immutability | Executed: tariff data doubled mid-session; active windows unchanged, active cost at €6.42/h, completed cost and history at recorded basis; positive control shows new data priced €12,84/h for a new start (T07-17a–d, 17p, pass) | `e2e.cjs`; D03-C08 | E026 | Data change simulated by local routing |
| D11-C02 SW update | Split: configuration (static) vs executed transition D11-C06: version B took control during an active session; session, route and receipt survived; reload under B (T11-01a–d, pass) | `sw_update.cjs`; COVERAGE | E027 | Renamed-chunk update (U2) not tested |
| Interrupted sessions / reconnect | Offline relaunch during a running session (T07-19, pass) → D11-C07; reconnect of synced data remains simulated-backend (D11-C04) | `e2e.cjs` | E026, E025 | Real network/service unverified |
| Geolocation denial | Executed: tariff unknown, no coordinates, explicit message (T07-18, pass) → D12-C06 | `e2e.cjs` | E026 | Native permission flows (A04) |
| Keyboard/zoom | D10-C03 narrowed to focus indicators (partial: Settings only); new D10-C07 keyboard-only start/stop (pass), D10-C08 320 px reflow (pass), D10-C09 zoom meta (static) | `e2e.cjs`, `a11y.cjs` | E026, E029 | 200 % text resize, screen reader not tested |
| DST paid-window transitions | Added T03-22..25 (paid window spanning both switches; paidUntil/nextPaidStart around spring switch) — pass in Amsterdam TZ | `tariff_cases.mjs` | E023 | Autumn repeated hour |
| Summaries/charts | Recomputed: 114 checks — 78 verified, 22 partial, 14 blocked; charts in DOCX/PPTX read from COVERAGE.csv | diagrams.py, build_deck.cjs | E031 | — |

## 3. Make audit tests reliable regression candidates

| Item | Correction | Files | Evidence | Remaining limitation |
| --- | --- | --- | --- | --- |
| Exit status | All harnesses: 0 pass / 1 application assertion failure / 2 harness error; summaries list `failedIds` and `knownFindingLinks` | `tariff_cases.mjs`, `zone_cases.mjs`, `sync_cases.mjs`, `e2e.cjs`, `a11y.cjs`, `e2e_receipt_evening.cjs`, `sw_update.cjs` | logs in `evidence/logs/cp1/` | perf.cjs is observation-only (exit 0 unless harness fails) |
| Observations vs assertions | `kind: observe` for measurements and undefined policies (rounding, personal cap, overlap sample, verdict samples) | same | E023, E024, E028 | — |
| Two-tab test | Captures tab A's actual session; tab B (stale Home) start replaces it (T07-11 fail = F009); control T07-11c: clock advance + reload keeps the session (pass). Note: Playwright's clock is per browser context, so tabs share one controlled clock — an earlier per-tab install was a confound and was removed | `e2e.cjs` | E026 | — |
| T07-14 duplicate | Distinct IDs T07-14a (warm) and T07-14b (immediately after install); original log rows relabelled in test-log.csv | `e2e.cjs`, `build_testlog.py` | E026 | — |
| Other false positives/timing | Cost assertions derived from stored start time and page clock (±1 cent), condition-based waits instead of fixed sleeps, preconditions raise harness errors; overlap scan's early `break` (reported 3 instead of 103) fixed; sync harness auth race removed | `e2e.cjs`, `zone_cases.mjs`, `sync_cases.mjs` | E024, E025, E026 | A small fixed wait remains before screenshots/quota-stop observation (not used for pass/fail of timing) |
| F005 explicit case list | 17 TZ-category assertions listed with expected values in F005 acceptance; independent of OVERLAP/PARSE/LONG and of F021 | `registers_cp1.py` F005 | E023 | — |
| Separated categories | (1) TZ invariance T03-01..09,13..15,21..25; (2) overlap T03-12 → F006; (3) parsing T03-17/18/26 → F023(a); (4) rounding T03-19/27 observations → F023(b) decision; (5) long session T03-20 → F023(c); (6) receipt presentation T07-15 in `e2e_receipt_evening.cjs` → F021 | same | E023, E030 | — |
| Dispositions | Parsing: defect, reachable via Settings amount fields, links to F007 cap effect (F023a). Rounding: policy undefined → product decision (F023b). Long session: not realistically reachable; bound undefined → owner decision; kept as failing assertion (F023c) | F023 | E023 | Decisions pending |
| Baseline failures vs runner errors | test-log.csv `status` = pass / fail / observed / harness-error, `run` = original / CP1; CP1: 78 pass, 64 fail, 29 observed, 0 harness errors | `build_testlog.py`, `evidence/test-log.csv` | E023–E030 | — |

## 4. Tighten remediation acceptance criteria

All 23 findings now carry structured acceptance (behaviour, fixture/environment, exact assertions,
controls, regression, live/device/manual, open decisions) rendered in `findings/*.md` and
`reports/REMEDIATION-BACKLOG.csv` (new columns `live_device_manual_verification`, `open_decisions`;
approval `pending`). F003: confirmed client-logic failures under the documented fake vs unverified real
service; disposable-Supabase run (acceptance b) is mandatory for the account release. F007: observed cap
retained as fact; warn/stop/cap is an open product decision (no recommended replacement). Files:
`registers_cp1.py`, `build_registers.py`. Evidence: E023–E030. Limitation: live/device criteria cannot be
executed until A03/A04 are provided.

## 5. Reassess release gates consistently

Per-finding gate matrix (demo, public local-only, account/sync, native, paid) in FINDINGS.csv and each
finding; residual (non-blocking) risks name the role whose acceptance is required. F005 and F006 block the
paid service and are owner-accepted residual risks elsewhere; F009 blocks account, native and paid releases.
The paid row lists all 16 blocking findings plus payment partner, legal review and rounding/session rules.
Report §10, DOCX §7, slide 12 and its notes are generated from the same matrix. Files: `registers_cp1.py`,
`build_technical_report.py`, `build_report.py`, `build_deck.cjs`, `diagrams.py`. Limitation: acceptance of
residual risks is the owner's — none accepted by the audit.

## 6. Correct measurement interpretation and counts

| Item | Correction | Evidence | Remaining limitation |
| --- | --- | --- | --- |
| 22.3 s | Described as one local measurement on an uncompressed preview server; repeated 5× (median 22,255 ms) and with gzip on an audit-only local server 5× (median 6,865 ms); budget marked proposed; options listed for comparison instead of prescribing regional delivery | E017, E028; F019 | Deployed performance unverified (A07) |
| "48 municipality pairs" | Exhaustive defined count: 465 ordered permit-zone → priced-zone cases = 465 (permit municipality, parked municipality, area id) triples across 147 distinct unordered municipality pairs | E024 T05-01 | — |
| Inventory | Fixed to the defined snapshot: 81 baseline files + 14 framework files at `d271809` = 95 rows; audit outputs excluded (in MANIFEST) | `make_inventory.py`, `evidence/inventory.csv` | — |

## 7. Update partner Word report and PowerPoint

Regenerated with unchanged filenames. Word: 8 pages; dense 9-pt tables replaced by scoped bullet list,
short risk paragraphs and one 10.5-pt table; strengths orphan row removed; no near-empty final page;
register with evidence references in the appendix; headings, page field, alt text kept. PowerPoint: 14
slides; slide 11 shows four priority themes with the full register in notes; gate slide ≥16 pt with
conditions; claims corrected; native charts and notes kept. Rendered with LibreOffice; every page/slide
inspected; two fix rounds each; structure re-verified (E031). Microsoft Office appearance **not observed**
(A08). Files: `reports/source/*`, `reports/previews/*`, `reports/VISUAL-QA.md`.

## 8. Preserve unresolved verification

Gap table (check, gate, missing access, safe steps, owner action, independent work) in TECHNICAL-REPORT §7
and `ACCESS.md` (CP1 update, incl. new A08 Microsoft Office and A09 screen reader). No live, device,
browser, screen-reader or provider gap was closed. Blocked checks: 14.

## 9. Persist and hand off

Updated: findings, evidence (E023–E031 new), COVERAGE.csv, test-log.csv, inventory.csv, FINDINGS.csv,
REMEDIATION-BACKLOG.csv, TECHNICAL-REPORT.md, DOCX, PPTX, previews, VISUAL-QA.md, ACCESS.md, STATE.json,
CHECKPOINTS.md, HANDOFF.md, REVIEW-CHECKLIST.md (CP1 self-check), `phases/CP1.md`, MANIFEST.csv (refreshed
last and checked against committed bytes). Diff limited to `docs/audits/AUD-001/`; application files
identical to baseline; commits pushed to `audit/AUD-001-framework` and the remote ref verified (see
CHECKPOINTS.md CP1 final entry). Remediation and merge approval remain pending.

---

## Final cleanup FC — 2026-11-28 (UTC), after review of `681a3d818ba4a06bcd1624c6693926595d63b357`

Scope: two documentation/acceptance-criteria items only. No application tests rerun; existing evidence used.
No counts, severities, confidences, coverage totals, gates or product decisions changed
(FINDINGS.csv and COVERAGE.csv byte-unchanged).

| Request | Correction | Changed paths | Existing evidence | Remaining limitation |
| --- | --- | --- | --- | --- |
| F005 acceptance depended on "E026 journeys pass" | Rewritten: target assertions (A) the 17 TZ-category assertions listed with expected values in each of UTC, America/New_York and Europe/Amsterdam, (B) T07-10@UTC; separate acceptance check (C) Dutch displayed time ('tarief vanaf di 09:00', 'Gestart om 10:00' in a UTC context — to be added, not executed); regression = no new failures vs recorded CP1 baseline, affected assertions named, failures linked to F006/F023 (tariff) and F001/F014/F015/F009/F013 (e2e) may remain; suites keep exit 1; unrelated overlap/parsing/long-session/accessibility/sync/receipt defects excluded | `evidence/harnesses/registers_cp1.py` (FC block), `findings/AUD-001-F005.md`, `reports/REMEDIATION-BACKLOG.csv` | E023, E026 | Check (C) is a future test |
| F012 acceptance depended on "E026 journeys pass with 0 CSP violations" | Rewritten: (1) policy text, (2) negative controls whose intentional violations are recorded separately, (3) zero unexpected violations during named journeys T07-01…04, T07-09, T07-14a/b, T07-16, T07-17, T07-19, T07-20 and T11-01, (4) separate verification of Supabase, Nominatim, Open Charge Map and live CARTO tiles, which E026 does not exercise (not yet performed); no-new-regression rule | same + `findings/AUD-001-F012.md` | E016, E026, E027 | (4) needs A03/A05 |
| Same pattern elsewhere | Regression clauses qualified narrowly for F003, F006, F009, F010, F011, F013, F017, F018 (each names affected assertions and the other-finding failures that may remain) | registers_cp1.py; those finding records; backlog | E023–E026, E029 | — |
| "Exit 0" in reproduction sections | Reproduction now states the historical original run (no failure exit path in the original tariff/zone/sync harnesses; e2e exited non-zero only on fatal exceptions; only E006's log records exit 0) and, separately, the CP1 command and recorded exit status with the 0/1/2 convention — F001, F002, F003, F005, F006, F008, F009, F013, F014, F015, F019, F021. Evidence summaries E006, E009, E011, E013 gain a historical exit-status note; logs unchanged | registers_cp1.py (`REPRO`, `EVIDENCE_EXIT_NOTES`), `build_registers.py`, those finding records, `evidence/AUD-001-E006/E009/E011/E013.md` | E006, E009, E011, E013, E023–E030 | — |
| F017/F018 "confirmed by static review" vs registered "probable" | Technical report §6 now distinguishes method (evidence class) from confidence: repository facts established by inspection; outside arrangements (hosted backups, monitoring, server-side retention, region, processor agreement) unverified; legal questions unresolved; absence of repository documentation does not prove absence. Findings F017/F018 gain a "Confidence note"; confidence stays "probable". DOCX §4 wording for F017/F018 corrected | `reports/source/build_technical_report.py`, `reports/TECHNICAL-REPORT.md`, `findings/AUD-001-F017.md`, `F018.md`, `reports/source/build_report.py`, DOCX + previews | E010, E014, E018 | — |
| Partner files | PPTX: no affected wording, unchanged. DOCX: regenerated, all 8 pages inspected | `reports/ParkMatiq-AUD-001-Partner-Report.docx`, `reports/previews/docx/`, `reports/VISUAL-QA.md` | `evidence/logs/fc/FC-office-structure.txt` | Microsoft Office not observed |

Status: ready for independent final review; not independently approved; remediation, policy, residual-risk and
merge approvals pending.
