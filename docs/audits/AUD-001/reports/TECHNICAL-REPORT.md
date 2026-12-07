# ParkMatiq — AUD-001 Technical Audit Report (edition 2)

| Item | Value |
| --- | --- |
| Repository / branch | https://github.com/jurgen-th/ParkMatiq · `audit/AUD-001-framework` |
| Application baseline | `0c905ef2b47b1adc27818d3e06517a774b5906a5` (main, 2026-12-07) |
| Edition | 2 — full re-audit of the current app state, 2026-12-07 (UTC). Replaces edition 1 (baseline `c49bdea`, final commit `22ad3d6`), which remains in git history |
| Independent review | **pending** |
| Remediation / merge approval | **not requested** — all fixes are proposals, approval pending |

This is an evidence-based audit, not a certification, penetration test or legal opinion. Claims
link to findings (`AUD-001-F###`) and evidence (`AUD-001-E###`). "Verified" in coverage means the
check *as worded* was answered with the cited evidence (it may have produced a finding). Static
answers to runtime questions are "partial". Simulated-backend results are labelled as such.
Edition-2 IDs are new; they do not correspond to edition-1 IDs.

## 1. Executive summary

ParkMatiq is a client-only React PWA that shows Dutch street-parking prices from a bundled RDW
snapshot (2 August 2026), times a "parking session" with per-minute cost, keeps a history, produces a
PDF receipt and (new) a monthly bookkeeping CSV, and can suggest starting or stopping a session from
the phone's movement (new). Optional Supabase accounts and sync exist. **No payment is made to any
municipality or provider.** Since edition 1 the repository also builds a *presentation* version with
invented history, a simulated GPS and a developer panel, and every deploy publishes it at `/demo/` next
to the real app.

What holds, within the tested scope: with the device on Europe/Amsterdam the per-minute engine gives the
expected amounts at every tested boundary (17/17, E006); a running session survives reload, offline
relaunch and a service-worker update (E011, E013); recorded sessions keep their tariff basis when data
changes; the production bundle contains no developer panel or demo code (E018, T07-24); drive-detection
prompts behave as stated on synthetic traces (6/6, E017).

It is **not ready for a public, account, native or paid release**. Five High findings: sessions, receipts
and the bookkeeping export look paid although nothing is paid (F001); the published presentation build
shares storage with the real app and, when opened on the same device, deleted a running session,
overwrote the profile and settings and added 18 invented sessions — under a simulated backend those were
then uploaded to the signed-in account (F002); a resident permit is honoured in other municipalities
(F003); account sync can resurrect, delete or revert data (F004, simulated backend); and "free parking"
is asserted where data is missing (F005). Developer tooling is publicly reachable and production screens
still say "demo" (F006, Medium).

Totals: **26 findings** — High 5, Medium 14, Low 6, Informational 1;
confidence 21 confirmed, 4 probable, 1 unverified.
Blockers by release type: closed demo 0, public 8, account 11,
native 12, paid 19 (§10). Coverage: 124 checks — 88 verified, 22 partial, 14 blocked.

## 2. Scope and method

- Scope: 93 application/config files tracked at the baseline plus the audit framework
  (`evidence/inventory.csv`, 107 rows). 38 non-audit files changed since edition 1, 12 of them new
  (`src/demo/*`, `.env.demo`, StartPrompt, CheaperNearby, expenseExport, tariffText).
- Domains: the 15 required domains plus **D16 Demo, developer and presentation tooling**, added in this
  edition because the baseline now ships such tooling and no single required domain covers it
  (124 checks, `COVERAGE.csv`).
- Method: full static read (E001); schema/CI/privacy/documentation reviews (E010, E019, E020, E021, E023);
  audit-only harnesses on the unmodified baseline (`evidence/harnesses/`): Node loader shim, tariff, data,
  sync (in-memory Supabase fake, `FAKE-SUPABASE-SEMANTICS.md`) and drive-detection harnesses; Playwright/Chromium
  journeys with every non-local host unresolvable; a local reproduction of the published GitHub Pages
  layout (app at `/ParkMatiq/`, presentation build at `/ParkMatiq/demo/`, one origin) (E012); axe-core;
  CDP throttling; a local service-worker version switch.
- Harness rules: exit 0 = all assertions pass, 1 = application assertion failure(s), 2 = harness error;
  "observe" rows never decide pass/fail.
- Environment: Node 22.23.5 (CI uses 24), npm 10.9.9, Chromium 158, Playwright 1.63.0, axe-core 4.10.3,
  Python 3.13. No production services, real accounts, devices or payments; the live site was not opened.

## 3. Architecture and data flows

See [phases/P01.md](../phases/P01.md). Local-first writes with fire-and-forget sync and server-wins pull
(F004); tariff evaluated in the device time zone (F007); zone data generated offline without validation
(F008). New: a foreground drive detector (`driveDetect.js`) with a timing hook that only the presentation
build fills; the presentation build (`VITE_DEMO`, `src/demo/`) writes into the same `pw_*` storage keys as the
app; GitHub Pages serves both builds from one origin, so they share one browser storage, and the app's
service worker (scope `/ParkMatiq/`) also answers navigations to `/ParkMatiq/demo/`.

## 4. Test summary

`evidence/test-log.csv`: 198 rows — 86 pass, 75 application assertion failures,
37 observations, **0 harness errors** in the recorded runs.

| Harness | Exit | Result | Evidence |
| --- | --- | --- | --- |
| tariff_cases.mjs — Europe/Amsterdam | 1 | 20/24; TZ category 17/17; fails T03-12 (F008), T03-18/26/20 (F025) | E006 |
| tariff_cases.mjs — UTC | 1 | 11/24; TZ category 8/17 (F007) | E006 |
| tariff_cases.mjs — America/New_York | 1 | 8/24; TZ category 5/17 (F007) | E006 |
| zone_cases.mjs | 1 | 1/3 (permit positive control pass; permit 465 cases F003; savings −€40,80 F010) | E008 |
| sync_cases.mjs (simulated backend) | 1 | 6/12 (S1, S2, S3, S5 → F004; S4 → F011; S9 demo upload → F002) | E009 |
| e2e.cjs | 1 | 23/42 (19 application failures linked to findings) | E011 |
| demo_isolation.cjs (published layout) | 1 | 0/4 (F002); T12-05 observation: blank first visit with app installed | E012 |
| sw_update.cjs | 0 | 4/4 | E013 |
| a11y.cjs | 1 | 4/13 (F013) | E014 |
| e2e_receipt_evening.cjs | 1 | 0/1 (F024) | E015 |
| perf.cjs (observation) | 0 | median 22.8 s uncompressed, 6.9 s gzip (5 runs each) | E016 |
| drive_cases.mjs | 0 | 6/6 | E017 |
| Existing unit tests | 0 | 8/8 | E003 |

Harness reliability: a first e2e run produced a false failure on T07-20 (the focus matcher accepted the page
body, whose text contains the button label); the matcher was tightened and the suite rerun — T07-20 passes.
An earlier wall-clock-dependent version of T07-14 was replaced by a controlled clock. Every remaining failure
is linked to a finding.

## 5. Verified strengths (scoped to what was exercised)

| Strength | Scope and limits | Evidence |
| --- | --- | --- |
| Per-minute billing gives expected amounts at minute, midnight, year-end and DST boundaries | Device on Europe/Amsterdam only (F007); not overlapping-window schedules (F008) | E006 |
| Live cost, summary and stored cost agree for a 30-minute session | Chromium; Zone 10 €6.42/h | E011 T07-03/04 |
| A running session survives reload, offline relaunch and a service-worker version change | Chromium; renamed chunks (U2) not tested | E011 T07-16, T07-19; E013 |
| Recorded sessions keep their tariff basis after the zone data changes | Simulated data change with positive control | E011 T07-17 |
| Zone-file load failure and denied location both give "unknown", never "free" | Load failure only; missing coverage → F005 | E011 T07-09, T07-18 |
| The production app bundle contains no developer panel, seed, fake GPS or fake notifications | Bundle inspection + browser check; `/demo/` is a separate build (F002, F006) | E018; E011 T07-24 |
| Drive detection: one start prompt after a drive, none when declined, none from GPS wander or walking; one stop prompt while driving with a session | Synthetic 1 Hz traces; foreground web only | E017 |
| Repository schema: RLS on both tables for all operations; grants only to `authenticated` | Repository only (A03) | E010 |
| A second account on a shared device does not see or upload the previous user's data | Simulated backend | E009 S6/S7 |
| No analytics/tracking SDK; fonts self-hosted; last position stored only locally and rounded to ~100 m | Code review; deletion gap in F014 | E001, E019 |

## 6. Findings

Full records in `findings/`; register in `reports/FINDINGS.csv` (with evidence class and gate matrix).

**Evidence-class counting rule.** Each finding is counted once, under the strongest evidence that
demonstrates its behaviour: (1) executable test against the baseline; (2) executable test with a simulated
backend; (3) tool/scanner output or build-output inspection; (4) static review only; (5) external source only.
Counts: executable 17 · simulated backend 1 · tool/inspection 3 · static only 4 · external 1.
Confidence is judged separately: F016 and F018 are static-class and "probable" because arrangements outside the
repository are unverified; F004 is confirmed only for client logic under the documented fake; F002's storage
damage is confirmed on a local reproduction of the published layout, and its account-upload path only under the
simulated backend (whether accounts are enabled on the live site is not visible from the repository, U4).

| ID | Title | Sev. | Conf. | Evidence class | Demo | Public | Account | Native | Paid |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F001 | Sessions, receipts and the bookkeeping export look paid although nothing is paid | High | confirmed | exec | R | B | B | B | B |
| F002 | The public demo build can delete and overwrite real drivers' data | High | confirmed | exec | R | B | B | B | B |
| F003 | Resident permit is honoured in the wrong municipality | High | confirmed | exec | R | B | B | B | B |
| F004 | Background sync can resurrect stopped sessions, delete running ones and revert settings | High | confirmed | sim | – | – | B | B | B |
| F005 | 'Free parking' is shown where data is merely missing or incomplete | High | probable | exec | R | B | B | B | B |
| F006 | Developer and prototype tooling is publicly reachable, and production screens still say 'demo' | Medium | confirmed | exec | – | B | B | B | B |
| F007 | Prices depend on the phone's time-zone setting | Medium | confirmed | exec | R | R | R | R | B |
| F008 | Zone data is not validated before shipping | Medium | confirmed | exec | R | R | R | R | B |
| F009 | Driver's own daily maximum lowers the recorded price | Medium | confirmed | exec | R | R | R | R | B |
| F010 | 'Had je kunnen besparen' can show a negative saving | Medium | confirmed | exec | R | R | R | R | R |
| F011 | Sessions can be lost silently on the device | Medium | confirmed | exec | R | R | B | B | B |
| F012 | Native apps are not ready; Capacitor version has a critical advisory | Medium | probable | tool | – | – | – | B | B |
| F013 | Accessibility gaps: contrast, touch-target size, unnamed controls, motion | Medium | confirmed | exec | – | R | R | R | R |
| F014 | 'Verwijder alle data' leaves location data behind and export is incomplete | Medium | confirmed | exec | – | R | R | R | B |
| F015 | Privacy page no longer matches the services the app contacts | Medium | confirmed | exec | R | B | B | B | B |
| F016 | Location history kept without a retention limit; privacy notice not legally reviewed | Medium | probable | static | R | B | B | B | B |
| F017 | No automated tests gate deployment; every push also republishes the demo | Medium | confirmed | static | R | B | B | B | B |
| F018 | Operational readiness is undocumented: monitoring, backups, rollback | Medium | probable | static | – | R | B | B | B |
| F019 | First price is slow on a throttled connection (measured locally) | Medium | confirmed | exec | R | R | R | R | R |
| F020 | Known-vulnerable dependencies | Low | confirmed | tool | R | R | R | R | R |
| F021 | No Content-Security-Policy | Low | confirmed | tool | – | R | R | R | R |
| F022 | Demo-mode login accepts any password; password rules inconsistent | Low | confirmed | exec | R | R | R | R | R |
| F023 | Documentation and code have drifted | Low | confirmed | static | R | R | R | R | R |
| F024 | Receipt shows the wrong rate for sessions that start outside paid hours | Low | confirmed | exec | R | R | R | R | B |
| F025 | Amount parsing, rounding and session-length rules are undefined | Low | confirmed | exec | R | R | R | R | B |
| F026 | Third-party provider terms are unconfirmed (Esri, PDOK, Nominatim, Open Charge Map) | Informational | unverified | external | R | R | R | R | B |

B = blocks; R = residual risk requiring explicit acceptance by the named role (see FINDINGS.csv);
– = not applicable. The audit accepts no risk on anyone's behalf.

### 6.1 Demo, developer and presentation tooling (D16)

What exists: `npm run build:demo` sets `VITE_DEMO=1` (`.env.demo`). `src/main.jsx` then loads `src/demo/boot.jsx`,
which seeds a month of invented sessions (`seed.js`) when no finished sessions exist, sets a demo profile and
settings, removes the active-session key, replaces `navigator.geolocation` with a simulated position whose speed
is set by a slider (`fakeGeo.js`), turns notifications into on-screen toasts (`fakeNotify.js`) and shortens the
drive-detection waits through an `OVERRIDES` object exported by the production module `driveDetect.js`.
A floating "DEV" button opens a panel (`DevPanel.jsx`) to drive/park the simulated car, refill the month or wipe
all data. The deploy workflow builds this version on every push to main and publishes it at `/demo/`.

What the audit established:
- The production bundle is clean: no demo markers, and `OVERRIDES` is never written by production code (E018, E017, T07-24).
- Isolation fails: both builds live on one origin and use the same storage keys. Visiting `/demo/` once deleted a
  running session, replaced the profile and a €17.50 daily maximum, and added 18 invented sessions; the panel's
  "Alles wissen" removed real history and the demo then re-seeded (E012 T12-01..04, F002).
- With accounts enabled, those invented sessions are uploaded to the signed-in account on the next start-up pull
  (simulated backend, E009 S9, F002).
- The app's service worker answers navigations to `/demo/` with the app's page; on a device with the app installed
  the first visit to `/demo/` is blank until reloaded (E012 T12-05, T12-05r).
- The README says the root app "is never the one carrying invented data"; because storage is shared this is not
  true for a device that also opens `/demo/` (F023).
- Prototype wording remains in the production UI: "Tarieven indicatief · demo", "Tarief indicatief · demo" and a
  sample payment card (E018, T07-25, F006, F001).

## 7. Coverage and unknowns

| Domain | Verified | Partial | Blocked |
| --- | --- | --- | --- |
| D01 Product and user journeys | 7 | 2 | 1 |
| D02 Architecture and maintainability | 4 | 1 | 0 |
| D03 Parking and money correctness | 14 | 1 | 0 |
| D04 Zones and external data | 5 | 3 | 1 |
| D05 Persistence and synchronization | 6 | 1 | 1 |
| D06 Authentication and authorization | 2 | 2 | 2 |
| D07 Supabase and database | 5 | 1 | 2 |
| D08 Application security | 5 | 2 | 0 |
| D09 Privacy and retention | 5 | 2 | 0 |
| D10 UX and accessibility | 6 | 2 | 1 |
| D11 PWA and offline behavior | 6 | 0 | 1 |
| D12 Native and device behavior | 3 | 0 | 3 |
| D13 Performance and scalability | 3 | 2 | 1 |
| D14 Testing and engineering quality | 5 | 1 | 0 |
| D15 Delivery operations and commercial readiness | 4 | 2 | 1 |
| D16 Demo, developer and presentation tooling (edition-2 extension) | 8 | 0 | 0 |
| **Total** | **88** | **22** | **14** |

Remaining gaps (none closed without evidence):

| Gap | Checks | Gates affected | Missing access/tool | Safe verification steps | Owner action |
| --- | --- | --- | --- | --- | --- |
| Live Supabase isolation, auth, reset, deletion, sync | D05-C08, D06-C02, D06-C03, D07-C03, D07-C04, D07-C07, D09-C05, D15-C04 | Account, native, paid | Disposable Supabase project + 2 synthetic users (A03) | Apply schema to a throwaway project; run F004 and F002 (S9) acceptance live; cross-user reads/writes; reset; deletion counts | Provide project via secure channel; never production |
| Whether the live site has accounts on, and what `/demo/` serves | U4, D16-C03, D16-C05 | All | Repository variables / live site (A07) | Owner checks Actions variables and opens `/demo/` on a clean browser | Owner check |
| Native device behaviour | D12-C02..C04 | Native, paid | Toolchain/devices (A04) | F012 acceptance on one device per platform | Provide devices |
| Safari/Firefox | D11-C05 | Public and later | Browsers | Rerun journeys on WebKit/Firefox | Provide browsers/devices |
| Screen reader | D10-C04 | Public and later | VoiceOver/TalkBack (A09) | Manual script in F013 acceptance | Arrange manual test |
| Provider terms and RDW coverage | D04-C04, D04-C07, D15-C06 | Public (confirmation), paid | Terms/contracts (A05) | Record terms, keys, limits per provider | Confirm or contract |
| Deployed headers and performance | D08-C06, D13-C06 | Public and later | Authorisation (A07) | Read-only header fetch; perf.cjs against deployed URL | Authorise scoped check |

## 8. Rejected and unverified hypotheses

Register: `reports/REJECTED-AND-UNVERIFIED.csv`.

| ID | Hypothesis | Outcome |
| --- | --- | --- |
| R1 | HTML injection via RDW zone names in popups | Rejected: popups still built with textContent (ParkingZones.jsx) |
| R2 | Cross-user access via missing RLS | Not found in repository schema; live unverified (A03) |
| R3 | Guest/previous-account data merged into a new account | Rejected: S6/S7 pass |
| R4 | Zone-file load failure shown as free | Rejected: T07-09 passes (applies to load failure only; missing coverage → F005) |
| R5 | Mis-billing at minute/midnight/year/DST boundaries in Amsterdam time | Rejected: TZ category 17/17 in Amsterdam |
| R6 | Developer panel or demo code present in the production app | Rejected: 0 demo markers in the app bundle; T07-24 passes (reachable only via the separately published /demo/, see F002/F006) |
| R7 | Production code can switch drive detection to demo timings | Rejected: OVERRIDES empty in production; only src/demo writes it |
| R8 | Drive detection prompts from GPS wander or walking | Rejected: T13-03/T13-05 pass |
| R9 | Offline relaunch after normal use cannot price | Rejected: T07-14a passes with a controlled clock (an earlier wall-clock-dependent version produced false failures). The first-install case T07-14b fails and is part of F019 |
| R10 | Before-parking cheaper-zone hint shown when parking is free or under a permit | Rejected: Home renders it only for a paid tariff with rate > 0 |
| R11 | CSV formula injection via zone names | Rejected for current data: no zone name starts with = + - @ (E007); plates are validated |
| R12 | Two devices stopping one session create duplicate server rows | Rejected: S8b one row |
| U1 | Password-recovery tokens vs HashRouter | Unverified (A03) |
| U2 | Service-worker update with renamed lazy chunks breaks the receipt | Unverified (E013 covers unchanged chunk names) |
| U3 | Web notifications/geolocation inside a Capacitor WebView | Unverified (A04) |
| U4 | Accounts (Supabase) enabled on the live site | Unverified: decided by repository variables not visible here (A07); determines whether F002's upload path and F004 affect live users |

## 9. Proposed remediation (summary)

`reports/REMEDIATION-BACKLOG.csv` — each acceptance test names the behaviour, fixture/environment, exact
target assertions, controls, regression checks, live/device/manual steps and open decisions. Where a fix is
checked with a suite that still fails for other unresolved findings, a no-new-regression rule applies against
the recorded edition-2 logs: baseline passes must still pass, assertions affected by the change are named,
failures linked to other findings may remain, and the suite keeps its nonzero exit status. All approval status
**pending**; nothing implemented.

| Priority | Theme | Findings |
| --- | --- | --- |
| P0 | Honest payment wording; separate the presentation build from real data; permit fix; safe sync; no 'free' from missing data; remove public developer tooling and 'demo' labels; correct privacy page; tests gate deployment | F001, F002, F003, F004, F005, F006, F015, F017 |
| P1 | Amsterdam time, data validation, personal day maximum decision, no silent loss, native, retention, operations | F007, F008, F009, F011, F012, F016, F018 |
| P2 | Insights, accessibility, export/deletion, loading time and offline price, dependencies, provider terms | F010, F013, F014, F019, F020, F026 |
| P3 | CSP, credential form, documentation, receipt rate line, parsing/rounding/session bound | F021, F022, F023, F024, F025 |

F009 and F025 contain unresolved product decisions; the audit does not choose them. F019's 5-second budget is
an audit proposal, not owner-approved.

## 10. Conditional readiness and release gates

A release type is ready only when every finding marked **B** for it passes its acceptance test and every **R**
item has documented acceptance by the named role. A successful build is not evidence.

| Release type | Readiness today | Blocking findings | Also required | Residual risks needing explicit acceptance |
| --- | --- | --- | --- | --- |
| Informed closed demo | Acceptable only with conditions | none | Written tester briefing that nothing is paid; testers do not open /demo/ in the browser where they use the real app | F001, F002, F003, F005, F007, F008, F009, F010, F011, F015, F016, F017, F019, F020, F022, F023, F024, F025, F026 |
| Public price/timing assistant (no accounts, no payment) | Not ready | F001, F002, F003, F005, F006, F015, F016, F017 | Presentation build removed from the production origin; legal review of privacy notice (F016); provider terms (F026) | F007, F008, F009, F010, F011, F013, F014, F018, F019, F020, F021, F022, F023, F024, F025, F026 |
| Public with accounts and sync | Not ready | F001, F002, F003, F004, F005, F006, F011, F015, F016, F017, F018 | Disposable-Supabase live tests (A03); monitoring and restore test (F018) | F007, F008, F009, F010, F013, F014, F019, F020, F021, F022, F023, F024, F025, F026 |
| App-store apps | Not ready | F001, F002, F003, F004, F005, F006, F011, F012, F015, F016, F017, F018 | Device tests on Android and iOS (A04) | F007, F008, F009, F010, F013, F014, F019, F020, F021, F022, F023, F024, F025, F026 |
| Paid parking service | Not ready | F001, F002, F003, F004, F005, F006, F007, F008, F009, F011, F012, F014, F015, F016, F017, F018, F024, F025, F026 | Licensed payment/registration partner and contract; legal review; all earlier gates; payment-grade rounding and session rules (F025) | F010, F013, F019, F020, F021, F022, F023 |

## 11. Measurements

- Reload to first price hint under CPU 4×, 1.6 Mbps/150 ms, cache disabled, 5 runs each (E016): uncompressed local
  server 22.5–22.8 s (median 22.8 s; zone file 4.06 MB); audit-only gzip server 6.3–7.0 s (median 6.9 s; 0.74 MB).
  Local only; deployed performance unverified (A07). The 5 s budget is proposed, not approved.
- App main JS 819.78 kB (265.58 kB gzip); presentation build main JS 673.40 kB (E004).
- Tariff lookup in Node ≈0.1–0.2 ms per call once data is loaded (single run, E008).

## 12. Decisions needed from partners

1. Price/timing assistant or payment product (F001, paid gate).
2. Whether a public demo is wanted, and where it is hosted (F002, F006).
3. What the app may say where data is missing (F005).
4. Personal daily maximum: warn, stop or cap (F009).
5. Rounding policy and maximum session duration (F025).
6. Location-history retention, with legal advice (F016).
7. Accept or reject each residual risk in §10 for the chosen release type.
8. Provide a disposable Supabase project, test devices and provider terms; confirm whether accounts are on in production (§7).
9. Name an operations owner (F018); approve or replace the proposed load-time budget (F019).

## 13. Artifacts

Phase reports `phases/P00–P06.md`; findings `findings/`; evidence `evidence/` (records, `logs/`, harnesses,
inventory, test-log); `COVERAGE.csv`; `ACCESS.md`; reports `FINDINGS.csv`, `REMEDIATION-BACKLOG.csv`,
`REJECTED-AND-UNVERIFIED.csv`, partner DOCX/PPTX, `previews/`, `VISUAL-QA.md`, `HANDOFF.md`, `MANIFEST.csv`.
Registers are generated by `evidence/harnesses/build_registers_e2.py` from `registers_e2.py` and `coverage_e2.py`.
