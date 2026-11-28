# Correction pass CP1 overlay on registers_data.py (original audit source kept unchanged as history).
# build_registers.py applies: new evidence, finding corrections, structured acceptance tests,
# release-gate matrix, evidence class, new finding F023, reconciled coverage.
H = "docs/audits/AUD-001/evidence/harnesses"; REG = f"node --import ./{H}/register.mjs"; LG = "evidence/logs/cp1"
E2E = f"{H}/e2e.cjs (local preview of baseline build, Chromium 158, Playwright 1.63.0, all non-local hosts NOTFOUND)"

EVIDENCE_CP1 = [
 dict(id="E023", title="CP1 tariff engine assertions per device time zone (categorised, exit-coded)", method="executable test", env="Node v22.23.5; TZ=Europe/Amsterdam, UTC, America/New_York",
      target="src/utils/tariff.js (unmodified)", fixture="synthetic weekly windows; real schedule s536 (Oss)", steps=f"TZ=<tz> {REG} {H}/tariff_cases.mjs",
      expected="24 assertions (categories TZ 17, INVALID 2, OVERLAP 1, PARSE 3, LONG 1) + 3 policy observations",
      actual="Exit 1 in all three TZs (application assertion failures only, 0 harness errors). Europe/Amsterdam: 20/24 pass, all 17 TZ-category pass; fails T03-12 (OVERLAP, €12 vs €6), T03-18/T03-26 (PARSE, '1.000,50'→1, '1.000'→1), T03-20 (LONG, €1,566 vs €10,827). UTC: 11/24, TZ fails T03-02,03,06,14,15,21,23,24,25. America/New_York: 8/24, TZ fails T03-01,02,03,04,06,14,15,21,22,23,24,25",
      artifact=f"{LG}/E023-tariff-Europe-Amsterdam.jsonl, E023-tariff-UTC.jsonl, E023-tariff-America-New_York.jsonl", source="src/utils/tariff.js:163-233,374-377", conclusion="observed fact",
      limits="Autumn repeated hour (02:00–03:00 occurring twice) not tested; expected values are audit-defined per-minute rules, not municipal invoices"),
 dict(id="E024", title="CP1 real-data checks: exhaustive permit pairs, overlap sample, verdicts, savings", method="executable test", env="Node v22.23.5, TZ=Europe/Amsterdam",
      target="tariff.js, zones.js, insights.js with bundled snapshot", fixture="bundled data; synthetic points; synthetic 14 h session", steps=f"TZ=Europe/Amsterdam {REG} {H}/zone_cases.mjs",
      expected="0 cross-municipality permit cases; savings ≥ 0", actual="Exit 1. Positive control pass. Permit: 465 ordered (permit zone → priced zone) cases = 465 distinct (permit municipality, parked municipality, area id) triples across 147 distinct unordered municipality pairs (1,955 permit options × 1,541 priced zones). Savings −€40,80. Overlap SAMPLE: 103 of 2,008 sampled points covered by priced zones with different max rates (original run reported 3 because the loop stopped after 3 examples). North Sea point → 'free'; RDW test zone 'Parkmeren' → 'paid'",
      artifact=f"{LG}/E024-zone-cases.jsonl", source="src/utils/tariff.js:245-251; src/utils/insights.js:77-108", conclusion="observed fact", limits="Overlap figure is a sample, not exhaustive"),
 dict(id="E025", title="CP1 sync scenarios with the in-memory backend (exit-coded)", method="executable test (simulated backend)", env="Node v22.23.5; fake-supabase.mjs (see FAKE-SUPABASE-SEMANTICS.md)",
      target="services/storage, services/backend/sync.js, startSession.js, stopSession.js (unmodified)", fixture="synthetic users 00000000-…0001/0002, plate XX999X", steps=f"AUDIT_FAKE_SUPABASE=1 TZ=Europe/Amsterdam {REG} {H}/sync_cases.mjs",
      expected="offline changes survive next pull; logout keeps or warns about unsynced data", actual="Exit 1; 6/11 pass. Fail S1 (resurrected), S2 (deleted), S3 (reverted), S5 (stale active) → F003; S4 (lost at logout) → F009. Pass S6, S7, S8, S8b. Earlier 'RLS violation' console lines (harness race) eliminated",
      artifact=f"{LG}/E025-sync-cases.jsonl", source="src/services/backend/sync.js:102-143", conclusion="observed fact for client logic under modelled semantics; real service unverified", limits="See FAKE-SUPABASE-SEMANTICS.md"),
 dict(id="E026", title="CP1 browser checks of the local build (exit-coded, stable IDs)", method="executable test", env="Chromium 158, Playwright 1.63.0, 390×844 (320×640 for reflow), nl-NL, Europe/Amsterdam unless stated",
      target="dist/ (baseline build, no VITE_*) via vite preview 127.0.0.1:4173", fixture="synthetic guest 'Test Bestuurder', plate ZZ-999-Z, synthetic point 51.92277,4.49407 (Zone 10); context-wide controlled clock Mon 30 Nov 2026", steps=E2E,
      expected="per assertion in log", actual="Exit 1; 38 assertions, 24 pass, 14 fail (all application behaviour), 0 harness errors. Pass: T07-01..04, 09, 10@Amsterdam, 11c control, 12, 14a, 14b, 16a–d (reload recovery), 17a–d + 17p (snapshot immutability + positive control), 18 (geolocation denied → unknown), 19 (offline relaunch keeps session), 20 (keyboard start/stop), 21 (320 px reflow), axe on active-session. Fail: T07-05 (no 'not paid' statement), 06 (export lacks prompt log), 07 (pw_prompts left), 08 (local 'login' accepts any password), 10@UTC (says paid at 23:15), 11 (tab B replaced tab A's session), 13 (session lost when storage full), axe on 7 screens",
      artifact=f"{LG}/E026-e2e.jsonl, E026-receipt-synthetic.txt", source="see per-assertion IDs", conclusion="observed fact", limits="Chromium only; local-only build; controlled clock"),
 dict(id="E027", title="Service-worker version transition during an active session (local)", method="executable test", env="Chromium 158; audit-only static server 127.0.0.1:4174 switching from dist/ (A) to a temp copy whose sw.js has one appended comment (B)",
      target="baseline build", fixture="synthetic guest session", steps=f"node {H}/sw_update.cjs {LG}", expected="new SW takes control; session, screen and receipt survive; reload works",
      actual="Exit 0; 4/4 pass (controllerchange observed; same active session and route; receipt downloads; reload served by B)", artifact=f"{LG}/E027-sw-update.jsonl", source="vite.config.js (registerType autoUpdate; skipWaiting/clientsClaim in dist/sw.js)", conclusion="observed fact",
      limits="Asset names identical in A and B: an update that renames lazily loaded chunks (U2) is NOT tested"),
 dict(id="E028", title="Repeated local load measurements, uncompressed vs gzip", method="executable measurement", env="Chromium 158; CPU 4×, 1.6 Mbps down/0.75 Mbps up, 150 ms latency, cache disabled; 5 runs each",
      target="(U) vite preview :4173 no compression; (G) audit-only gzip server :4176", fixture="seeded synthetic profile", steps=f"node {H}/perf.cjs {LG} 5",
      expected="observation (proposed budget 5 s, not owner-approved)", actual="U: 22,225 / 22,255 / 22,212 / 22,782 / 22,290 ms (median 22,255); GeoJSON transfer 4,058,980 B. G: 6,865 / 6,863 / 6,869 / 6,865 / 6,831 ms (median 6,865); GeoJSON transfer 738,230 B",
      artifact=f"{LG}/E028-perf.jsonl", source="src/utils/zones.js:12-22", conclusion="observed fact (local)", limits="Not production: deployed host compression/CDN/HTTP version not observed (A07); one machine; emulated network"),
 dict(id="E029", title="CP1 accessibility follow-up (contrast, focus, motion, zoom meta)", method="executable test", env="axe-core 4.10.3 in Chromium 158; light and dark schemes",
      target="login, home, history, settings, privacy", fixture="seeded synthetic storage", steps=f"node {H}/a11y.cjs {LG}", expected="0 contrast failures; focus indicators; no motion under reduce; zoom not blocked",
      actual="Exit 1; 13 assertions, 4 pass (dark history, dark privacy, keyboard focus on first 12 Settings stops, zoom meta), 9 fail (contrast 8 screen/scheme combinations, min ratio 1.81 dark login; 5 animated elements under reduced motion)",
      artifact=f"{LG}/E029-a11y.jsonl", source="src/styles/index.css", conclusion="observed fact (automated)", limits="Keyboard probe limited to Settings; zoom is a static meta check; no screen reader"),
 dict(id="E030", title="Receipt tariff line for an evening-start session (F021)", method="executable test", env="Chromium 158; pdftotext 24.02", target="built app",
      fixture="seeded synthetic profile; start Mon 23:15, stop Tue 09:45", steps=f"node {H}/e2e_receipt_evening.cjs {LG}", expected="tariff line shows €6,42/uur",
      actual="Exit 1; amount €4,82 (correct), tariff line '€0,00/uur, deels buiten betaalde uren'", artifact=f"{LG}/E030-receipt-evening.txt", source="src/utils/pdf.js:7-17", conclusion="observed fact", limits="—"),
 dict(id="E031", title="CP1 partner DOCX/PPTX reparse, render and cross-check", method="executable test", env="python-docx 1.2.0, python-pptx 1.0.2, LibreOffice 24.2.7.2, pdftoppm 24.02, pptx skill validate.py",
      target="reports/ParkMatiq-AUD-001-Partner-Report.docx, reports/ParkMatiq-AUD-001-Partner-Briefing.pptx", fixture="regenerated files", steps="see reports/VISUAL-QA.md (CP1 section)",
      expected="valid editable files; IDs/counts equal registers", actual="see evidence/logs/cp1/E031-office-structure.txt", artifact=f"{LG}/E031-office-structure.txt; reports/previews/", source="reports/source/*", conclusion="observed fact",
      limits="Rendered with LibreOffice; Microsoft Office appearance not observed"),
]

REL = ["demo", "public", "account", "native", "paid"]
REL_NAMES = {"demo": "Informed closed demo (local-only)", "public": "Public local-only price/timing assistant", "account": "Account/sync release", "native": "Native app release", "paid": "Paid parking service"}
# B = blocks this release type; R:<role> = not a blocker, residual risk needs explicit acceptance by <role>
# (never accepted by the audit); - = not applicable to this release type.
def g(demo, public, account, native, paid): return dict(demo=demo, public=public, account=account, native=native, paid=paid)
PO = "R:product owner"

ECLASS = {  # strongest evidence that demonstrates the finding's behaviour (counting rule in TECHNICAL-REPORT §6)
 "F001": "exec", "F002": "exec", "F003": "sim", "F004": "exec", "F005": "exec", "F006": "exec", "F007": "exec", "F008": "exec", "F009": "exec",
 "F010": "tool", "F011": "tool", "F012": "tool", "F013": "exec", "F014": "exec", "F015": "exec", "F016": "static", "F017": "static", "F018": "static",
 "F019": "exec", "F020": "static", "F021": "exec", "F022": "external", "F023": "exec"}
ECLASS_NAMES = {"exec": "Executable test against the baseline (local build or unmodified modules)", "sim": "Executable test with a simulated backend", "tool": "Tool/scanner output or build-output inspection (no behavioural reproduction)", "static": "Static code/configuration review only", "external": "External source only"}

def A(behavior, fixture, assertions, controls, regression, live, decisions):
    return dict(behavior=behavior, fixture=fixture, assertions=assertions, controls=controls, regression=regression, live=live, decisions=decisions)

CP1 = {
 "F001": dict(ev_add="E026", gates=g("R:product owner (only with written tester briefing that nothing is paid)", "B", "B", "B", "B"),
   cp1="Acceptance tightened; evidence rerun (E026 T07-05 now an assertion that fails). No change to severity.",
   accept=A("Every driver-facing surface makes clear that ParkMatiq does not pay or register parking (until a licensed provider is integrated).",
     "Local build, synthetic guest, Chromium; scripted journey onboarding → start → stop → summary → PDF.",
     "(1) Onboarding contains no payment-method row or card number; (2) summary screen and PDF contain the approved non-payment sentence (e.g. 'Niet betaald — dit is geen parkeerrecht'); (3) PDF contains neither 'Parkeerbewijs' nor 'afgerekend'; (4) Home start sheet shows the same notice before 'Start parkeren'.",
     "Negative control: the unchanged baseline fails assertions 1–3 (E026 T07-05). Positive control: amount and times on the PDF are unchanged.",
     "T07-03/T07-04 cost checks still pass.", "Copy review by owner and legal adviser (manual sign-off).", "Product scope: price assistant vs payment product (decision #1); exact Dutch wording.")),
 "F002": dict(ev_add="E024", summary_count=True, gates=g(PO, "B", "B", "B", "B"),
   observed="`zoneHasPermit` returns true when `p.areaid === zone.areaid`, ignoring municipality. Exhaustive check (E024): 465 ordered permit-zone → priced-zone cases, i.e. 465 distinct (permit municipality, parked municipality, area id) triples across 147 distinct municipality pairs (example: permit Leeuwarden/'C' → parked Delft/'Straatparkeren Gebied C' → 'permit'). The original report's '48' was one sampled comparison per reused id.",
   cp1="Count corrected from a sample (48) to an exhaustive, defined count (465 cases / 147 municipality pairs).",
   accept=A("A permit is honoured only for zones of the municipality (and zone) it was chosen for.",
     "zone_cases.mjs T05 on the bundled snapshot; unit test with synthetic zones {Leeuwarden,'C'}, {Delft,'C'}.",
     "T05-01 reports 0 ordered cross-municipality cases; unit test: permit {Leeuwarden,C} → 'permit' in Leeuwarden C and 'paid' in Delft C during paid hours.",
     "Positive control T05-00 (own zone still 'permit') passes; negative control: baseline reports 465.",
     "Stored permits created before the fix are migrated or re-confirmed; tariff_cases.mjs unchanged results.", "None.", "Whether name-only matches across RDW area splits (same desc, same municipality) remain allowed.")),
 "F003": dict(ev_add="E025", gates=g("-", "-", "B", "B (if accounts enabled)", "B"),
   observed="Under the in-memory fake (E025; semantics in evidence/harnesses/FAKE-SUPABASE-SEMANTICS.md): stop while offline → after restart the stopped session is active again (S1); start while offline → running session deleted on restart (S2); permit added offline → reverted (S3); slow 'set active' completing after fast 'clear active' → stale active session kept (S5). Confirmed as client logic; behaviour against a real Supabase project is unverified (A03).",
   cp1="Confidence wording split: client-logic failures confirmed under the documented fake; real-service behaviour unverified; disposable-Supabase test kept as a release condition.",
   accept=A("Offline-made changes to the active session and settings survive reconnection; out-of-order writes cannot resurrect a stopped session.",
     "(a) sync_cases.mjs with fake backend; (b) disposable Supabase project with repository schema, two synthetic users, two browser contexts as two devices.",
     "(a) S1 active=null and one history row; S2 running session present; S3 permit kept; S5 server active_session null. (b) Same four scenarios on the real project with network toggled via browser offline mode: no resurrected or deleted session, settings kept, second device converges after pull.",
     "Positive controls S6, S7, S8 still pass; negative control: baseline fails S1–S3, S5.", "Account switch isolation (S6/S7), one server row per session (S8b), E026 journeys.",
     "Live disposable-Supabase run is mandatory for the account release (A03).", "Conflict policy (last-writer-wins by timestamp vs per-field merge) needs a product/tech decision.")),
 "F004": dict(ev_add="E024", gates=g(PO, "B", "B", "B", "B"),
   cp1="Strength wording elsewhere corrected: 'unknown' is shown when the zone file fails to load (E026 T07-09), not when geographic coverage is missing.",
   accept=A("The app never asserts free parking from an absence of data.",
     "Local build; synthetic points with no zone data (e.g. 52.6, 3.9) and points 80–300 m from a paid zone; fixture zone with KOOPZONDAG rows.",
     "(1) For no-data points the hint contains no 'Gratis' and states data is missing; (2) a point inside a zone whose special-day rows apply on the test date shows paid/unknown, not free; (3) a positive control point with an explicit free-parking source (if introduced) may show free.",
     "Negative control: baseline North-Sea point returns 'free' (E024 T04-03).", "T07-09 (load failure) and T07-02 (paid zone) still pass.",
     "Data-owner confirmation of RDW coverage (A05).", "Wording for 'no data' (decision #2); whether to model special days.")),
 "F005": dict(ev_add="E023;E026", gates=g(PO, "R:product owner (residual: drivers whose device time zone is not Europe/Amsterdam get shifted paid windows)", "R:product owner (same residual)", "R:product owner (same residual)", "B"),
   observed="Same instant Mon 23:15 Amsterdam: Amsterdam device shows 'Gratis nu', UTC device shows '€6,42/uur · Zone 10' (E026 T07-10). Tariff harness TZ category (17 assertions): Amsterdam 17/17, UTC 8/17 (fails T03-02, 03, 06, 14, 15, 21, 23, 24, 25), America/New_York 5/17 (fails T03-01, 02, 03, 04, 06, 14, 15, 21, 22, 23, 24, 25).",
   cp1="Acceptance rewritten as an explicit case list; no longer coupled to overlap (F006), parsing/rounding/long-session (F023) or receipt presentation (F021).",
   accept=A("Paid windows are evaluated in Europe/Amsterdam regardless of the device time zone.",
     "tariff_cases.mjs under TZ=UTC and TZ=America/New_York (and Europe/Amsterdam as control); e2e T07-10 with a UTC browser context.",
     "All 17 TZ-category assertions pass in each TZ: T03-01 €1.50, T03-02 €1.50, T03-03 €0.05, T03-04 €10, T03-05 €27, T03-06 €2.00, T03-07 €2, T03-08 €23, T03-09 €25, T03-13 0, T03-14 €3, T03-15 €1.50, T03-21 Tue 01:00 CET, T03-22 €2, T03-23 €4, T03-24 04:00 CEST, T03-25 01:00 CET; T07-10@UTC hint contains 'Gratis'.",
     "Control: TZ=Europe/Amsterdam stays 17/17. Unrelated categories (OVERLAP, PARSE, LONG) are excluded from this criterion.", "Displayed times (formatWhen) show Dutch time in a UTC context; E026 journeys pass.",
     "Spot check on one physical phone set to a foreign time zone (manual).", "Whether displayed times should say 'NL-tijd' when the device is elsewhere.")),
 "F006": dict(ev_add="E023;E024", gates=g(PO, "R:product owner + data owner (residual: Oss zones show double cost, test zones searchable, prices may be stale since 2026-08-02)", "R:product owner + data owner (same)", "R:product owner + data owner (same)", "B"),
   observed="Schedules s536/s537 (Oss) contain both 09:00–20:00 and 09:00–22:00 windows each weekday → a 2-hour stay costs €12 instead of €6 (E023 T03-12). 'Parkmeren' test zones at lon ≈2.8 are priced €3/h (E024). Sample of 2,008 points: 103 covered by priced zones with different max rates (E024; first-in-file wins). metadata.generated = 20260802; no in-app staleness indicator; refresh is manual.",
   cp1="Overlap figure corrected (sample 103/2,008, previously truncated to 3). Release-gate impact stated per release type.",
   accept=A("Shipped tariff data is validated and its age is visible.",
     "zone_data_check.py and zone_cases.mjs on the regenerated snapshot; tariff_cases.mjs T03-12; UI check of the data date.",
     "(1) 0 overlapping windows per schedule; (2) 0 coordinates outside the agreed NL bounding polygon and no 'Parkmeren' features; (3) overlap scan reports 0 conflicting priced zones or a documented tie-break rule; (4) T03-12 = €6; (5) Home or Settings shows 'tarieven van <date>' and a warning beyond the agreed age.",
     "Negative control: baseline data fails 1, 2, 4. Positive control: unaffected Rotterdam Zone 10 still €6.42/h.", "T05 permit checks and E026 journeys.",
     "Data owner signs the refresh log.", "Maximum acceptable data age; tie-break rule for overlapping zones.")),
 "F007": dict(ev_add="E023", gates=g(PO, "R:product owner (residual: recorded cost and receipt below the municipal tariff when a personal maximum is set)", "R:product owner (same)", "R:product owner (same)", "B"),
   fix="Open product decision: keep, change to a warning, stop the session, or keep as a cap but label it. The audit does not choose. Whatever is chosen, the recorded tariff cost should stay distinguishable from any personal limit.",
   cp1="Observed behaviour retained as fact; the replacement behaviour is now an unresolved product decision, not a recommended fix.",
   accept=A("Behaviour matches the approved product decision for the personal daily maximum.",
     "tariff_cases.mjs observation T03-16; browser journey with maximum €5 and a session reaching €12 at €6.42/h.",
     "Depends on the decision: (warning) summary/PDF show €12.84-equivalent tariff cost and a reminder fired at €5; (stop) session ends at the €5 point with a clear message; (cap) UI and PDF label the amount as 'begrensd door uw eigen maximum' next to the tariff cost.",
     "Control: without a personal maximum the cost equals the tariff cost.", "T03-04 zone day cap still €10.", "None.", "Decision #3 (warning / stop / cap).")),
 "F008": dict(ev_add="E024", gates=g(PO, PO, PO, PO, PO),
   accept=A("The savings card never shows a negative or overstated saving.",
     "zone_cases.mjs T10-ins and a synthetic history with partly free sessions.",
     "T10-ins: no card or value ≥ 0; for a synthetic 2 h paid session in a €6.42 zone with a €3.20 neighbour, the card shows the windowed difference (2 × 3.22 = €6.44) ± €0.01.",
     "Negative control: baseline shows −€40,80.", "Spend totals and period comparisons (periods tests) unchanged.", "None.", "Whether to show estimates at all.")),
 "F009": dict(ev_add="E025;E026", gates=g(PO, "R:product owner (residual: rare local loss — storage full, two tabs)", "B", "B", "B"),
   observed="Logout clears local data even when sessions never reached the server (E025 S4 'lost'). Full storage: the active session is removed before the completed one is saved; QuotaExceededError is uncaught and history is empty (E026 T07-13). Two tabs: tab A's running session (captured id/start time) was replaced when tab B, still showing 'Start parkeren', started a session (E026 T07-11); control T07-11c shows clock advance alone does not change the session.",
   cp1="Two-tab evidence corrected: the test now captures tab A's actual session and includes a clock-only control.",
   accept=A("No completed or running session is lost without the driver being told.",
     "sync_cases.mjs S4; e2e.cjs T07-11/T07-11c and T07-13.",
     "S4: unsynced session kept after offline logout or logout blocked with a warning; T07-11: tab A's session id/start time unchanged after tab B's click and tab B shows the running session; T07-13: after stop with full storage either the completed session is saved or the active one remains, and a visible error is shown.",
     "Control T07-11c passes; positive control: normal stop saves exactly one history row.", "E026 journeys; T07-12 corrupted storage still tolerated.", "None.", "Acceptable behaviour when storage is genuinely full.")),
 "F010": dict(ev_add="E012", gates=g("-", "-", "-", "B", "B (if native)"),
   accept=A("Native builds use maintained native plugins for location and notifications on a non-vulnerable Capacitor version.",
     "Android and iOS builds from the repository; one physical device per platform; synthetic profile.",
     "(1) npm audit shows no advisory for @capacitor/*; (2) location fix obtained via @capacitor/geolocation with OS permission prompt text reviewed; (3) a reminder notification appears with the app in foreground and, if background support is claimed, with the app backgrounded; (4) permission denial leads to tariff 'unknown' (as T07-18 in browser).",
     "Negative control: baseline npm audit lists GHSA-rvm3-566m-v7fv range.", "Web build journeys (E026) unchanged.", "Device testing mandatory (A04).", "Whether background start/stop is in scope.")),
 "F011": dict(ev_add="E005", gates=g("R:tech lead", "R:tech lead", "R:tech lead", "R:tech lead", "R:tech lead"),
   accept=A("Runtime dependencies carry no known high/critical advisories and new ones are caught.",
     "CI job on a branch; npm audit --omit=dev; app journeys.",
     "(1) npm audit --omit=dev reports 0 high/critical; (2) CI fails on a deliberately pinned vulnerable test branch; (3) after upgrades E026 journeys and tariff/zone harness results are unchanged (same pass/fail set).",
     "Negative control: baseline audit output E005.", "All audit harnesses.", "None.", "Update cadence and who triages advisories.")),
 "F012": dict(ev_add="E016", gates=g("-", "R:tech lead", "R:tech lead", "R:tech lead", "R:tech lead"),
   accept=A("A restrictive CSP is delivered and does not break the app.",
     "Built dist/ served locally; and the deployed host (owner-run check, A07).",
     "(1) index.html (or response header) contains the agreed policy; (2) a test page injecting an inline script and a non-allowed origin is blocked (CSP violation event recorded); (3) E026 journeys pass with 0 CSP violations.",
     "Negative control: baseline has no policy (E016).", "E026, E027.", "Owner verifies deployed headers (A07).", "Allowed provider origins.")),
 "F013": dict(ev_add="E029;E026", gates=g("-", "R:product owner (legal applicability of WCAG not assessed)", "R:product owner (same)", "R:product owner (same)", "R:product owner (same)"),
   accept=A("Screens meet WCAG 2.2 AA automated rules, honour reduced motion and work with a screen reader.",
     "a11y.cjs and e2e.cjs axe checks (light and dark); manual VoiceOver (iOS) and TalkBack (Android) script.",
     "(1) 0 axe violations on the 8 screens in both schemes; (2) minimum text contrast ≥ 4.5:1; (3) 0 animated elements under prefers-reduced-motion; (4) manual script: start, stop and read price with a screen reader, all steps announced.",
     "Negative control: baseline fails (E029). Positive control: T08-kbd-02, T07-20 and T07-21 still pass.", "E026 journeys.", "Manual screen-reader session (A-gap D10-C04).", "Minimum font size policy.")),
 "F014": dict(ev_add="E026;E018", gates=g("-", "R:privacy lead (legal review of access/erasure scope required)", "R:privacy lead (same)", "R:privacy lead (same)", "B")),
 "F015": dict(ev_add="E026", gates=g(PO, PO, "R:product owner + backend owner", "R:product owner + backend owner", "R:product owner + backend owner")),
 "F016": dict(ev_add="E014", gates=g("R:tech lead", "B", "B", "B", "B"),
   accept=A("Deployment is gated by automated tests covering money, permit, sync and storage logic.",
     "CI on a test branch with the ported audit cases.",
     "(1) CI runs `npm test` before the deploy job and the deploy job depends on it; (2) a deliberately failing tariff assertion blocks deployment; (3) the suite includes the tariff TZ cases, T05 permit checks, sync S1–S8 and storage-loss cases.",
     "Positive control: green suite deploys to a staging target.", "periods tests.", "None.", "Branch protection/review policy for main.")),
 "F017": dict(ev_add="E014;E010", gates=g("-", "R:tech lead", "B", "B", "B")),
 "F018": dict(ev_add="E018", gates=g(PO, "B", "B", "B", "B")),
 "F019": dict(ev_add="E028", gates=g(PO, "R:product owner (residual: slow first price on weak networks; budget not approved)", "R:product owner (same)", "R:product owner (same)", "R:product owner (same)"),
   title="First price is slow on a throttled connection (measured locally)",
   summary="The whole zone file must download before the first price appears. Measured locally under identical throttling (CPU 4×, 1.6 Mbps, 150 ms, cache disabled), 5 runs each: median 22.3 s without compression and 6.9 s with gzip compression. Production behaviour was not observed.",
   observed="E028: uncompressed (vite preview) 22,212–22,782 ms, median 22,255 ms, GeoJSON 4.06 MB transferred; gzip (audit server) 6,831–6,869 ms, median 6,865 ms, GeoJSON 0.74 MB. Original single run (E017) 22.3 s. A 5 s budget is an audit proposal, not owner-approved.",
   impact="Drivers on weak connections opening the app for the first time or after a cache clear; deployed performance unverified (A07).",
   fix="Options to compare before choosing (proposal only): (1) confirm/enable compression on the host (measured: ~22 s → ~7 s locally); (2) show 'tarief wordt geladen' and disable a priceless start; (3) precache the zone file in the service worker; (4) slimmer data encoding (fewer coordinates/decimals); (5) regional splitting. Measure each against the agreed budget.",
   cp1="Single measurement replaced by repeated local measurements with and without compression; budget marked as proposed; regional delivery no longer prescribed.",
   accept=A("First price appears within the owner-approved budget on the agreed reference connection.",
     "perf.cjs, ≥5 runs, same throttling, against a local server with the production compression setting; plus an owner-authorised measurement of the deployed site.",
     "Median reload-to-price ≤ approved budget (proposed 5 s) and no run above budget + 20 %; while loading, Start is disabled or labelled 'tarief wordt geladen'.",
     "Control: baseline medians 22.3 s (U) and 6.9 s (G).", "E026 T07-02 price correctness.", "Deployed measurement requires authorisation (A07).", "Approve the budget and reference connection.")),
 "F020": dict(ev_add="E021", gates=g("R:tech lead", "R:tech lead", "R:tech lead", "R:tech lead", "R:tech lead")),
 "F021": dict(ev_add="E030", gates=g(PO, PO, PO, PO, "B"),
   accept=A("Receipt tariff line states the rate(s) actually charged.",
     "e2e_receipt_evening.cjs (start Mon 23:15, stop Tue 09:45, Zone 10); a multi-rate synthetic schedule session.",
     "T07-15 tariff line contains '€6,42/uur'; multi-rate session lists each charged rate; amount unchanged (€4,82).",
     "Negative control: baseline shows '€0,00/uur'.", "T07-04 summary amount.", "None.", "Receipt layout for multi-rate sessions.")),
 "F022": dict(ev_add="E019", gates=g(PO, "R:product owner (terms must be confirmed before public launch)", "R:product owner (same)", "R:product owner (same)", "B")),
}

F023 = dict(id="F023", title="Amount parsing, display rounding and session-length bounds are undefined", domains="D03", checks="D03-C11", sev="Low", conf="confirmed", blocker="no",
   why="Low impact today, but a payment service needs defined parsing, rounding and duration rules.",
   files="src/utils/tariff.js:215-233,369-377", ev="E023;E006",
   summary="Three edge behaviours previously dismissed as minor, each with its own disposition: (a) typing '1.000' or '1.000,50' in a Settings amount field is read as 1 — a defect; (b) half-cent display rounding depends on binary floats ('€1,00' for 1.005) and stored costs are unrounded — policy undefined; (c) a session longer than 400 days is billed only for its first 400 days — bound undefined.",
   expected="Dutch-formatted amounts parse as intended; a written rounding policy; sessions either billed fully or bounded explicitly.",
   observed="E023: T03-18 '1.000,50'→1, T03-26 '1.000'→1 (assertions fail); T03-19/T03-27 observations (policy undefined); T03-20 401-week session €1,566 instead of €10,827 (assertion fails).",
   repro=f"TZ=Europe/Amsterdam {REG} {H}/tariff_cases.mjs → categories PARSE, ROUNDING (observe), LONG.",
   impact="(a) Reachable: 'Maandbudget' and 'Maximum per dag' inputs accept free text; a driver typing '1.000' gets a €1 budget or a €1 personal day maximum, which then caps recorded costs at €1 per day (via F007). Likelihood low. (b) Display differs by at most €0.01; matters only once money is charged. (c) Not realistically reachable (hourly reminders; >400-day session).",
   counter="Checked inputs: amounts are only typed in Settings/Onboarding fields; tariffs come from data, not user input.",
   fix="(a) Parse Dutch number formats or reject ambiguous input with a message (proposal). (b) Product/finance decision on rounding (per session, half-up to cents, stored vs displayed). (c) Owner decides whether to bound session length; until then record as accepted limitation pending owner acceptance.",
   accept="see structured acceptance", owner="Front-end developer + product owner", effort="S", prio="P3")
CP1["F023"] = dict(gates=g(PO, PO, PO, PO, "B"),
   cp1="New in CP1 (dispositions for parsing, rounding and long-session results that the original audit dismissed as negligible).",
   accept=A("(a) Amount inputs parse Dutch formats or reject them visibly; (b) costs follow the approved rounding policy; (c) long sessions follow the approved bound.",
     "tariff_cases.mjs PARSE, ROUNDING, LONG; Settings input test with '1.000', '1.000,50', '12,50', '12.50'.",
     "(a) T03-17 12.5, T03-18 1000.5, T03-26 1000 (or a visible validation error, as decided); (b) rounding observations replaced by assertions matching the written policy; (c) T03-20 equals €10,827 or the app ends/flags the session at the approved bound.",
     "Control: '12,50' still 12.5.", "T03-04 day cap; budget display on History.", "None.", "Rounding policy; maximum session duration; accepted number formats."))

# ── Coverage reconciliation ────────────────────────────────────────────────
# Each entry overrides (status, method, evidence, findings, limitations, next) of an existing row
# and/or adds a CP1 note; NEW rows add stable IDs. No original row is deleted.
COV_UPDATE = {
 "D01-C01": dict(ev="E013;E026", note="CP1: rerun E026"),
 "D01-C03": dict(ev="E013;E026", note="CP1: cost assertion now derived from stored start time (no wall-clock dependence)"),
 "D01-C05": dict(desc="History list and insights screens", ev="E013;E026;E024", note="CP1: narrowed; budget display split to D01-C08"),
 "D01-C07": dict(desc="Settings: vehicles, permit picker and caps UI", status="partial", method="static review", ev="E001", lim="UI flows for vehicles/permits/caps not executed in the browser", nxt="Script these UI flows", note="CP1: narrowed and downgraded (only export/deletion were executed; see D01-C09)"),
 "D02-C04": dict(ev="E001;E026", note="CP1: two-tab evidence corrected"),
 "D03-C01": dict(desc="Per-minute billing inside paid windows; minute boundaries (Amsterdam device TZ)", ev="E006;E023", note="CP1: scoped to Amsterdam device TZ; other TZs under D03-C05"),
 "D03-C02": dict(desc="Cross-midnight, multi-day, week and year boundaries (Amsterdam device TZ)", ev="E006;E023", note="CP1: scoped"),
 "D03-C03": dict(desc="Europe/Amsterdam DST spring/autumn, incl. paid windows spanning the switch (Amsterdam device TZ)", ev="E006;E023", lim="Autumn repeated hour (02:00–03:00 twice) not tested", note="CP1: T03-22..25 added"),
 "D03-C05": dict(ev="E006;E023;E026"),
 "D03-C06": dict(ev="E006;E023;E026"),
 "D03-C08": dict(desc="Snapshot immutability: active and completed sessions keep their recorded tariff basis after tariff data changes", method="browser E2E with modified zone data + positive control", ev="E026", findings="", lim="—", note="CP1: runtime test added (T07-17a–d, 17p); receipt basis split to D03-C13"),
 "D03-C10": dict(status="partial", method="static review of build script", lim="Special-day rows are skipped at build time (code fact); runtime behaviour with special-day data not executed", nxt="Fixture test after remediation", note="CP1: downgraded verified→partial (no execution)"),
 "D03-C11": dict(ev="E006;E023", findings="F023", lim="Dispositions in F023 (parsing defect; rounding and session bound need product decisions)", note="CP1: minor results given dispositions"),
 "D03-C12": dict(desc="Active-session recovery after reload (start time, stored tariff basis, elapsed time, cost)", method="browser E2E (T07-16a–d)", ev="E026", findings="", lim="Chromium only", note="CP1: narrowed to reload recovery; duplicate start/stop split to D03-C14/C15"),
 "D04-C03": dict(ev="E009;E013;E024;E026", note="CP1: incl. geolocation denial (T07-18)"),
 "D04-C05": dict(ev="E009;E024", lim="Sample: 103 of 2,008 sampled points conflict (bbox-centre sample, not exhaustive)", note="CP1: count corrected"),
 "D04-C06": dict(desc="Map tile provider unavailable", method="browser E2E with all external hosts unresolvable", ev="E026;E027", lim="Live provider behaviour not exercised", note="CP1: narrowed; geocoding/EV split to D04-C09"),
 "D05-C02": dict(desc="Offline writes and retries (client logic, simulated backend)", ev="E011;E025"),
 "D05-C03": dict(desc="Conflict resolution / ordering (client logic, simulated backend)", ev="E011;E025"),
 "D05-C04": dict(desc="Multi-device concurrency (client logic, simulated backend)", ev="E011;E025"),
 "D05-C05": dict(desc="Account switching, logout, guest migration (client logic, simulated backend)", ev="E011;E025"),
 "D05-C06": dict(ev="E013;E026", note="CP1: test now compares tab A's captured session; control T07-11c"),
 "D05-C01": dict(ev="E013;E026"),
 "D06-C01": dict(ev="E013;E026"),
 "D09-C04": dict(ev="E013;E026"), "D09-C05": dict(ev="E013;E026;E010"),
 "D10-C01": dict(ev="E015;E026;E029"), "D10-C02": dict(ev="E015;E029"),
 "D10-C03": dict(desc="Keyboard focus indicators", status="partial", method="Playwright keyboard probe (first 12 Tab stops of Settings)", ev="E015;E029", findings="", lim="Only Settings probed; other screens not", nxt="Probe all screens", note="CP1: narrowed and downgraded; journey and reflow/zoom split to D10-C07/C08/C09"),
 "D10-C05": dict(ev="E015;E029"),
 "D11-C02": dict(desc="Service-worker caching and update configuration (static)", method="dist inspection", ev="E016", note="CP1: narrowed to configuration; executed transition is D11-C06"),
 "D11-C03": dict(ev="E013;E026", lim="Chromium only; immediately-after-install case priced via browser HTTP cache (T07-14b)", note="CP1: T07-14a/b separate IDs"),
 "D11-C04": dict(desc="Reconnect behaviour of synced data (client logic, simulated backend)", ev="E011;E025"),
 "D13-C02": dict(desc="Zone loading under throttling (local, uncompressed vs gzip, 5 runs each)", ev="E017;E028", lim="Local servers only; deployed host not measured (A07)", note="CP1: repeated measurements"),
 "D13-C04": dict(lim="Chromium; single sample"),
 "D14-C05": dict(ev="E006;E011;E023;E025;E026"),
}
COV_NEW = [
 ("D01", "C08", "Monthly budget display and over-budget warning", "partial", "static review", "E001", "", "Not executed in browser", "Script budget scenario", "CP1: split from D01-C05"),
 ("D01", "C09", "Data export and deletion from Settings (UI)", "verified", "browser E2E", "E026", "F014", "—", "—", "CP1: split from D01-C07"),
 ("D03", "C13", "Receipt tariff basis line", "verified", "PDF generation + pdftotext", "E007;E030", "F021", "—", "—", "CP1: split from D03-C08"),
 ("D03", "C14", "Duplicate start across two tabs of one browser", "verified", "browser E2E with captured session + clock control", "E026", "F009", "Chromium only", "—", "CP1: split from D03-C12"),
 ("D03", "C15", "Duplicate stop on two devices (client logic, simulated backend)", "verified", "sync harness S8/S8b", "E025", "", "Real service unverified (A03)", "Live test", "CP1: split from D03-C12"),
 ("D04", "C09", "Address search and EV charge-point layer failure handling", "partial", "static review", "E001", "", "Search failure and EV layer (needs key) not executed", "Execute with mocked provider responses", "CP1: split from D04-C06"),
 ("D10", "C07", "Keyboard-only start and stop of a session", "verified", "browser E2E (T07-20)", "E026", "", "Chromium only", "—", "CP1: new"),
 ("D10", "C08", "Reflow at 320 CSS px on main screens (WCAG 1.4.10)", "verified", "browser E2E (T07-21)", "E026", "", "Five screens; Chromium", "—", "CP1: new"),
 ("D10", "C09", "Pinch-zoom not blocked by the viewport meta", "verified", "static check (T08-zoom)", "E015;E029", "", "200 % text-resize not tested", "Manual resize test", "CP1: split from D10-C03"),
 ("D11", "C06", "Service-worker version transition during an active session", "verified", "local switchable server (T11-01a–d)", "E027", "", "Renamed lazy chunks (U2) not tested", "Test with renamed chunks", "CP1: new (was implied by D11-C02)"),
 ("D11", "C07", "Interrupted session: app reopened offline while a session runs", "verified", "browser E2E with SW (T07-19)", "E026", "", "Chromium only", "—", "CP1: new"),
 ("D12", "C06", "Geolocation permission denied (browser)", "verified", "browser E2E (T07-18)", "E026", "", "Native permission flows unverified (A04)", "Device test", "CP1: new"),
 ("D13", "C06", "Deployed-site load performance", "blocked", "—", "", "F019", "Deployed target not authorised (A07)", "Owner-authorised measurement", "CP1: new"),
 ("D14", "C06", "Audit harness reliability: exit codes, assertions vs observations, stable IDs", "verified", "rerun of all harnesses", "E023;E024;E025;E026;E027;E029;E030", "", "—", "—", "CP1: new"),
]

# Structured acceptance for the remaining findings
CP1["F014"]["accept"] = A("Export contains every category of personal data the app stores (device and server), and deletion removes all of it.",
  "Local build (T07-06/T07-07) and a disposable Supabase project with a synthetic account holding >500 sessions and a prompt log.",
  "(1) Export JSON contains profile, settings, all sessions (count equals server row count, e.g. 520) and the prompt log; (2) after 'Verwijder alle data' localStorage has no pw_* keys; (3) after account deletion the server has 0 profile/session rows for the user id.",
  "Negative control: baseline fails 1 and 2 (E026). Positive control: export of a 1-session guest still valid JSON.", "Logout clears the same keys (F009 checks).",
  "Server-side checks need the disposable project (A03); legal review of scope.", "Whether the prompt log is personal data to export (privacy lead).")
CP1["F014"]["cp1"] = "Acceptance tightened (device and server scope, counts)."
CP1["F015"]["accept"] = A("No credential form accepts unchecked credentials; one password policy; neutral sign-up responses.",
  "Local-only build (T07-08); disposable Supabase project with auth settings exported.",
  "(1) Local-only build shows no e-mail/password login or rejects it with an explanation; (2) Supabase min password length = client rule (≥8 as decided) for sign-up, reset and change; (3) sign-up with an existing synthetic e-mail returns the same message as a new one.",
  "Negative control: baseline T07-08 fails. Positive control: guest mode still reachable.", "E026 login routing T07-01.", "Supabase settings check (A03).", "Password policy and enumeration stance.")
CP1["F015"]["cp1"] = "Acceptance tightened."
CP1["F017"]["accept"] = A("Operations can detect failures and restore data within agreed targets.",
  "Staging Supabase project; runbook in repository; synthetic data set.",
  "(1) Schema applied from versioned migrations in CI to staging; (2) a backup is restored into a disposable project and row counts/checksums match the source; (3) an injected client sync error appears in the chosen monitoring tool within the agreed time; (4) rollback procedure executed once on staging.",
  "Negative control: none of these exist in the repository today (E014).", "E026 journeys on staging.", "Requires Supabase/project access (A03, A07).", "Recovery-time/point objectives; monitoring tool with privacy review.")
CP1["F017"]["cp1"] = "Acceptance tightened; release-gate impact stated per release type."
CP1["F018"]["accept"] = A("Location data is retained only as long as the approved policy allows and the privacy notice is legally reviewed.",
  "Synthetic account with sessions back-dated beyond the retention period (disposable Supabase) and on-device storage.",
  "(1) Sessions older than the approved period are deleted or their coordinates coarsened locally and on the server (row inspection); (2) privacy notice text matches the data inventory (P01 §3) item by item; (3) hosting region and processor agreement documented.",
  "Negative control: baseline keeps full-precision coordinates indefinitely (E018). Positive control: a new session keeps coordinates until expiry.", "Export/deletion (F014).", "Legal review sign-off; region check in provider console.", "Retention period; whether coordinates are stored server-side.")
CP1["F018"]["cp1"] = "Acceptance tightened."
CP1["F020"]["accept"] = A("Architecture and product documentation describe actual behaviour.",
  "docs/architecture/README.md, docs/product/README.md, src/.",
  "Every rule/claim listed in E021 either links to implementing code verified by grep (e.g. no navigator.geolocation in src/features after a service refactor) or is removed; meterCost/savingsVsMeter are used or deleted.",
  "Control: claims that already hold (single money module) remain.", "Build passes.", "None.", "Whether to keep the service-layer rule.")
CP1["F020"]["cp1"] = "Acceptance tightened."
CP1["F022"]["accept"] = A("Provider use complies with each provider's current terms at the expected volume.",
  "Written terms/contracts for CARTO, OSMF Nominatim (or alternative), Open Charge Map; app configuration.",
  "(1) For each provider: plan/terms, key requirement, attribution and rate limits recorded with date; (2) app configuration matches (keys where required, attribution visible on the map, search rate-limited or provider replaced).",
  "Negative control: baseline calls CARTO tiles without a key (map.js:3).", "Map renders with attribution in E026 screenshots.", "Owner/provider confirmation (A05).", "Provider choice and budget.")
CP1["F022"]["cp1"] = "Gate impact stated per release type."
for k in ("F004", "F010", "F011", "F012", "F013", "F016", "F021", "F008"):
    CP1[k].setdefault("cp1", "Acceptance tightened; release-gate impact stated per release type.")

# Wording: make repository-only scope explicit for statically answered checks
for k, desc in {"D07-C01": "Schema, constraints and indexes (repository schema.sql)", "D07-C06": "Grants for anon/authenticated (repository schema.sql)",
                "D15-C01": "CI/CD and deployment gating (repository workflow)", "D15-C02": "Environments and config management (repository)",
                "D15-C05": "Rollback process (as documented in repository)", "D09-C01": "Inventory of personal data and purposes (code trace)",
                "D09-C03": "Retention and minimisation (code and schema)"}.items():
    COV_UPDATE.setdefault(k, {})["desc"] = desc
    COV_UPDATE[k].setdefault("note", "CP1: scope wording made explicit (static/repository)")

# ════════════════════════════════════════════════════════════════════════════
# Final cleanup FC (2026-11-28, after independent review of 681a3d8)
# 1. Acceptance criteria: target assertions vs no-new-regression controls.
# 2. Reproduction exit codes: historical (original run) vs CP1 (recorded).
# 3. F017/F018 confidence wording.
# ════════════════════════════════════════════════════════════════════════════
BASELINE_LOGS = "evidence/logs/cp1/ at commit 681a3d8 (E023–E030)"
def NNR(suites, affected, others):
    """No-new-regression rule against the recorded CP1 baseline (does not suppress failures)."""
    return (f"No new failures relative to the recorded baseline ({BASELINE_LOGS}) in {suites}: every assertion that passed in the baseline must still pass; "
            f"assertions affected by this change ({affected}) must match their new expected values; assertions already failing in the baseline because of other "
            f"unresolved findings ({others}) may still fail and do not block acceptance of this isolated fix, but must not change in an unexplained way. "
            "The suites keep their nonzero exit status while those other findings remain open; known failures are not suppressed or weakened.")

E026_OTHERS = "T07-05 F001, T07-06/T07-07 F014, T07-08 F015, T07-11/T07-13 F009, T08-axe:* F013"
E023_OTHERS = "T03-12 F006, T03-18/T03-26/T03-20 F023"

CP1["F005"]["accept"] = A(
  "Paid windows are evaluated in Europe/Amsterdam regardless of the device time zone, and times shown to the driver are Dutch times.",
  "tariff_cases.mjs under TZ=UTC, TZ=America/New_York and TZ=Europe/Amsterdam (control); e2e.cjs with a UTC browser context (T07-10@UTC); a Dutch-displayed-time check to be added to e2e.cjs (not part of the audit's executed tests).",
  "Target assertions (must pass after remediation): (A) in each of UTC, America/New_York and Europe/Amsterdam all 17 TZ-category assertions — T03-01 €1.50, T03-02 €1.50, T03-03 €0.05, T03-04 €10, T03-05 €27, T03-06 €2.00, T03-07 €2, T03-08 €23, T03-09 €25, T03-13 0, T03-14 €3, T03-15 €1.50, T03-21 Tue 01:00 CET, T03-22 €2, T03-23 €4, T03-24 04:00 CEST, T03-25 01:00 CET; "
  "(B) e2e T07-10@UTC: at Mon 23:15 Amsterdam the Zone 10 hint contains 'Gratis'. Separate acceptance check (C) Dutch displayed time: in the UTC browser context at Mon 23:15 Amsterdam the hint reads '… tarief vanaf di 09:00' and an active session started at 10:00 Amsterdam shows 'Gestart om 10:00' (Dutch time, not device time).",
  "Negative control: recorded baseline E023 — UTC 8/17 and America/New_York 5/17 TZ-category assertions, T07-10@UTC fails (E026). Positive control: Europe/Amsterdam stays 17/17 and T07-10@Europe/Amsterdam passes.",
  NNR("tariff_cases.mjs (all three TZ runs) and e2e.cjs", "T03-01…T03-25 TZ category in UTC/New_York and T07-10@UTC, expected to change from fail to pass", E023_OTHERS + "; " + E026_OTHERS)
  + " OVERLAP, PARSE, LONG, ROUNDING, accessibility, sync and receipt defects are not part of this fix's pass criteria.",
  "Spot check on one physical phone set to a foreign time zone (manual).",
  "Whether displayed times should be labelled 'NL-tijd' when the device is elsewhere.")

CP1["F012"]["accept"] = A(
  "A restrictive Content-Security-Policy is delivered, blocks disallowed content, and causes no violations during legitimate use.",
  "Built dist/ served locally; e2e.cjs instrumented to record `securitypolicyviolation` events per page; a separate negative-control test page; an owner-run read-only check of the deployed host (A07); a backend-enabled build against a disposable Supabase project and a keyed OCM build (A03, A05) for integrations E026 does not exercise.",
  "Target assertions: (1) policy check — index.html meta or response header equals the agreed policy text; (2) negative controls — an injected inline script does not execute and a fetch to a non-allowed origin is refused, each producing a `securitypolicyviolation` event recorded on the negative-control page only; "
  "(3) legitimate use — zero unexpected violations across the e2e.cjs journeys T07-01…T07-04 (incl. receipt PDF download), T07-09, T07-14a/b and T07-19 (service worker, offline), T07-16, T07-17, T07-20, and sw_update.cjs T11-01; (4) integrations not exercised by E026 — Supabase auth/sync, Nominatim address search, Open Charge Map layer and live CARTO tiles each used once with zero violations (separate verification; not yet performed).",
  "Intentional violations from the negative controls are counted separately and are excluded from (3); any violation during (3) or (4) fails. Negative control: recorded baseline has no policy (E016).",
  NNR("e2e.cjs and sw_update.cjs", "none expected; CSP must not change functional results", E026_OTHERS),
  "Owner verifies deployed headers (A07); integrations in (4) need A03/A05 access.",
  "Allowed provider origins.")

# Narrow corrections of other regression clauses that referenced a known-failing suite unqualified
CP1["F003"]["accept"]["regression"] = "Positive controls S6/S7/S8/S8b. " + NNR("sync_cases.mjs and e2e.cjs", "S1, S2, S3, S5 expected to change from fail to pass", "S4 F009; " + E026_OTHERS)
CP1["F006"]["accept"]["regression"] = NNR("zone_cases.mjs, tariff_cases.mjs and e2e.cjs", "T03-12 (to pass) and the overlap/test-zone observations", "T05-01 F002, T10-ins F008, T03-18/T03-26/T03-20 F023; " + E026_OTHERS)
CP1["F009"]["accept"]["regression"] = "T07-12 corrupted storage still tolerated. " + NNR("e2e.cjs and sync_cases.mjs", "T07-11, T07-13, S4 expected to change from fail to pass", "S1/S2/S3/S5 F003; T07-05 F001, T07-06/T07-07 F014, T07-08 F015, T08-axe:* F013")
CP1["F010"]["accept"]["regression"] = NNR("e2e.cjs (web build)", "none expected", E026_OTHERS)
CP1["F013"]["accept"]["regression"] = NNR("e2e.cjs and a11y.cjs", "T08-axe:*, T08-contrast:*, T08-motion expected to change from fail to pass", "T07-05 F001, T07-06/T07-07 F014, T07-08 F015, T07-10@UTC F005, T07-11/T07-13 F009")
CP1["F017"]["accept"]["regression"] = NNR("e2e.cjs run against staging", "none expected", E026_OTHERS + ", T07-10@UTC F005")
CP1["F018"]["accept"]["regression"] = "Export/deletion checks T07-06 and T07-07 (F014): " + NNR("e2e.cjs", "T07-06/T07-07 only if F014 is fixed in the same change", "T07-05 F001, T07-08 F015, T07-10@UTC F005, T07-11/T07-13 F009, T08-axe:* F013")
CP1["F011"]["accept"]["assertions"] = CP1["F011"]["accept"]["assertions"].replace("(3) after upgrades E026 journeys and tariff/zone harness results are unchanged (same pass/fail set)", "(3) after upgrades, tariff, zone, sync and e2e harness per-assertion results equal the recorded baseline (same pass/fail set; no new failures, known failures linked to other findings may remain)")

# ── Reproduction sections: historical (original run) vs CP1 (recorded) ──────
HIST = "Historical (original run, before CP1): the original harness had no non-zero exit path for assertion failures"
REPRO = {
 "F001": ("Original run (E013/E007): built and previewed locally; e2e.cjs journey guest → onboarding → start → stop → Download bewijs; receipt text in E007-receipt-synthetic.txt. Exit status not recorded in the original log; the original e2e.cjs exited non-zero only on a fatal exception.",
          f"CP1 (E026): node {H}/e2e.cjs … → T07-05 fails (statement absent); recorded run exit 1 (application assertion failures; 0 harness errors)."),
 "F002": (f"{HIST}; E009 recorded municipalityPairsWrong=48 from one sampled comparison per reused area id (count superseded by E024). Exit status not recorded in the E009 log.",
          f"CP1 (E024): TZ=Europe/Amsterdam {REG} {H}/zone_cases.mjs → T05-01 expected 0, actual 465 (147 municipality pairs); recorded exit 1."),
 "F003": (f"{HIST}; E011 recorded S1 'resurrected', S2 'deleted', S3 0, S5 'stale session'. Exit status not recorded in the E011 log.",
          f"CP1 (E025): AUDIT_FAKE_SUPABASE=1 TZ=Europe/Amsterdam {REG} {H}/sync_cases.mjs → S1, S2, S3, S5 fail (S4 → F009); recorded exit 1."),
 "F005": (f"{HIST}; E006 log records exit 0 for each of the three TZ runs while reporting 4/10/12 failed cases; e2e.cjs T07-10 in E013 (exit not recorded).",
          f"CP1 (E023, E026): for tz in Europe/Amsterdam UTC America/New_York: TZ=$tz {REG} {H}/tariff_cases.mjs → recorded exit 1 in each TZ (TZ category 17/17, 8/17, 5/17; other categories fail for F006/F023); e2e.cjs T07-10@UTC fails, run exit 1."),
 "F006": ("Original run (E006, E008): zone_data_check.py reported overlapping windows; tariff T03-12 €12 vs €6 (E006 log records exit 0 — pre-CP1 harness).",
          f"CP1 (E023, E024): tariff_cases.mjs T03-12 fails in every TZ run (recorded exit 1); zone_cases.mjs overlap sample 103/2,008 (observation)."),
 "F008": (f"{HIST}; E009 recorded T10-ins total −40.8 (exit not recorded).", f"CP1 (E024): zone_cases.mjs T10-ins fails (−€40,80); recorded exit 1."),
 "F009": (f"{HIST}; E011 S4 'lost'; E013 T07-11 (compared against the clock-install time — superseded) and T07-13. Exit status not recorded in those logs.",
          f"CP1 (E025, E026): sync_cases.mjs S4 fails (recorded exit 1); e2e.cjs T07-11 (tab A's captured session replaced; control T07-11c passes) and T07-13 fail (recorded exit 1)."),
 "F013": ("Original run (E013, E015): axe and a11y observations; exit status not recorded.", f"CP1 (E026, E029): e2e.cjs T08-axe:* and a11y.cjs T08-contrast:*/T08-motion fail; recorded exit 1 for both."),
 "F014": ("Original run (E013): T07-06, T07-07 observations; exit status not recorded.", "CP1 (E026): e2e.cjs T07-06 and T07-07 fail; recorded exit 1."),
 "F015": ("Original run (E013): T07-08 observation; exit status not recorded.", "CP1 (E026): e2e.cjs T07-08 fails; recorded exit 1."),
 "F019": ("Original run (E017): single measurement 22.3 s in e2e.cjs T09-02 (observation).", f"CP1 (E028): node {H}/perf.cjs <logdir> 5 → observation only, recorded exit 0 (no assertions)."),
 "F021": ("Original run (E013 T07-15, E007): tariff line '€0,00/uur'; exit status not recorded.", f"CP1 (E030): node {H}/e2e_receipt_evening.cjs → T07-15 fails; recorded exit 1."),
}
for k, (hist, cp1) in REPRO.items():
    CP1[k]["repro_fc"] = f"{hist} {cp1} Exit-code convention (CP1): 0 = all assertions pass, 1 = application assertion failure, 2 = harness error."

# ── F017 / F018 confidence wording ────────────────────────────────────────────
CP1["F017"]["confidence_note"] = ("Confidence 'probable' (unchanged). Established by repository inspection: no monitoring/error-reporting SDK, no migration tooling (schema pasted manually), "
  "no staging configuration, no backup or restore documentation, deploy on every push to main (E014). Unverified, outside the repository: Supabase dashboard backups and point-in-time "
  "recovery, monitoring configured in hosted services, GitHub environment protections and any team runbooks (A03, A07). Missing repository documentation does not prove these do not exist. "
  "Evidence class 'static' describes the method, not the certainty of every part of the finding.")
CP1["F018"]["confidence_note"] = ("Confidence 'probable' (unchanged). Established by repository inspection: every session stores full-precision coordinates, plate and times locally and in "
  "`sessions.data`; no retention or deletion-by-age logic exists in the client code or schema; e-mail is duplicated in `profiles`; the in-app privacy text is self-described as not legally "
  "reviewed (E018, E010). Unverified, outside the repository: any server-side retention job or policy in the hosted project, the actual hosting region and processor agreement (A03, A05). "
  "Unresolved: legal assessment of retention, notice and legal basis. 'Kept indefinitely' in the title refers to the absence of retention logic in the repository, not to observed server behaviour. "
  "Evidence class 'static' describes the method, not the certainty of every part of the finding.")
CP1["F017"]["cp1"] = CP1["F017"].get("cp1", "") + " FC: confidence note separates repository facts from unverified outside arrangements."
CP1["F018"]["cp1"] = CP1["F018"].get("cp1", "") + " FC: confidence note separates repository facts, unverified hosting/retention arrangements and unresolved legal questions."
for k in ("F005", "F012"): CP1[k]["cp1"] = CP1[k].get("cp1", "") + " FC: acceptance split into target assertions and no-new-regression controls against the recorded baseline."
for k in ("F003", "F006", "F009", "F010", "F011", "F013"): CP1[k]["cp1"] = CP1[k].get("cp1", "") + " FC: regression clause qualified (no new failures vs recorded baseline)."
for k in REPRO: CP1[k]["cp1"] = CP1[k].get("cp1", "") + " FC: reproduction separates historical (original) and CP1 exit status."

# ── Evidence summaries: historical exit-status notes (logs unchanged) ─────────
EVIDENCE_EXIT_NOTES = {
 "E006": "FC note: this original harness had no non-zero exit path for assertion failures; the log records exit 0 for each TZ run despite failed cases. Superseded for exit status by E023 (exit 1 in each TZ).",
 "E009": "FC note: original harness without failure exit path; exit status not recorded in the log. Superseded by E024 (exit 1).",
 "E011": "FC note: original harness without failure exit path; exit status not recorded in the log. Superseded by E025 (exit 1).",
 "E013": "FC note: original e2e.cjs exited non-zero only on a fatal exception; exit status not recorded in the log. Superseded by E026 (exit 1; 0 harness errors).",
}
