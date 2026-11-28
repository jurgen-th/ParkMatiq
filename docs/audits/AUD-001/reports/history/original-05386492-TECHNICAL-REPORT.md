# ParkMatiq — AUD-001 Technical Audit Report

| Item | Value |
| --- | --- |
| Repository | https://github.com/jurgen-th/ParkMatiq |
| Branch | `audit/AUD-001-framework` |
| Application baseline | `c49bdea6589d56bb5939662ae4930303526c5da9` (main) |
| Framework HEAD at start | `d271809370873fade477edc4c30290f2f114da11` |
| Audit date | 2026-11-28 (UTC) |
| Auditor | Claude Code (automated multidisciplinary audit) |
| Independent quality review | **pending** (ChatGPT) |
| Remediation / merge approval | **not requested** — proposals only |

This is an evidence-based audit, not a certification, penetration test or legal opinion.
Every claim links to a finding (`AUD-001-F###`) or evidence record (`AUD-001-E###`).

## 1. Executive summary

ParkMatiq is a client-only React PWA that shows Dutch street-parking prices from a bundled
RDW snapshot, times a "parking session" with per-minute cost, keeps a history and produces
a PDF receipt, with optional Supabase accounts and sync. The core per-minute tariff engine is
well built and correct in Amsterdam time across minute, midnight, year and DST boundaries
(E006), and several privacy and safety choices are sound (E010, E011, E013).

It is **not ready for a public or paid release**. Four High findings affect what drivers
believe about money and parking rights:

1. Sessions and receipts look like paid parking although nothing is paid (F001).
2. A resident permit is honoured in the wrong municipality (F002).
3. Background sync can resurrect stopped sessions, delete running ones and revert settings (F003).
4. "Free parking" is asserted where data is merely missing or incomplete (F004).

Totals: **22 findings** — High 4, Medium 12, Low 5, Informational 1; confidence 17 confirmed,
4 probable, 1 unverified; **8 release blockers** (F001, F002, F003, F004, F010, F016, F017, F018).
Coverage: 100 checks — 70 verified, 17 partial, 13 blocked (live Supabase, native devices,
provider terms, screen reader, non-Chromium browsers).

## 2. Scope and method

- Scope: all 81 tracked application/config files at baseline (inventory: `evidence/inventory.csv`);
  15 domains D01–D15 expanded into 100 checks (`COVERAGE.csv`).
- Method (METHOD.md): full static read (E001); schema, CI, privacy and documentation reviews
  (E010, E014, E018, E021); executable checks on the unmodified baseline using audit-only
  harnesses (`evidence/harnesses/`): Node loader shim for Vite imports, tariff and data
  harnesses, an in-memory Supabase fake, Playwright/Chromium journeys with all external hosts
  blocked, axe-core accessibility, CDP throttling.
- Environment: Node 22.23.5 (CI uses 24), npm 10.9.9, Chromium 158, Playwright 1.63.0,
  axe-core 4.10.3, Python 3.13.18 (E002).
- Not used: production services, real accounts, devices, payments. Synthetic data only.

## 3. Architecture and data flows

See [phases/P01.md](../phases/P01.md) for the full map, threat model and data inventory.

```text
Driver's phone (browser/PWA)
  screens ─► services (thin) ─► utils ─► localStorage  (source of truth)
                                   └──► Supabase (accounts, profiles, sessions)  [optional]
  bundled RDW zone snapshot (4.06 MB, 2026-08-02) ─► tariff engine ─► price/cost
  map tiles: CARTO · address search: Nominatim · EV points: Open Charge Map
  NO payment provider · NO native project · NO server of its own
```

Key properties: local-first writes with fire-and-forget sync and server-wins pull (F003);
tariff evaluated from the device clock (F005); zone data generated offline by
`scripts/build-zones.py` without validation (F006).

## 4. Test summary

`evidence/test-log.csv` holds 130 executed test rows (61 pass, 59 fail, 10 observations).

| Suite | Result | Evidence |
| --- | --- | --- |
| Existing unit tests (only test file) | 8/8 pass in UTC and Amsterdam | E003 |
| Production build | exit 0; 811 kB main chunk | E004 |
| npm audit | 20 advisories (2 critical) | E005 |
| Tariff engine, 21 cases | Amsterdam 17/21; UTC 11/21; New York 9/21 | E006 |
| Zone data scan | overlaps, test zones, 70 reused area ids | E008 |
| Real-data checks | permit wrong in 48 municipality pairs; savings −€40,80 | E009 |
| Sync scenarios (fake backend) | 6/11 pass; S1–S5 fail | E011 |
| Browser journey/robustness | 9/16 pass | E013 |
| Accessibility (axe-core) | contrast fails on 7/8 light screens + dark login | E015 |
| Performance | 22.3 s to first price on throttled link | E017 |

## 5. Verified strengths

| Strength | Evidence |
| --- | --- |
| Per-minute billing inside paid windows is correct in Amsterdam time at minute, midnight, year and DST boundaries | E006 |
| Live cost, summary amount and receipt total agree (€3,21 for 30 min at €6,42/h) | E013 T07-03/04 |
| Zone data load failure shows "Tarief onbekend", never "free" | E013 T07-09 |
| Zone names rendered with `textContent` (no HTML injection from RDW data) | E001, E008 |
| RLS on both tables for all operations; no anon grants; safe delete function (repository version) | E010 |
| Shared-phone protection: previous account/guest data not merged without consent | E011 S6/S7 |
| No secrets or service key in bundle; fonts self-hosted; only tile hosts contacted | E016, E013 |
| Corrupted local history tolerated; offline relaunch prices in Chromium | E013 T07-12/14 |
| Tariff lookup is fast (≈0.18 ms) once data is loaded | E017 |

## 6. Findings

Full records in `findings/`; register in `reports/FINDINGS.csv`.

| ID | Title | Sev. | Conf. | Blocker |
| --- | --- | --- | --- | --- |
| F001 | Sessions look paid although nothing is paid | High | confirmed | yes |
| F002 | Resident permit is honoured in the wrong municipality | High | confirmed | yes |
| F003 | Background sync can resurrect stopped sessions, delete running ones and revert settings | High | confirmed | yes |
| F004 | 'Free parking' is shown where the data is merely missing or incomplete | High | probable | yes |
| F005 | Prices depend on the phone's time-zone setting | Medium | confirmed | no |
| F006 | Zone data is not validated before shipping | Medium | confirmed | no |
| F007 | Driver's own daily maximum lowers the recorded price | Medium | confirmed | no |
| F008 | 'Had je kunnen besparen' can show negative or inflated savings | Medium | confirmed | no |
| F009 | Sessions can be lost silently on this device | Medium | confirmed | no |
| F010 | Native app is not ready: plugins unused and Capacitor version has a critical advisory | Medium | probable | yes (native) |
| F011 | Known-vulnerable dependencies in the build and runtime tree | Low | confirmed | no |
| F012 | No Content-Security-Policy around tokens and location history | Low | confirmed | no |
| F013 | Accessibility gaps: contrast, unnamed map control, motion | Medium | confirmed | no |
| F014 | 'Download alles' and 'Verwijder alle data' are incomplete | Medium | confirmed | no |
| F015 | Authentication weaknesses in demo mode and policy inconsistencies | Low | confirmed | no |
| F016 | No automated tests on money, sync or auth; deploy runs without tests | Medium | confirmed | yes |
| F017 | Operational readiness is undocumented: monitoring, backups, rollback | Medium | probable | yes |
| F018 | Location history kept indefinitely; privacy statement not legally reviewed | Medium | probable | yes |
| F019 | First price can take ~20 s on a slow mobile connection | Medium | confirmed | no |
| F020 | Architecture documentation and code have drifted | Low | confirmed | no |
| F021 | Receipt shows the wrong rate for sessions that start outside paid hours | Low | confirmed | no |
| F022 | Third-party provider terms and quotas are unconfirmed | Informational | unverified | no |

Severity vs. blocker: blockers are chosen by release consequence, not severity alone.
F010, F016, F017, F018 are Medium but block the release types they govern (native store
release; any production deployment; commercial/account operation; public account release).

## 7. Coverage and unknowns

| Domain | Verified | Partial | Blocked |
| --- | --- | --- | --- |
| D01 Product/journeys | 6 | 0 | 1 |
| D02 Architecture | 4 | 1 | 0 |
| D03 Money/time | 12 | 0 | 0 |
| D04 Zones/external data | 5 | 2 | 1 |
| D05 Persistence/sync | 6 | 1 | 1 |
| D06 AuthN/AuthZ | 2 | 2 | 2 |
| D07 Supabase/DB | 5 | 1 | 2 |
| D08 App security | 5 | 2 | 0 |
| D09 Privacy | 4 | 2 | 0 |
| D10 UX/accessibility | 4 | 1 | 1 |
| D11 PWA/offline | 4 | 0 | 1 |
| D12 Native/device | 1 | 1 | 3 |
| D13 Performance | 4 | 1 | 0 |
| D14 Testing/quality | 4 | 1 | 0 |
| D15 Delivery/ops/commercial | 4 | 2 | 1 |
| **Total** | **70** | **17** | **13** |

Main unknowns: deployed Supabase policies, auth settings and backups (A03); native behaviour
(A04); provider terms and RDW coverage completeness (A05); deployed headers/compression (A07);
iOS Safari/Firefox; manual screen-reader behaviour.

## 8. Rejected and unverified hypotheses

| ID | Hypothesis | Outcome | Evidence |
| --- | --- | --- | --- |
| R1 | XSS via RDW zone names in map popups | Rejected: `textContent`/React escaping | E001, E008 |
| R2 | Cross-user access through missing RLS | Not found in repository; live unverified (A03) | E010 |
| R3 | Guest/previous account data merged into new account | Rejected (S6/S7 pass) | E011 |
| R4 | Zone file failure reported as free | Rejected (T07-09) | E013 |
| R5 | Boundary/DST mis-billing in Amsterdam time | Rejected | E006 |
| R6 | Third-party font/asset leakage | Rejected (tile hosts only) | E013 |
| R7 | Corrupted local storage crashes app | Rejected for history (T07-12) | E013 |
| R8 | Duplicate server rows when two devices stop | Rejected (S8b) | E011 |
| R9 | No pricing offline after install | Rejected in Chromium (T07-14) | E013 |
| U1 | Recovery tokens in hash conflict with HashRouter | Unverified (A03) | E001 |
| U2 | SW auto-update breaks lazy receipt chunks | Unverified, not reproduced | E016 |
| U3 | Web notifications/geolocation fail in Capacitor WebView | Unverified (A04), see F010 | E012 |

## 9. Proposed remediation (summary)

Full backlog with dependencies, owner roles, effort assumptions and acceptance tests:
`reports/REMEDIATION-BACKLOG.csv` (all approval status **pending**).

| Priority | Findings | Theme |
| --- | --- | --- |
| P0 | F001, F002, F003, F004, F016 | Truthful money/parking claims, permit fix, sync correctness, tests gate deploy |
| P1 | F005, F006, F007, F009, F010, F017, F018 | Amsterdam time, data validation, no silent loss, native, operations, privacy |
| P2 | F008, F011, F013, F014, F019, F022 | Insights, dependencies, accessibility, export/deletion, performance, provider terms |
| P3 | F012, F015, F020, F021 | Defence in depth, auth polish, docs, receipt rate line |

Effort ranges are rough orders of magnitude for one experienced developer; no costs or dates
are estimated by this audit.

## 10. Conditional readiness assessment and release gates

| Release type | Readiness | Gates that must be met (with acceptance tests in backlog) |
| --- | --- | --- |
| Closed demo with informed testers, local-only | Acceptable **if** testers are told nothing is paid and verdicts are indicative | G1 (F001 wording) recommended |
| Public web release, local-only, no payment | **Not ready** | G1 F001 · G2 F002 · G3 F004 · G4 F016 · G5 F018 (privacy notice/retention, legal review) |
| Public release with accounts/sync | **Not ready** | G1–G5 + G6 F003 · G7 live RLS/auth/deletion tests on disposable Supabase (A03) · G8 F017 |
| Native app-store release | **Not ready** | G1–G8 as applicable + G9 F010 with device test evidence (A04) |
| Paid parking service | **Not ready** | All above + G10 licensed provider integration and contract · F005 · F006 · F007 · F021 · F022 · legal review |

No gate is met by a successful build alone. Gates G7, G9 and parts of G5/G8/G10 require
access or decisions outside this audit.

## 11. Decisions needed from partners

1. Is ParkMatiq a price/timing assistant (no payment) or a parking-payment product? This
   determines F001 wording and the provider route.
2. What may the app assert where data is missing — "free" or "check the sign"? (F004)
3. Is the driver's daily maximum a warning or a price cap? (F007)
4. Retention period for location history and whether coordinates are stored server-side (F018).
5. Provide a disposable Supabase project and devices to close blocked checks (A03, A04).
6. Confirm provider terms/plans for tiles, search and EV data (F022, A05).
7. Who owns operations (monitoring, backups, incidents)? (F017)

## 12. Artifacts

Phase reports `phases/P00–P06.md`; findings `findings/`; evidence `evidence/` (records,
logs, harnesses, inventory, test-log); `COVERAGE.csv`; `ACCESS.md`; reports
`FINDINGS.csv`, `REMEDIATION-BACKLOG.csv`, partner DOCX/PPTX, `previews/`, `VISUAL-QA.md`,
`MANIFEST.csv`, `HANDOFF.md`.
