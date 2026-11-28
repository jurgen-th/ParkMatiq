# AUD-001 — Handoff for independent quality review (ChatGPT)

Status: **Claude Code audit complete with limitations. Independent quality review: pending.
Remediation and merge: not requested / awaiting owner approval.** Nothing in the application
was changed, fixed, deployed or merged.

## 1. Identity

| Item | Value |
| --- | --- |
| Repository | https://github.com/jurgen-th/ParkMatiq |
| Branch | `audit/AUD-001-framework` |
| Application baseline | `c49bdea6589d56bb5939662ae4930303526c5da9` |
| Framework HEAD at start | `d271809370873fade477edc4c30290f2f114da11` |
| Audit commits (local) | `0e944e7` P00 · `6bd1e01` interim · `a826f6a` interim · `96d9630` P01–P03 · `7b44a6b` P04 · `5822df0` P05 · final P06 commit (see CHECKPOINTS.md / `git log`) |
| GitHub persistence | **Verified.** Pushes failed with HTTP 403 during P00–P05; at P06 the push succeeded and `git ls-remote origin audit/AUD-001-framework` returned the local HEAD. The final commit hash is recorded in CHECKPOINTS.md. See ACCESS.md A01. |

## 2. Where to look

| What | Path |
| --- | --- |
| Technical report | `reports/TECHNICAL-REPORT.md` |
| Finding register | `reports/FINDINGS.csv`, `findings/AUD-001-F001.md … F022.md` |
| Remediation backlog (proposals, approval pending) | `reports/REMEDIATION-BACKLOG.csv` |
| Evidence records | `evidence/AUD-001-E001.md … E022.md`; raw logs `evidence/logs/` |
| Test log | `evidence/test-log.csv` (130 rows) |
| Coverage | `COVERAGE.csv` (100 checks) |
| Inventory | `evidence/inventory.csv` (95 tracked files at start: 81 app + 14 framework) |
| Harnesses (audit-only) | `evidence/harnesses/` |
| Partner Word report | `reports/ParkMatiq-AUD-001-Partner-Report.docx` |
| Partner PowerPoint | `reports/ParkMatiq-AUD-001-Partner-Briefing.pptx` |
| Editable sources | `reports/source/` |
| Previews | `reports/previews/docx/`, `reports/previews/pptx/` |
| Visual QA | `reports/VISUAL-QA.md` |
| Manifest (SHA-256) | `reports/MANIFEST.csv` |
| Phase reports | `phases/P00.md … P06.md` |
| State / checkpoints | `STATE.json`, `CHECKPOINTS.md` |
| Self-check | `REVIEW-CHECKLIST.md` (Claude self-check section) |

## 3. Results in brief

- Findings: **22** — High 4 (F001–F004), Medium 12, Low 5, Informational 1.
  Confidence: 17 confirmed, 4 probable (F004, F010, F017, F018), 1 unverified (F022).
  Release blockers: **8** (F001, F002, F003, F004, F010, F016, F017, F018).
- Coverage: 100 checks — 70 verified, 17 partial, 13 blocked.
- Readiness: closed informed demo acceptable with F001 wording; public web, account,
  app-store and paid releases **not ready** (gates G1–G10, TECHNICAL-REPORT §10).
- Rejected hypotheses R1–R9, unverified U1–U3 (TECHNICAL-REPORT §8).

## 4. Exact commands run (all local; repository root unless stated)

```text
git clone https://github.com/jurgen-th/ParkMatiq ; git checkout audit/AUD-001-framework
git diff --name-only c49bdea HEAD
npm ci --no-audit --no-fund
node --test src/utils/periods.test.mjs            (TZ=UTC and TZ=Europe/Amsterdam)
npm run build
npm audit --json ; npm outdated
python3 -I docs/audits/AUD-001/evidence/harnesses/make_inventory.py
TZ={Europe/Amsterdam,UTC,America/New_York} node --import ./docs/audits/AUD-001/evidence/harnesses/register.mjs docs/audits/AUD-001/evidence/harnesses/tariff_cases.mjs
python3 -I docs/audits/AUD-001/evidence/harnesses/zone_data_check.py src/data/nl-parking-zones.geojson
TZ=Europe/Amsterdam node --import ./docs/audits/AUD-001/evidence/harnesses/register.mjs docs/audits/AUD-001/evidence/harnesses/zone_cases.mjs
TZ=Europe/Amsterdam node --import ./docs/audits/AUD-001/evidence/harnesses/register.mjs docs/audits/AUD-001/evidence/harnesses/pick_points.mjs
AUDIT_FAKE_SUPABASE=1 TZ=Europe/Amsterdam node --import ./docs/audits/AUD-001/evidence/harnesses/register.mjs docs/audits/AUD-001/evidence/harnesses/sync_cases.mjs
npx vite preview --host 127.0.0.1 --port 4173 --strictPort
NODE_PATH=<global> AXE=<axe-core 4.10.3> node docs/audits/AUD-001/evidence/harnesses/e2e.cjs docs/audits/AUD-001/evidence/logs docs/audits/AUD-001/reports/source/screens
NODE_PATH=<global> node docs/audits/AUD-001/evidence/harnesses/e2e_receipt_evening.cjs docs/audits/AUD-001/evidence/logs
NODE_PATH=<global> AXE=<axe-core> node docs/audits/AUD-001/evidence/harnesses/a11y.cjs docs/audits/AUD-001/evidence/logs
python3 docs/audits/AUD-001/evidence/harnesses/build_registers.py
python3 docs/audits/AUD-001/evidence/harnesses/build_testlog.py
(from docs/audits/AUD-001) python3 reports/source/diagrams.py ; node reports/source/render_diagrams.cjs ; python3 reports/source/build_report.py ; node reports/source/build_deck.cjs
validate.py (pptx skill) ; soffice --headless --convert-to pdf ; pdftoppm
```

Tool dependencies installed **outside the repository** (scratch space): axe-core 4.10.3,
pptxgenjs 3.12.0, react-icons 5.4.0, react/react-dom 18.3.1, sharp 0.33.5. The repository's
package.json and lockfile were not changed.

## 5. Access gaps (ACCESS.md)

A01 push 403 during P00–P05 (resolved at P06) · A03 no disposable Supabase project · A04 no Android/iOS toolchain or
devices · A05 provider terms/contracts unreachable · A07 deployed site headers out of scope.
Also: Node 24 (CI) not available (Node 22 used); only Chromium; no screen reader.

## 6. Items for the independent reviewer to scrutinise

1. **F001 severity/blocker** — is "looks paid" High and a blocker for a demo-stage app whose
   README documents that payment is a placeholder? (Rationale in finding.)
2. **F003 confidence** — reproduced with an in-memory fake of supabase-js
   (`evidence/harnesses/fake-supabase.mjs`); check that the fake's semantics (errors returned,
   upsert merge, ordering) are faithful enough to call the client logic "confirmed".
3. **F004** — "probable" because RDW coverage completeness was not verifiable; check wording.
4. **F007** — intentional product behaviour treated as a Medium finding; check fairness.
5. **Expected values in E006** — audit-defined per-minute rules; T03-12 uses real schedule s536.
6. **Coverage statuses** — "verified" means answered with evidence (possibly with a finding);
   static-only answers to runtime questions are "partial". Check consistency.
7. **Partner artifacts** — slides 3–6, 11, 12 exceed ~35 visible words (IDs); DOCX TOC is a
   static list; rendering was LibreOffice-only (VISUAL-QA.md).
8. **Inventory** — covers files tracked at audit start; audit outputs are not inventoried.
9. **External sources** — most provider terms unreachable (E019); F022 is unverified.

## 7. Decisions needed from owner/partners

See TECHNICAL-REPORT §11: product scope (advice vs payment), wording for missing data, personal
day maximum semantics, location-history retention (legal advice), test access (Supabase,
devices), operations ownership, provider terms. Approve or reject each backlog item (all
`pending`).

## 8. How to resume

1. Read `README.md`, `STATE.json`, last entries of `CHECKPOINTS.md`.
2. Verify `git status` and `git diff --name-only c49bdea HEAD` (only `docs/audits/AUD-001/`).
3. After any further commit: `git push -u origin audit/AUD-001-framework` and confirm with
   `git ls-remote` that the remote ref equals the local HEAD; record it in CHECKPOINTS.md.
4. To regenerate registers after edits: `python3 docs/audits/AUD-001/evidence/harnesses/build_registers.py`
   then rebuild partner files (commands in §4) and refresh `reports/MANIFEST.csv`.
5. Blocked checks can be closed with the access listed in ACCESS.md; do not test live
   services without explicit scoped authorisation.
