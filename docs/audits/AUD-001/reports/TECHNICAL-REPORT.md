# ParkMatiq — AUD-001 Technical Audit Report (revision CP1)

| Item | Value |
| --- | --- |
| Repository / branch | https://github.com/jurgen-th/ParkMatiq · `audit/AUD-001-framework` |
| Application baseline | `c49bdea6589d56bb5939662ae4930303526c5da9` (main) |
| Original audit | completed at `05386492` (independently reviewed); original report kept at `reports/history/original-05386492-TECHNICAL-REPORT.md` |
| This revision | Correction pass CP1 after independent quality review, 2026-11-28 (UTC); starting HEAD `05386492` |
| Independent re-review | **pending** |
| Remediation / merge approval | **not requested** — all fixes are proposals, approval pending |

This is an evidence-based audit, not a certification, penetration test or legal opinion. Claims
link to findings (`AUD-001-F###`) and evidence (`AUD-001-E###`). "Verified" in coverage means the
check *as worded* was answered with the cited evidence (it may have produced a finding). Static
answers to runtime questions are "partial". Simulated-backend results are labelled as such.

## 1. Executive summary

ParkMatiq is a client-only React PWA that shows Dutch street-parking prices from a bundled RDW
snapshot (2 Aug 2026), times a "parking session" with per-minute cost, keeps a history and
produces a PDF receipt, with optional Supabase accounts and sync. **No payment is made to any
municipality or provider.** Displayed prices and receipts are estimates from open data; the audit
infers no real charges or completed payments from them.

What holds, within the tested scope: with the device clock on Europe/Amsterdam, the per-minute
engine produced the expected amounts for every tested minute, midnight, year-end and DST case
(17/17 time-zone-category assertions, E023); a running session survives reload, offline
relaunch and a service-worker update; recorded sessions keep their tariff basis when the zone data
changes (E026, E027). These strengths do **not** cover devices in other time zones (F005) or zones
with overlapping data windows (F006).

It is **not ready for a public, account, native or paid release**. Four High findings: sessions look
paid although nothing is paid (F001); a resident permit is honoured in other municipalities
(465 cases across 147 municipality pairs, F002); account sync can resurrect or delete sessions and
revert settings — confirmed as client logic against a documented simulated backend, unverified
against a real Supabase project (F003); "free parking" is asserted where data is missing (F004).

Totals: **23 findings** — High 4, Medium 12, Low 6, Informational 1;
confidence 18 confirmed, 4 probable, 1 unverified.
Blockers by release type: closed demo 0, public local-only 5, account 8,
native 9, paid 16 (§10). Coverage: 114 checks — 78 verified, 22 partial, 14 blocked.

## 2. Scope and method

- Scope: the 81 application/config files tracked at the baseline plus the 14 framework files at
  `d271809` (inventory snapshot of 95 rows, `evidence/inventory.csv`; audit outputs are excluded and
  listed in `reports/MANIFEST.csv`). 15 domains expanded to 114 checks (`COVERAGE.csv`; CP1 split
  and added rows with new stable IDs, none deleted — column `cp1_change`).
- Method: full static read (E001); schema/CI/privacy/documentation reviews (E010, E014, E018, E021);
  audit-only harnesses on the unmodified baseline (`evidence/harnesses/`): Node loader shim, tariff and
  data harnesses, in-memory Supabase fake (semantics: `evidence/harnesses/FAKE-SUPABASE-SEMANTICS.md`),
  Playwright/Chromium journeys with every non-local host unresolvable, axe-core, CDP throttling,
  a local service-worker version switch.
- CP1 harness rules: exit 0 = all assertions pass, 1 = application assertion failure(s), 2 = harness
  error; "observe" rows (measurements, undefined policies) never decide pass/fail; IDs are stable.
- Environment: Node 22.23.5 (CI uses 24), npm 10.9.9, Chromium 158, Playwright 1.63.0, axe-core 4.10.3,
  Python 3.13.18. No production services, real accounts, devices or payments.

## 3. Architecture and data flows

Unchanged from the original audit — see [phases/P01.md](../phases/P01.md). Local-first writes with
fire-and-forget sync and server-wins pull (F003); tariff evaluated from the device clock (F005); zone
data generated offline by `scripts/build-zones.py` without validation (F006).

## 4. Test summary (CP1 reruns)

`evidence/test-log.csv` keeps the original rows (`run=original`) and adds the CP1 rows (`run=CP1`):
CP1 = 78 pass, 64 application assertion failures, 29 observations, **0 harness errors**.

| Harness (CP1) | Exit | Result | Evidence |
| --- | --- | --- | --- |
| tariff_cases.mjs — Europe/Amsterdam | 1 | 20/24 assertions; TZ category 17/17; fails OVERLAP T03-12, PARSE T03-18/26, LONG T03-20 | E023 |
| tariff_cases.mjs — UTC | 1 | 11/24; TZ category 8/17 | E023 |
| tariff_cases.mjs — America/New_York | 1 | 8/24; TZ category 5/17 | E023 |
| zone_cases.mjs | 1 | 1/3 (permit positive control pass; permit 465 cases; savings −€40,80) | E024 |
| sync_cases.mjs (simulated backend) | 1 | 6/11 (S1, S2, S3, S5 → F003; S4 → F009) | E025 |
| e2e.cjs | 1 | 24/38 (14 application failures, 0 harness errors) | E026 |
| sw_update.cjs | 0 | 4/4 | E027 |
| perf.cjs (observation) | 0 | U median 22,255 ms; G median 6,865 ms (5 runs each) | E028 |
| a11y.cjs | 1 | 4/13 | E029 |
| e2e_receipt_evening.cjs | 1 | 0/1 (F021) | E030 |
| Existing unit tests (original run) | 0 | 8/8 in UTC and Amsterdam | E003 |

Expected application failures are tied to findings in each harness summary (`knownFindingLinks`);
none was unexplained.

## 5. Verified strengths (scoped to what was exercised)

| Strength | Scope and limits | Evidence |
| --- | --- | --- |
| Per-minute billing inside paid windows gives the expected amounts at minute, midnight, year-end and DST boundaries, including paid windows spanning the clock change | Device time zone Europe/Amsterdam only; not other device time zones (F005); not schedules with overlapping windows (F006); autumn repeated hour not tested | E023 |
| Live cost, summary and stored cost agree for a 30-minute synthetic session | Chromium, local build; Zone 10 at €6.42/h | E026 T07-03/04 |
| A running session survives a reload (same start time, tariff basis, elapsed time, cost), an offline relaunch and a service-worker version change | Chromium; local servers; renamed-chunk updates (U2) not tested | E026 T07-16, T07-19; E027 |
| Recorded sessions keep their tariff basis after the zone data changes (active, completed and history) | Data change simulated by serving doubled tariffs; positive control shows new data was served | E026 T07-17a–d, 17p |
| When the zone **file fails to load**, the app says "Tarief onbekend", not "free" | Applies to load failure only. Where the file loads but has **no zone near the location**, the app can say "free" (F004) | E026 T07-09; E024 T04-03 |
| Location permission denied → tariff "unknown", €0, explicit message | Browser only; native permission flows untested | E026 T07-18 |
| Zone names cannot inject HTML into the map popups | Static review + data scan | E001, E008 |
| Repository schema defines RLS on both tables for all operations, grants only to `authenticated`, safe `delete_user` | **Repository policies only** — deployed project not tested (A03) | E010 |
| On a shared device a second account does not see or upload the previous user's data | **Client logic under the simulated backend** only | E025 S6/S7 |
| No analytics/tracking SDK in `package.json` or `src/`; fonts self-hosted; during the scripted journeys the only third-party hosts requested were CARTO tile servers | Not exercised: address search (sends the typed text to Nominatim), EV layer (Open Charge Map, map area, needs key), Supabase (backend off). Tile requests reveal the viewed area to CARTO | E001, E026 T07-net |

## 6. Findings

Full records in `findings/`; register in `reports/FINDINGS.csv` (with evidence class and gate matrix).

**Evidence-class counting rule.** Each finding is counted once, under the strongest evidence that
demonstrates its behaviour, in this order: (1) executable test against the baseline (local build or
unmodified modules); (2) executable test with a simulated backend; (3) tool/scanner output or
build-output inspection without behavioural reproduction; (4) static code/configuration review only;
(5) external source only. Supporting evidence of weaker classes is still cited. Counts:
executable 14 · simulated backend 1 · tool/inspection 3 · static only 4 · external 1.
Evidence class describes the method; confidence is judged separately. F016 and F020 are "confirmed"
because their facts lie in the repository itself (workflow, tests, documentation vs code). F017 and F018
are static-class but remain "probable": the repository facts (no monitoring, migration or backup set-up in
the repository; full-precision coordinates stored with no retention logic in code or schema; privacy text
marked unreviewed) are established by inspection, while arrangements outside the repository (hosted
backups, monitoring, any server-side retention job, hosting region and processor agreement) are
unverified and the legal questions are unresolved — missing repository documentation does not prove those
arrangements are absent. F003 is confirmed only for client logic under the documented fake.

| ID | Title | Sev. | Conf. | Evidence class | Demo | Public | Account | Native | Paid |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F001 | Sessions look paid although nothing is paid | High | confirmed | exec | R | B | B | B | B |
| F002 | Resident permit is honoured in the wrong municipality | High | confirmed | exec | R | B | B | B | B |
| F003 | Background sync can resurrect stopped sessions, delete running ones and revert settings | High | confirmed | sim | – | – | B | B | B |
| F004 | 'Free parking' is shown where the data is merely missing or incomplete | High | probable | exec | R | B | B | B | B |
| F005 | Prices depend on the phone's time-zone setting | Medium | confirmed | exec | R | R | R | R | B |
| F006 | Zone data is not validated before shipping | Medium | confirmed | exec | R | R | R | R | B |
| F007 | Driver's own daily maximum lowers the recorded price | Medium | confirmed | exec | R | R | R | R | B |
| F008 | 'Had je kunnen besparen' can show negative or inflated savings | Medium | confirmed | exec | R | R | R | R | R |
| F009 | Sessions can be lost silently on this device | Medium | confirmed | exec | R | R | B | B | B |
| F010 | Native app is not ready: plugins unused and Capacitor version has a critical advisory | Medium | probable | tool | – | – | – | B | B |
| F011 | Known-vulnerable dependencies in the build and runtime tree | Low | confirmed | tool | R | R | R | R | R |
| F012 | No Content-Security-Policy around tokens and location history | Low | confirmed | tool | – | R | R | R | R |
| F013 | Accessibility gaps: contrast, unnamed map control, motion | Medium | confirmed | exec | – | R | R | R | R |
| F014 | 'Download alles' and 'Verwijder alle data' are incomplete | Medium | confirmed | exec | – | R | R | R | B |
| F015 | Authentication weaknesses in demo mode and policy inconsistencies | Low | confirmed | exec | R | R | R | R | R |
| F016 | No automated tests on money, sync or auth; deploy runs without tests | Medium | confirmed | static | R | B | B | B | B |
| F017 | Operational readiness is undocumented: monitoring, backups, rollback | Medium | probable | static | – | R | B | B | B |
| F018 | Location history kept indefinitely; privacy statement not legally reviewed | Medium | probable | static | R | B | B | B | B |
| F019 | First price is slow on a throttled connection (measured locally) | Medium | confirmed | exec | R | R | R | R | R |
| F020 | Architecture documentation and code have drifted | Low | confirmed | static | R | R | R | R | R |
| F021 | Receipt shows the wrong rate for sessions that start outside paid hours | Low | confirmed | exec | R | R | R | R | B |
| F022 | Third-party provider terms and quotas are unconfirmed | Informational | unverified | external | R | R | R | R | B |
| F023 | Amount parsing, display rounding and session-length bounds are undefined | Low | confirmed | exec | R | R | R | R | B |

B = blocks; R = residual risk requiring explicit acceptance by the named role (see FINDINGS.csv);
– = not applicable. The audit accepts no risk on anyone's behalf.

## 7. Coverage and unknowns

| Domain | Verified | Partial | Blocked |
| --- | --- | --- | --- |
| D01 Product and user journeys | 6 | 2 | 1 |
| D02 Architecture and maintainability | 4 | 1 | 0 |
| D03 Parking and money correctness | 14 | 1 | 0 |
| D04 Zones and external data | 5 | 3 | 1 |
| D05 Persistence and synchronization | 6 | 1 | 1 |
| D06 Authentication and authorization | 2 | 2 | 2 |
| D07 Supabase and database | 5 | 1 | 2 |
| D08 Application security | 5 | 2 | 0 |
| D09 Privacy and retention | 4 | 2 | 0 |
| D10 UX and accessibility | 6 | 2 | 1 |
| D11 PWA and offline behavior | 6 | 0 | 1 |
| D12 Native and device behavior | 2 | 1 | 3 |
| D13 Performance and scalability | 4 | 1 | 1 |
| D14 Testing and engineering quality | 5 | 1 | 0 |
| D15 Delivery operations and commercial readiness | 4 | 2 | 1 |
| **Total** | **78** | **22** | **14** |

CP1 coverage changes (details in `COVERAGE.csv` column `cp1_change`): D03-C12 narrowed to reload
recovery (now executed) with duplicate start/stop split to D03-C14/C15; D03-C08 snapshot immutability
now executed; D03-C10 (special-day tariffs) downgraded to partial (not executed); D10-C03 narrowed and
downgraded to partial, with keyboard journey (C07), reflow (C08) and zoom meta (C09) added; D11-C02
narrowed to configuration, with an executed SW transition (D11-C06) and offline interruption (D11-C07)
added; D01-C05/C07 and D04-C06 split; new D12-C06, D13-C06, D14-C06. Repository-only scope made explicit.

Remaining gaps (none closed without evidence):

| Gap | Checks | Gates affected | Missing access/tool | Safe verification steps | Owner action | Can proceed independently |
| --- | --- | --- | --- | --- | --- | --- |
| Live Supabase isolation, auth, reset, deletion, sync | D05-C08, D06-C02, D06-C03, D07-C03, D07-C04, D07-C07, D09-C05, D15-C04 | Account, native, paid | Disposable Supabase project with repo schema + 2 synthetic users (A03) | Apply schema to throwaway project; run F003 acceptance (b), cross-user read/write attempts with each user's token, password reset via test inbox, delete_user then row counts | Provide project/keys via secure channel; never production | Client fixes for F003/F009 and their fake-backend tests |
| Native device behaviour | D12-C02..C04 | Native, paid (if native) | Android SDK/device, macOS+Xcode/iPhone (A04) | Build, run F010 acceptance on one device per platform | Provide toolchain/devices | Capacitor upgrade and plugin wiring proposals |
| Safari/Firefox | D11-C05 | Public and later | Browsers not in audit environment | Rerun e2e.cjs journeys manually or with WebKit/Firefox runners | Provide browsers/devices | — |
| Screen reader | D10-C04 | Public and later (owner acceptance) | VoiceOver/TalkBack | Manual script in F013 acceptance | Arrange manual test | Contrast/motion fixes |
| Provider terms and RDW coverage | D04-C04, D04-C07, D15-C06 | Public (owner confirmation), paid (blocker) | Terms pages/contracts (A05) | Record terms, keys, limits per provider | Confirm or contract | Configuration proposals |
| Deployed headers and performance | D08-C06, D13-C06 | Public and later | Authorisation to inspect deployed site (A07) | Read-only header fetch; perf.cjs against deployed URL | Authorise scoped check | Local CSP and loading proposals |

## 8. Rejected and unverified hypotheses

Unchanged from the original report (R1–R9, U1–U3), with CP1 notes: R4 restricted to zone-file load
failure (missing coverage → F004); R9 rerun as T07-14a/14b (14b priced via browser HTTP cache, not the
SW cache); U2 still unverified — E027 tested a service-worker update without renamed chunks.

## 9. Proposed remediation (summary)

`reports/REMEDIATION-BACKLOG.csv` — each acceptance test now names the behaviour, fixture/environment,
exact assertions, controls, regression checks, live/device/manual steps and open decisions. Where a fix
is checked with a suite that still fails for other unresolved findings, the criterion names the target
assertions that must pass and applies a no-new-regression rule against the recorded CP1 baseline
(`evidence/logs/cp1/` at 681a3d8): baseline passes must still pass, assertions affected by the change are
listed, failures linked to other findings may remain, and the suites keep their nonzero exit status (final
cleanup FC). These are future criteria; none has been met. All approval status **pending**; nothing
implemented.

| Priority | Theme | Findings |
| --- | --- | --- |
| P0 | Honest payment wording, permit fix, safe sync, no 'free' from missing data, tests gate deployment | F001, F002, F003, F004, F016 |
| P1 | Amsterdam time, data validation, personal day maximum decision, no silent loss, native, operations, privacy | F005, F006, F007, F009, F010, F017, F018 |
| P2 | Insights, dependencies, accessibility, export/deletion, loading time, provider terms | F008, F011, F013, F014, F019, F022 |
| P3 | CSP, auth polish, docs, receipt rate line, parsing/rounding/session bound | F012, F015, F020, F021, F023 |

F007 and F023 contain unresolved product decisions (personal daily maximum; rounding policy and
session bound) — the audit does not choose them. F019's 5-second budget is an audit proposal, not
owner-approved; measured options are listed before any architectural change.

## 10. Conditional readiness and release gates

A release type is ready only when every finding marked **B** for it passes its acceptance test and
every **R** item has documented acceptance by the named role. A successful build is not evidence.

| Release type | Readiness today | Blocking findings | Also required | Residual risks needing explicit acceptance |
| --- | --- | --- | --- | --- |
| Informed closed demo (local-only) | Acceptable only with conditions | none | Written tester briefing that nothing is paid and verdicts are indicative | F001, F002, F004, F005, F006, F007, F008, F009, F011, F015, F016, F018, F019, F020, F021, F022, F023 |
| Public local-only price/timing assistant | Not ready | F001, F002, F004, F016, F018 | Legal review of privacy notice (F018) | F005, F006, F007, F008, F009, F011, F012, F013, F014, F015, F017, F019, F020, F021, F022, F023 |
| Account/sync release | Not ready | F001, F002, F003, F004, F009, F016, F017, F018 | Disposable-Supabase live tests (A03): F003 acceptance (b), isolation, reset, deletion; monitoring and restore test (F017) | F005, F006, F007, F008, F011, F012, F013, F014, F015, F019, F020, F021, F022, F023 |
| Native app release | Not ready | F001, F002, F003, F004, F009, F010, F016, F017, F018 | Device tests on Android and iOS (A04) | F005, F006, F007, F008, F011, F012, F013, F014, F015, F019, F020, F021, F022, F023 |
| Paid parking service | Not ready | F001, F002, F003, F004, F005, F006, F007, F009, F010, F014, F016, F017, F018, F021, F022, F023 | Licensed payment/registration partner and contract; legal review; all public/account(/native) gates; payment-grade rounding and session rules (F023) | F008, F011, F012, F013, F015, F019, F020 |

Notes on the three findings the review asked to reassess:
- **F005 (time zone)** — blocks the paid service; for the demo, public, account and native releases it is
  residual risk (drivers whose device is not on Europe/Amsterdam see shifted paid windows) that the
  product owner must accept explicitly or fix first.
- **F006 (data validation)** — blocks the paid service; elsewhere residual risk for product owner and
  data owner (Oss zones show double cost; test zones searchable; prices from 2026-08-02 may be stale).
- **F009 (silent loss)** — blocks account, native and paid releases (logout loss is account behaviour;
  records must not vanish); residual risk for the demo and the public local-only release (storage-full
  and two-tab cases are rare), to be accepted by the product owner.

## 11. Measurements

- Original E017: one run, 22.3 s, uncompressed local `vite preview`, CPU 4×, 1.6 Mbps/150 ms, cache
  disabled. CP1 E028 repeated it: uncompressed 22,212–22,782 ms (median 22,255, n=5); with gzip on an
  audit-only local server 6,831–6,869 ms (median 6,865, n=5). These are **local** measurements;
  deployed performance is unverified (A07). The 5 s budget is proposed, not approved.
- Tariff lookup ≈0.15–0.18 ms once data is loaded (single runs, E009/E024).

## 12. Decisions needed from partners

1. Price/timing assistant or payment product (F001, paid gate).
2. What the app may say where data is missing (F004).
3. Personal daily maximum: warn, stop or cap (F007).
4. Rounding policy and maximum session duration (F023).
5. Location-history retention, with legal advice (F018).
6. Accept or reject each residual risk listed in §10 for the chosen release type.
7. Provide a disposable Supabase project, test devices and provider terms (§7).
8. Name an operations owner (F017); approve or replace the proposed load-time budget (F019).

## 13. Artifacts

Phase reports `phases/P00–P06.md` and `phases/CP1.md`; findings `findings/`; evidence `evidence/`
(records, `logs/` and `logs/cp1/`, harnesses, inventory, test-log); `COVERAGE.csv`; `ACCESS.md`;
reports `FINDINGS.csv`, `REMEDIATION-BACKLOG.csv`, partner DOCX/PPTX, `previews/`, `VISUAL-QA.md`,
`AUDIT-CORRECTION-RESPONSE.md`, `HANDOFF.md`, `MANIFEST.csv`; originals in `reports/history/`.
