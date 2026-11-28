# Independent review acceptance checklist

Initial state: every box unchecked. Claude performs a self-check; ChatGPT conducts
a separate review afterward. Neither self-check nor document generation approves
release, remediation or merge.

- [ ] Correct repository, branch and immutable application baseline recorded.
- [ ] Complete tracked-file inventory; generated/sampled exclusions justified.
- [ ] All 15 domains expanded into specific checks with evidence and limitations.
- [ ] Every check has a truthful status: not_started, in_progress, verified,
      partial, blocked or not_applicable (with rationale).
- [ ] Core parking/price/time-boundary, offline/sync and isolation scenarios tested
      where safe; unavailable live/native checks explicitly blocked.
- [ ] No test success inferred from code reading; no certification inferred from build.
- [ ] Findings reproducible, deduplicated, severity justified and confidence separate.
- [ ] Important findings challenged with counterchecks; rejected candidates retained.
- [ ] Evidence identifies baseline, environment, exact steps and expected/actual result.
- [ ] No secrets, personal data or live exploit instructions published in public repo.
- [ ] Technical report and proposed backlog include dependencies and acceptance tests.
- [ ] Readiness gates distinguish verified behavior from assumptions and unknowns.
- [ ] Real editable DOCX and visual PPTX exist with source assets and speaker notes.
- [ ] Every page/slide rendered, visually inspected and corrected; QA log/previews saved.
- [ ] Partner artifacts match source finding IDs, counts, scope, baseline and conclusions.
- [ ] Manifest hashes and links verified; all phase reports and checkpoints persisted.
- [ ] No app/config/dependency/schema changes, deployment, remediation or merge occurred.
- [ ] Final diff limited to docs/audits/AUD-001; unrelated user changes preserved.
- [ ] GitHub persistence verified or exact push/access blockers reported.
- [ ] Independent review explicitly pending; remediation and merge await owner approval.

Record reviewer, date, pass/fail per criterion, evidence and required corrections.
Unmet criteria stay unchecked and appear in HANDOFF.md.

---

## Claude Code self-check — 2026-11-28 (UTC)

Reviewer: Claude Code (self-check, **not** the independent review). The boxes above stay
unchecked for the independent reviewer. Self-assessment per criterion:

| # | Criterion | Self-check | Evidence / note |
| --- | --- | --- | --- |
| 1 | Repository, branch, baseline recorded | pass | STATE.json, P00.md, HANDOFF §1 |
| 2 | Complete tracked-file inventory | pass | evidence/inventory.csv (95 files at start); audit outputs not inventoried |
| 3 | 15 domains expanded into checks | pass | COVERAGE.csv, 100 checks |
| 4 | Truthful statuses | pass | 70 verified / 17 partial / 13 blocked; definitions in P03, HANDOFF §6.6 |
| 5 | Core money/time, offline/sync, isolation tested where safe; live/native blocked | pass | E006, E011, E013; blocked rows in COVERAGE.csv |
| 6 | No success inferred from code/build | pass | statuses; TECHNICAL-REPORT §10 |
| 7 | Findings reproducible, deduplicated, severity vs confidence | pass | findings/*.md, P04 dedup notes |
| 8 | Counterchecks; rejected candidates retained | pass | each finding; TECHNICAL-REPORT §8 |
| 9 | Evidence identifies baseline, env, steps, expected/actual | pass | evidence/AUD-001-E###.md, test-log.csv |
| 10 | No secrets/personal data/live exploits | pass | P06 scan: no key patterns; only *.invalid synthetic e-mails; synthetic plates/coords |
| 11 | Report and backlog with dependencies and acceptance tests | pass | TECHNICAL-REPORT.md, REMEDIATION-BACKLOG.csv |
| 12 | Readiness gates separate verified vs assumed | pass | TECHNICAL-REPORT §7, §10 |
| 13 | Editable DOCX and visual PPTX with sources and notes | pass | reports/*.docx, *.pptx, reports/source/ |
| 14 | Every page/slide rendered, inspected, corrected | pass | VISUAL-QA.md, previews/ |
| 15 | Partner artifacts match IDs, counts, scope, baseline | pass | E022 cross-check |
| 16 | Manifest hashes and links verified; phases/checkpoints persisted | pass | MANIFEST.csv; link check 0 broken; P00–P06 |
| 17 | No app/config/dependency/schema change, deploy, remediation or merge | pass | `git diff --name-only c49bdea HEAD` → audit folder only |
| 18 | Final diff limited to docs/audits/AUD-001 | pass | same |
| 19 | GitHub persistence verified or blockers reported | pass | 403 during P00–P05; push verified at P06 via `git ls-remote` (ACCESS A01) |
| 20 | Independent review pending; remediation/merge await approval | pass | HANDOFF, STATE.json |

Overall: **complete with limitations, not fully verified** (live/native/provider checks blocked).

## Claude Code self-check — correction pass CP1 (2026-11-28 UTC)

Self-assessment only; the independent re-review is pending. Boxes at the top remain unchecked.

| # | Criterion | CP1 self-check | Note |
| --- | --- | --- | --- |
| 1–3 | Identity, inventory, domain expansion | pass | Inventory snapshot fixed to 95 rows; 114 checks |
| 4 | Truthful statuses | pass | 3 downgrades, 14 new rows, `cp1_change` notes |
| 5 | Core scenarios tested where safe | pass (improved) | Reload recovery, snapshot immutability, SW transition, offline interruption added; live/native still blocked |
| 6 | No success inferred from code/build | pass | Static runtime answers now partial |
| 7–8 | Reproducible, deduplicated, challenged | pass | Exit-coded harnesses with controls; counts corrected (permit, overlap) |
| 9 | Evidence completeness | pass | E023–E031 |
| 10 | No secrets/personal data | pass | CP1 scan at final step |
| 11 | Backlog acceptance tests | pass | Structured criteria for all 23 |
| 12 | Gates separate verified vs assumed | pass | Per-release-type matrix; residual risks need named acceptance |
| 13–15 | Partner artifacts real, rendered, consistent | pass with limitation | LibreOffice only (A08); E031 exit 0 |
| 16 | Manifest and links | pass | Refreshed last; verified against committed bytes |
| 17–18 | Audit-only diff | pass | 0 application paths changed |
| 19 | GitHub persistence | pass | Remote ref verified after final push |
| 20 | Re-review pending; approvals pending | pass | — |

## Final cleanup FC self-check (2026-11-28 UTC)

Self-assessment only (independent final review pending): acceptance criteria no longer require a known-failing
suite to pass unqualified (FC grep check); historical vs CP1 exit codes distinguished in 12 finding records and
4 evidence summaries; F017/F018 wording matches registered "probable"; generated outputs regenerated from sources;
manifest refreshed and verified against committed bytes; changes confined to docs/audits/AUD-001/.
