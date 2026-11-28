#!/usr/bin/env python3
"""Renders AUD-001 registers from registers_data.py / coverage_data.py and cross-checks IDs.
Run from repo root: python3 docs/audits/AUD-001/evidence/harnesses/build_registers.py"""
import csv, os, sys, re
sys.path.insert(0, os.path.dirname(__file__))
from registers_data import EVIDENCE, FINDINGS, REJECTED, BASE
from coverage_data import D, ROWS
A = os.path.normpath(os.path.join(os.path.dirname(__file__), "..", ".."))
DATE = "2026-11-28"
ev_ids = {e["id"] for e in EVIDENCE}; f_ids = {f["id"] for f in FINDINGS}
chk_ids = {f"{d}-{c}" for d, c, *_ in ROWS}
errors = []
for f in FINDINGS:
    for e in f["ev"].split(";"):
        if e not in ev_ids: errors.append(f"{f['id']} cites unknown {e}")
    for c in f["checks"].split(";"):
        if c not in chk_ids: errors.append(f"{f['id']} cites unknown check {c}")
for d, c, desc, st, m, ev, fi, lim, nxt in ROWS:
    for e in filter(None, ev.split(";")):
        if e not in ev_ids: errors.append(f"{d}-{c} cites unknown {e}")
    for x in filter(None, fi.split(";")):
        if x not in f_ids: errors.append(f"{d}-{c} cites unknown {x}")
    assert st in {"verified", "partial", "blocked", "not_applicable", "in_progress", "not_started"}
for _, _, _, ev in REJECTED:
    for e in ev.split(";"):
        if e not in ev_ids: errors.append(f"rejected cites {e}")
if errors: print("\n".join(errors)); sys.exit(1)

os.makedirs(f"{A}/findings", exist_ok=True); os.makedirs(f"{A}/evidence", exist_ok=True); os.makedirs(f"{A}/reports", exist_ok=True)
for f in FINDINGS:
    fid = f"AUD-001-{f['id']}"
    evs = ", ".join(f"AUD-001-{e}" for e in f["ev"].split(";"))
    md = f"""# {fid} — {f['title']}

- Domain/check IDs: {f['domains'].replace(';', ', ')} / {f['checks'].replace(';', ', ')}
- Status: validated
- Severity: {f['sev']}
- Confidence: {f['conf']}
- Release blocker: {f['blocker']}; rationale: {f['why']}
- Baseline commit and affected files/lines: `{BASE}` — {f['files']}
- Evidence IDs: {evs}

## Plain-language summary and user/business impact
{f['summary']}

## Expected behavior and requirement source
{f['expected']}

## Observed behavior
{f['observed']}

## Reproduction
{f['repro']}

Environment: see evidence records ({evs}); synthetic data only; local targets only.

## Impact, likelihood and scope
{f['impact']}

## Counterchecks and alternative explanations
{f['counter']}

## Proposed remediation
{f['fix']} (Proposal only — not implemented.)

## Acceptance test
{f['accept']}

## Ownership and approval
Recommended owner role: {f['owner']}. Effort range: {f['effort']} (rough order of magnitude for one experienced developer, excluding review; not a quote). Priority: {f['prio']}. Approval: **pending** owner decision after independent review.
"""
    open(f"{A}/findings/{fid}.md", "w").write(md)

for e in EVIDENCE:
    md = f"""# AUD-001-{e['id']} — {e['title']}

- Date/time with timezone: {DATE} (UTC), during AUD-001 execution
- Baseline commit: `{BASE}`
- Related domain/check/finding IDs: see COVERAGE.csv rows and findings citing {e['id']}
- Method: {e['method']}
- Environment and tool versions: {e['env']}
- Working directory and target (local/disposable): repository root; {e['target']}
- Fixture and preconditions: {e['fixture']}
- Exact command or repeatable steps: {e['steps']}
- Expected result: {e['expected']}
- Actual result and exit code: {e['actual']}
- Sanitized output or artifact path: {e['artifact']}
- Source file/line or external source URL and access date: {e['source']}
- Conclusion: {e['conclusion']}
- Limitations and repeatability: {e['limits']}
- Redaction review: no secrets, personal data or live exploit details (synthetic names/plates/coordinates only)
"""
    open(f"{A}/evidence/AUD-001-{e['id']}.md", "w").write(md)

with open(f"{A}/reports/FINDINGS.csv", "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(["id", "title", "domains", "severity", "confidence", "release_blocker", "evidence_ids", "status", "recommended_owner_role"])
    for f in FINDINGS:
        w.writerow([f"AUD-001-{f['id']}", f["title"], f["domains"], f["sev"], f["conf"], f["blocker"], ";".join(f"AUD-001-{e}" for e in f["ev"].split(";")), "validated", f["owner"]])
with open(f"{A}/reports/REMEDIATION-BACKLOG.csv", "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(["finding_id", "proposed_action", "priority", "dependency", "owner_role", "effort_range_and_assumptions", "acceptance_test", "approval_status"])
    deps = {"F003": "Disposable Supabase project (A03); schema change for updated_at/version", "F010": "Android/iOS toolchain and devices (A04)", "F001": "Partner decision on payment provider", "F004": "Product decision on wording; RDW special-day data", "F016": "None; enables regression tests for F002/F003/F005/F006", "F017": "Supabase access (A03)", "F018": "Legal adviser; provider DPA", "F022": "Provider contracts (A05)", "F014": "Server export endpoint for >500 sessions", "F005": "None", "F002": "None"}
    for f in sorted(FINDINGS, key=lambda x: (x["prio"], x["id"])):
        w.writerow([f"AUD-001-{f['id']}", f["fix"], f["prio"], deps.get(f["id"], "None"), f["owner"], f["effort"] + "; rough order of magnitude, one experienced developer, excluding review", f["accept"], "pending"])
with open(f"{A}/COVERAGE.csv", "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(["domain_id", "domain", "check_id", "check_description", "status", "method", "evidence_ids", "finding_ids", "limitations", "next_action"])
    for d, c, desc, st, m, ev, fi, lim, nxt in ROWS:
        w.writerow([d, D[d], f"{d}-{c}", desc, st, m, ";".join(f"AUD-001-{e}" for e in filter(None, ev.split(";"))), ";".join(f"AUD-001-{x}" for x in filter(None, fi.split(";"))), lim, nxt])
from collections import Counter
print("findings", len(FINDINGS), Counter(f["sev"] for f in FINDINGS), Counter(f["conf"] for f in FINDINGS), "blockers", sum(f["blocker"] == "yes" for f in FINDINGS))
print("evidence", len(EVIDENCE), "checks", len(ROWS), Counter(r[3] for r in ROWS))
for d in D: print(d, Counter(r[3] for r in ROWS if r[0] == d))
