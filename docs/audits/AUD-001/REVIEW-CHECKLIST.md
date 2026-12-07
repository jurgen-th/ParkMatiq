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

## Claude self-check — edition 2, 2026-12-07 (UTC)

Boxes above stay unchecked for the independent reviewer. Self-check result per criterion:

| Criterion | Self-check | Evidence |
| --- | --- | --- |
| Repository, branch, baseline | pass | STATE.json; E002 (0 non-audit diff vs 0c905ef) |
| Inventory | pass | evidence/inventory.csv (107 rows; geojson and lockfile sampled with reasons) |
| Domains expanded | pass | COVERAGE.csv: 15 required domains + D16 extension, 124 checks |
| Truthful statuses | pass | 88 verified / 22 partial / 14 blocked; static-only runtime checks marked partial |
| Core scenarios tested; live/native blocked | pass | E006, E008, E009, E011, E012, E013, E017; A03/A04/A07 blocked |
| No success inferred from code/build | pass | TECHNICAL-REPORT §5 scopes each strength |
| Findings reproducible, severity/confidence separate | pass | findings/*.md with repro commands and exit codes |
| Counterchecks; rejected retained | pass | REJECTED-AND-UNVERIFIED.csv (R1–R12, U1–U4) |
| Evidence complete | pass | evidence/AUD-001-E001…E025.md |
| No secrets/personal data | pass | pattern scan of the audit folder; synthetic data only |
| Backlog with dependencies and acceptance tests | pass | REMEDIATION-BACKLOG.csv (approval pending) |
| Gates separate verified vs unknown | pass | TECHNICAL-REPORT §10; U4 (accounts live?) stated |
| Editable DOCX + PPTX with sources and notes | pass | reports/*.docx, *.pptx, reports/source/ |
| Every page/slide rendered and inspected | pass | reports/previews/, VISUAL-QA.md |
| Partner files match registers | pass | E025 office_check exit 0 |
| Manifest, phases, checkpoints | pass | reports/MANIFEST.csv; phases/P00–P06; CHECKPOINTS.md |
| No app changes, deploy, remediation, merge to main | pass | diff vs 0c905ef limited to docs/audits/AUD-001 |
| GitHub persistence | see HANDOFF.md | push result recorded there |
| Independent review pending; approvals pending | pass | STATE.json |
