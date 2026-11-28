#!/usr/bin/env python3
"""Writes reports/TECHNICAL-REPORT.md (revision CP1) from FINDINGS.csv, COVERAGE.csv and
REMEDIATION-BACKLOG.csv so tables and counts cannot drift. Run from docs/audits/AUD-001."""
import csv, collections
F = list(csv.DictReader(open("reports/FINDINGS.csv"))); COV = list(csv.DictReader(open("COVERAGE.csv")))
BL = {r["finding_id"]: r for r in csv.DictReader(open("reports/REMEDIATION-BACKLOG.csv"))}
REL = ["demo", "public", "account", "native", "paid"]
RN = {"demo": "Informed closed demo (local-only)", "public": "Public local-only price/timing assistant", "account": "Account/sync release", "native": "Native app release", "paid": "Paid parking service"}
sid = lambda f: f["id"].replace("AUD-001-", "")
sev = collections.Counter(f["severity"] for f in F); conf = collections.Counter(f["confidence"] for f in F)
ecl = collections.Counter(f["evidence_class"] for f in F); st = collections.Counter(c["status"] for c in COV)
B = {r: [sid(f) for f in F if f[f"gate_{r}"].startswith("B")] for r in REL}
Rk = {r: [sid(f) for f in F if f[f"gate_{r}"].startswith("R")] for r in REL}
dom = collections.OrderedDict()
for c in COV: dom.setdefault((c["domain_id"], c["domain"]), collections.Counter())[c["status"]] += 1
short = lambda v: "B" if v.startswith("B") else ("R" if v.startswith("R") else "–")
md = []; w = md.append
w(f"""# ParkMatiq — AUD-001 Technical Audit Report (revision CP1)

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

Totals: **{len(F)} findings** — High {sev['High']}, Medium {sev['Medium']}, Low {sev['Low']}, Informational {sev['Informational']};
confidence {conf['confirmed']} confirmed, {conf['probable']} probable, {conf['unverified']} unverified.
Blockers by release type: closed demo {len(B['demo'])}, public local-only {len(B['public'])}, account {len(B['account'])},
native {len(B['native'])}, paid {len(B['paid'])} (§10). Coverage: {len(COV)} checks — {st['verified']} verified, {st['partial']} partial, {st['blocked']} blocked.

## 2. Scope and method

- Scope: the 81 application/config files tracked at the baseline plus the 14 framework files at
  `d271809` (inventory snapshot of 95 rows, `evidence/inventory.csv`; audit outputs are excluded and
  listed in `reports/MANIFEST.csv`). 15 domains expanded to {len(COV)} checks (`COVERAGE.csv`; CP1 split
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
executable {ecl['exec']} · simulated backend {ecl['sim']} · tool/inspection {ecl['tool']} · static only {ecl['static']} · external {ecl['external']}.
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
""")
for f in F:
    w(f"| {sid(f)} | {f['title']} | {f['severity']} | {f['confidence']} | {f['evidence_class']} | " + " | ".join(short(f[f'gate_{r}']) for r in REL) + " |\n")
w("""
B = blocks; R = residual risk requiring explicit acceptance by the named role (see FINDINGS.csv);
– = not applicable. The audit accepts no risk on anyone's behalf.

## 7. Coverage and unknowns

| Domain | Verified | Partial | Blocked |
| --- | --- | --- | --- |
""")
for (d, n), c in dom.items(): w(f"| {d} {n} | {c['verified']} | {c['partial']} | {c['blocked']} |\n")
w(f"| **Total** | **{st['verified']}** | **{st['partial']}** | **{st['blocked']}** |\n")
w("""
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
""")
for p_, th in [("P0", "Honest payment wording, permit fix, safe sync, no 'free' from missing data, tests gate deployment"), ("P1", "Amsterdam time, data validation, personal day maximum decision, no silent loss, native, operations, privacy"), ("P2", "Insights, dependencies, accessibility, export/deletion, loading time, provider terms"), ("P3", "CSP, auth polish, docs, receipt rate line, parsing/rounding/session bound")]:
    w(f"| {p_} | {th} | {', '.join(sid({'id': k}) for k, v in BL.items() if v['priority'] == p_)} |\n")
w("""
F007 and F023 contain unresolved product decisions (personal daily maximum; rounding policy and
session bound) — the audit does not choose them. F019's 5-second budget is an audit proposal, not
owner-approved; measured options are listed before any architectural change.

## 10. Conditional readiness and release gates

A release type is ready only when every finding marked **B** for it passes its acceptance test and
every **R** item has documented acceptance by the named role. A successful build is not evidence.

| Release type | Readiness today | Blocking findings | Also required | Residual risks needing explicit acceptance |
| --- | --- | --- | --- | --- |
""")
extra = {"demo": "Written tester briefing that nothing is paid and verdicts are indicative", "public": "Legal review of privacy notice (F018)", "account": "Disposable-Supabase live tests (A03): F003 acceptance (b), isolation, reset, deletion; monitoring and restore test (F017)", "native": "Device tests on Android and iOS (A04)", "paid": "Licensed payment/registration partner and contract; legal review; all public/account(/native) gates; payment-grade rounding and session rules (F023)"}
for r in REL:
    w(f"| {RN[r]} | {'Acceptable only with conditions' if not B[r] else 'Not ready'} | {', '.join(B[r]) or 'none'} | {extra[r]} | {', '.join(Rk[r]) or '—'} |\n")
w("""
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
""")
open("reports/TECHNICAL-REPORT.md", "w").write("".join(md)); print("ok", len(F), st)
