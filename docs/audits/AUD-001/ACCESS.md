# Access and execution prerequisites

Updated by Claude Code during AUD-001 execution (P00, 2026-11-28 UTC).
Never place credentials here.

The setup-time note (local clone failing with `getaddrinfo() thread failed to start`)
did not recur: in the execution environment `git clone`/`fetch`/`checkout` of the
existing branch succeeded over HTTPS through the environment's proxy.

No backend, production, mobile-device or external-provider access was requested
or used. All executable checks ran locally against the baseline with synthetic data.

| ID | Required access/tool | Current status | Affected checks | Safe alternative / next action |
| --- | --- | --- | --- | --- |
| A01 | Checkout and branch write access | Read **verified**. Push failed with HTTP 403 at P00–P05 (Claude GitHub App lacked write access); **resolved at P06**: push of `8ffc8a9` succeeded and `git ls-remote` matched | GitHub persistence of audit commits | — |
| A02 | Local runtime/package install/test/browser tools | **Available**: Node v22.23.5 (CI uses Node 24 — not available here), npm 10.9.9, Playwright 1.63.0 + Chromium; `npm ci` exit 0 | Build and executable checks | Node 24 build parity remains unverified (D14-C05) |
| A03 | Disposable Supabase project and synthetic accounts | **Not supplied** | D06/D07 live RLS, auth flows, recovery redirect, deletion cascade, deployed schema drift | Static schema review + fake-client sync harness; live checks marked blocked |
| A04 | Android/iOS toolchain and test devices | **Not supplied** (no Android SDK, no Xcode/macOS) | D12 native build, permissions, background, notifications | Static config/dependency review; browser-only results explicitly bounded |
| A05 | External provider test access and contracts | **Not supplied** | RDW freshness, CARTO/Nominatim/OCM terms and quotas, payment provider | Repository seams + public documentation where cited; contracts are owner decisions |
| A06 | DOCX/PPTX authoring and render tools | **Available**: python-docx 1.2.0, python-pptx 1.0.2, LibreOffice 24.2.7.2 (headless), pdftoppm 24.02 | Partner deliverables and visual QA | — |
| A07 | Deployed site (GitHub Pages) headers and runtime config | **Not in scope** (not authorised; would touch a live target) | D08 headers/CSP as deployed, D15 deployed config values | Inspect build output only; owner to verify deployed headers |

## Blocker detail

| Blocker | Check IDs | Needed capability | Sanitized error | Requested owner action | Workaround | Residual uncertainty | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A03 | D05-C08, D06-C02..C06, D07-C03..C08 | Disposable Supabase project with the repo schema applied, two synthetic users | n/a (not supplied) | Provide a throwaway project URL/anon key via a secure channel, or run the listed acceptance tests | Static review; fake client harness (E011) | Deployed RLS/grants/function may differ from `supabase/schema.sql` | open |
| A04 | D12-C01..C07 | Android SDK + device/emulator; macOS + Xcode + iPhone | n/a | Run native acceptance tests in REMEDIATION-BACKLOG | Static review (E018) | Whether web APIs work inside the Capacitor WebView | open |
| A05 | D04-C06..C08, D15-C07 | Provider terms/contracts, live feeds | n/a | Confirm licences and quotas with CARTO, OSMF/Nominatim, Open Charge Map, RDW; choose payment provider | Public documentation review only | Commercial-use permission and quota limits | open |
| A01 | Persistence | Push of local audit commits | `remote: Claude doesn't have GitHub access to jurgen-th/ParkMatiq for your organization` → HTTP 403 | Install/authorise Claude GitHub App for the repo, then push branch | Local commits; final bundle/patch path in HANDOFF.md | Resolved at P06 (remote ref verified) | closed |
| A07 | D08-C06, D15-C03 | Read-only HTTP header check of deployed site | n/a | Owner confirms header policy of the live site | `dist/` inspection (E016) | Deployed header set | open |

## CP1 update — 2026-11-28 (UTC)

| ID | Status after CP1 | Checks / gates affected | Safe verification steps once available | Owner action | Independent work that proceeded |
| --- | --- | --- | --- | --- | --- |
| A01 | Push working (verified with `git ls-remote` after each CP1 push) | — | — | — | — |
| A02 | Unchanged: Node 22 (CI uses 24); Chromium only | D14-C03, D11-C05 | Rerun build and harnesses on Node 24; WebKit/Firefox | Provide runners or confirm Node 24 CI result | All harnesses rerun on Node 22/Chromium |
| A03 | Open | D05-C08, D06-C02/C03, D07-C03/C04/C07, D09-C05, D15-C04, D03-C15 (live part); account/native/paid gates | Throwaway project + repo schema; 2 synthetic users; F003 acceptance (b); cross-user reads/writes with each token; reset via test inbox; delete then row counts | Supply project via secure channel; never production | Fake-backend semantics documented; client-logic tests exit-coded |
| A04 | Open | D12-C02..C04; native gate | Build both platforms; F010 acceptance on one device each | Provide toolchain/devices | Browser geolocation-denial test (T07-18) |
| A05 | Open | D04-C04, D04-C07, D15-C06; public (owner confirmation) and paid gates | Record terms, keys, limits, attribution per provider; RDW coverage statement | Confirm terms/contracts | — |
| A07 | Open | D08-C06, D13-C06; public and later | Read-only header fetch; perf.cjs against deployed URL | Authorise a scoped read-only check | Local CSP check; repeated local performance runs (E028) |
| A08 (new) | Not available: Microsoft Word/PowerPoint | Partner-file appearance | Open both files in Microsoft Office and compare with previews | Owner opens files | LibreOffice rendering + structural reparse (E031) |
| A09 (new) | Not available: screen reader | D10-C04 | Manual VoiceOver/TalkBack script in F013 acceptance | Arrange manual test | Automated axe, keyboard, reflow checks |
