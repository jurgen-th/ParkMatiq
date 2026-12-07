# Checkpoints — AUD-001 edition 2 (re-audit of 0c905ef)

The previous edition (baseline c49bdea, final commit 22ad3d6) was overwritten at the owner's request;
its records remain in git history. This file starts afresh for the re-audit.

## E2-start — 2026-12-07 (UTC)

- Owner instruction: re-do the audit from scratch against the current app state and overwrite the previous audit.
- Audit branch merged with origin/main 0c905ef2b47b1adc27818d3e06517a774b5906a5 (application files now identical to main); old outputs removed.
- Next exact action: P00 preflight (inventory, builds, test plan).

## E2-P04 — 2026-12-07 (UTC)

- P00–P04 complete (phases/P00–P04.md). 26 findings (5 High), 124 checks (88/22/14), 198 test-log rows.
- All harness logs regenerated against 0c905ef; exit codes in evidence/logs/exit-codes.txt.
- Next exact action: P05 — update reports/source builders for edition 2, regenerate DOCX/PPTX, render and inspect.

## E2-P06 — 2026-12-07 (UTC)

- P05–P06 complete. Partner DOCX/PPTX overwritten with edition-2 content; previews and VISUAL-QA.md saved; E025 exit 0.
- Diff vs 0c905ef limited to docs/audits/AUD-001. Pushed to origin/audit/AUD-001-framework (verified with git ls-remote after push).
- Next exact action: independent review; partner decisions.
