# AUD-001 — ParkMatiq application audit

Status: **edition 2 — full re-audit of the current app state (2026-12-07)**. Framework set up 2026-11-28.
Repository: https://github.com/jurgen-th/ParkMatiq
Branch: `audit/AUD-001-framework`
Application baseline (edition 2): `0c905ef2b47b1adc27818d3e06517a774b5906a5` on `main`.
Edition 1 (baseline `c49bdea`) was overwritten at the owner's request; it remains in git history (last commit `22ad3d6`).

This folder establishes the audit process. It contains no audit findings or readiness verdict.
Claude Code executes the audit; ChatGPT independently reviews its quality afterward.
The owner approves remediation and any merge separately.

## Start here

Read [SCOPE.md](SCOPE.md), [METHOD.md](METHOD.md), [STATE.json](STATE.json),
[CHECKPOINTS.md](CHECKPOINTS.md), [DELIVERABLES.md](DELIVERABLES.md), then
[CLAUDE-MASTER-PROMPT.md](CLAUDE-MASTER-PROMPT.md).
Run all phases in one coordinated session, persisting progress between phases.
One session does not imply one context window or guaranteed uninterrupted execution.

## Repository conventions inspected during setup

- Existing English Markdown documentation lives under `docs/architecture`,
  `docs/decisions` and `docs/product`; numbered ADRs document decisions.
  This audit extends `docs/` without altering those documents.
- README describes React 18 / Vite 5, feature folders, service boundaries,
  local-first persistence with Supabase synchronization, PWA and Capacitor.
  These are documented claims to verify during the audit.
- `package.json` provides dev/build/preview and Capacitor commands; it has no
  test or lint script. Discover any direct test files before selecting commands.
- `.github/workflows/deploy.yml` deploys pushes to `main` to GitHub Pages,
  using Node 24 and `npm ci` / `npm run build`. Do not trigger deployment.
- `.gitignore` excludes environments, builds and generated native projects.
- Complete baseline tree inspection found no AGENTS.md, CLAUDE.md,
  CONTRIBUTING, SECURITY or CODEOWNERS files. Recheck on execution.
- Repository is public. Commit only sanitized material suitable for public access.

## Folder contract

- `STATE.json`: resumable phase and task state.
- `CHECKPOINTS.md`: append-only phase and interruption records.
- `COVERAGE.csv`: one row per required domain, expanded with individual checks.
- `ACCESS.md`: prerequisites and blocked checks, never credentials.
- `templates/`: copyable finding, evidence, phase and report outlines.
- `phases/`: phase reports created by Claude.
- `findings/`: one stable AUD-001-F### record per finding.
- `evidence/`: sanitized reproducible evidence and temporary audit harnesses.
- `reports/`: technical synthesis and editable partner DOCX/PPTX plus previews.
- `REVIEW-CHECKLIST.md`: acceptance checks for independent quality review.

Empty output directories are created when needed. Never fabricate results to fill them.
