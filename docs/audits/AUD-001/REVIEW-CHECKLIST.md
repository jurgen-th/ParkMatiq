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
