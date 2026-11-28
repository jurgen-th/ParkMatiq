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
