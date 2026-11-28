# Checkpoints

## Setup — 2026-11-28

- State: prepared; P00–P06 not started.
- Baseline: c49bdea6589d56bb5939662ae4930303526c5da9.
- Branch: audit/AUD-001-framework.
- Inspected repository tree, README, package scripts, documentation conventions,
  ignore rules and deployment workflow solely to prepare this framework.
- No app changes, audit execution, deployment or merge.
- Next action: Claude performs P00 using CLAUDE-MASTER-PROMPT.md.

## Append a record at every phase boundary or interruption

Use templates/PHASE-CHECKPOINT.md. Preserve earlier entries.

## P00 — 2026-11-28T08:50Z (UTC)

- Phase and status: P00 complete with documented access limitations.
- Baseline/branch and git status: baseline c49bdea6589d56bb5939662ae4930303526c5da9; branch audit/AUD-001-framework at d271809 at start; 0 application files differ from baseline; tree clean before audit writes.
- Work completed and artifact paths: phases/P00.md, ACCESS.md, evidence/inventory.csv, evidence/logs/E002-environment.txt, build/test/audit logs, harnesses/make_inventory.py.
- Checks executed: npm ci (exit 0); periods tests 8/8 pass in UTC and Europe/Amsterdam (exit 0); build exit 0; npm audit exit 1 with 20 advisories (E002–E005).
- Findings added/updated/rejected: none yet.
- Coverage changes: none (expansion in P01).
- Blockers: A03, A04, A05, A07; Node 24 parity.
- Changed files and audit-only scope check: only docs/audits/AUD-001/**.
- Next exact action: write phases/P01.md and expand COVERAGE.csv.
- State/registers saved: STATE.json, ACCESS.md, inventory.csv.
- Commit/push outcome: local commit 0e944e7 created; push blocked (HTTP 403, Claude GitHub App lacks write access). Recorded in ACCESS A01.

## P01–P03 — 2026-11-28T09:20Z (UTC)

- Phase and status: P01 complete; P02 complete; P03 complete with 13 blocked checks.
- Baseline/branch and git status: baseline unchanged; only docs/audits/AUD-001/** modified.
- Work completed: phases/P01.md–P03.md; findings/AUD-001-F001…F022; evidence/AUD-001-E001…E021; COVERAGE.csv (100 checks: 70 verified, 17 partial, 13 blocked); evidence/test-log.csv (130 rows); reports/FINDINGS.csv; reports/REMEDIATION-BACKLOG.csv; screenshots in reports/source/screens/.
- Checks executed: tariff (3 TZ), zone data, real-data permit/insight, sync (fake backend), browser E2E, accessibility, performance — see test-log.csv.
- Findings: 22 validated (High 4, Medium 12, Low 5, Informational 1; 8 release blockers); rejected R1–R9; unverified U1–U3.
- Blockers: A01 push 403; A03; A04; A05; A07.
- Next exact action: P04 technical report and readiness gates.
- Commit/push outcome: local commit (below); push blocked (A01).

## P04 — 2026-11-28T09:30Z (UTC)

- Phase and status: P04 complete.
- Work: reports/TECHNICAL-REPORT.md, FINDINGS.csv, REMEDIATION-BACKLOG.csv, phases/P04.md; readiness gates G1–G10.
- Findings: unchanged (22).
- Next exact action: P05 partner DOCX/PPTX with rendering and visual QA.
- Commit/push: local commit; push blocked (A01).

## P05 — 2026-11-28T10:05Z (UTC)

- Phase and status: P05 complete.
- Work: partner DOCX (9 pages) and PPTX (14 slides) with editable sources, previews, VISUAL-QA.md, evidence AUD-001-E022.
- Checks: all pages/slides rendered and inspected, two fix rounds each; PPTX validator passed; ID/count cross-check passed.
- Unresolved: some slides above ~35 words (IDs); LibreOffice-only rendering.
- Next exact action: P06 self-check, manifest, handoff.
- Commit/push: local commit; push blocked (A01).

## P06 — 2026-11-28T10:15Z (UTC)

- Phase and status: P06 complete; audit complete with limitations (not fully verified).
- Checks: register cross-check, 0 broken links, secret/PII scan clean, final diff audit-only, MANIFEST.csv hashes.
- Unresolved: A01 push 403, A03, A04, A05, A07.
- Changed files: docs/audits/AUD-001/** only.
- Next exact action: owner restores push access and pushes; independent review per reports/HANDOFF.md.
- Commit/push: commit 8ffc8a9 pushed; `git ls-remote origin audit/AUD-001-framework` = 8ffc8a992c20d773529d2838d4e64a08b4b28e6b (verified). Earlier 403 blocker A01 resolved.

## P06 addendum — 2026-11-28T10:20Z (UTC)

- Updated ACCESS/HANDOFF/REVIEW-CHECKLIST/STATE/P06 to reflect verified GitHub persistence; regenerated MANIFEST.csv; pushed follow-up commit (hash verified with git ls-remote, see git log).

---

# Correction pass CP1 (after independent quality review)

## CP1-C00 — start — 2026-11-28 (UTC)

- Original audit records above are preserved unchanged; CP1 entries follow.
- Remote origin = https://github.com/jurgen-th/ParkMatiq; branch audit/AUD-001-framework; working tree clean.
- Starting HEAD = reviewed commit 05386492cea32a8477cb573675e1056de4837ec1 (local = origin).
- Application files identical to baseline c49bdea (0 non-audit paths in diff).
- Next exact action: correct harness assertions/exit codes, add focused validations.

## CP1-C01 — harness corrections and reruns — 2026-11-28 (UTC)

- Reran: tariff (3 TZ, exit 1 each: app failures only), zone (exit 1: F002, F008), sync (exit 1: F003/F009), e2e (exit 1: 14/38 app failures, 0 harness errors), a11y (exit 1), receipt (exit 1), SW update (exit 0), perf (observation, exit 0). Logs: evidence/logs/cp1/.
- Next: registers overlay and reports.

## CP1-C02 — registers — 2026-11-28 (UTC)

- registers_cp1.py overlay applied by build_registers.py: 23 findings (new F023), evidence E023–E031, coverage 114 checks (78 verified / 22 partial / 14 blocked), gate matrix per finding, evidence classes.
- test-log.csv rebuilt: 301 rows (original 130 + CP1 171).
- inventory.csv fixed to defined 95-row snapshot.
- Originals archived: reports/history/.
- Next: technical report and partner files.

## CP1-C03 — final — 2026-11-28 (UTC)

- Phase and status: correction pass CP1 complete; ready for independent re-review (not approved).
- Work: claims corrected; coverage 100→114 checks (3 downgraded, 14 new, none deleted); harnesses exit-coded; new runtime checks; structured acceptance for 23 findings (new F023); gate matrix; counts corrected (permit 465/147, overlap 103/2,008 sample, inventory 95); repeated measurements; technical report and partner DOCX (8 pages) / PPTX (14 slides) regenerated, rendered and inspected; AUDIT-CORRECTION-RESPONSE.md; HANDOFF/ACCESS/REVIEW-CHECKLIST/STATE updated; originals in reports/history/.
- Checks: CP1 test-log 78 pass / 64 application failures / 29 observations / 0 harness errors; office_check exit 0; 0 broken links outside history copies; 0 unknown IDs; secret scan clean (only *.invalid synthetic e-mails).
- Changed files: docs/audits/AUD-001/** only; application files identical to baseline c49bdea.
- Commit/push: final CP1 commit pushed to origin/audit/AUD-001-framework; remote ref verified with `git ls-remote` immediately after push (hash reported in the session's final response; equals `git log -1` on the branch).
- Next exact action: independent re-review.

## FC — final cleanup — 2026-11-28 (UTC)

- Start: HEAD = origin = reviewed commit 681a3d818ba4a06bcd1624c6693926595d63b357; tree clean; no AGENTS.md/CLAUDE.md.
- Work: acceptance-criteria split (F005, F012; narrow qualification F003, F006, F009, F010, F011, F013, F017, F018); historical vs CP1 exit codes (12 findings, 4 evidence summaries); F017/F018 confidence wording; TECHNICAL-REPORT §6/§9; DOCX regenerated (PPTX unchanged); response/handoff/checklist/state updated.
- Checks: no application tests rerun (not required); office_check exit 0 (evidence/logs/fc/); FINDINGS.csv and COVERAGE.csv unchanged.
- Changed files: docs/audits/AUD-001/** only; application files identical to baseline c49bdea.
- Commit/push: FC commit pushed to origin/audit/AUD-001-framework and verified with git ls-remote (hash in session final response).
- Next exact action: independent final review.
