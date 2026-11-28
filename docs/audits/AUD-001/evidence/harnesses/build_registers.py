#!/usr/bin/env python3
"""Renders AUD-001 registers from registers_data.py / coverage_data.py and cross-checks IDs.
Run from repo root: python3 docs/audits/AUD-001/evidence/harnesses/build_registers.py"""
import csv, os, sys, re
sys.path.insert(0, os.path.dirname(__file__))
from registers_data import EVIDENCE, FINDINGS, REJECTED, BASE
from coverage_data import D, ROWS
import registers_cp1 as CP
# ── CP1 overlay ──────────────────────────────────────────────────────────────
EVIDENCE = [dict(e, actual=e["actual"] + (" " + CP.EVIDENCE_EXIT_NOTES[e["id"]] if e["id"] in CP.EVIDENCE_EXIT_NOTES else "")) for e in EVIDENCE] + CP.EVIDENCE_CP1
FINDINGS = [dict(f) for f in FINDINGS] + [dict(CP.F023)]
for f in FINDINGS:
    o = CP.CP1.get(f["id"], {})
    for k in ("title", "summary", "observed", "impact", "fix", "repro"):
        if k in o: f[k] = o[k]
    if o.get("ev_add"):
        f["ev"] = ";".join(dict.fromkeys(f["ev"].split(";") + o["ev_add"].split(";")))
    f["gates"] = o["gates"]; f["acc"] = o["accept"]; f["cp1"] = o.get("cp1", "")
    if o.get("repro_fc"): f["repro"] = o["repro_fc"]
    f["confnote"] = o.get("confidence_note", "")
    f["eclass"] = CP.ECLASS[f["id"]]
    bl = [r for r in CP.REL if f["gates"][r].startswith("B")]
    f["blocker"] = "yes" if any(r != "paid" for r in bl) else ("paid-only" if bl else "no")
    a_ = f["acc"]; f["accept"] = f"Behaviour: {a_['behavior']} Fixture/environment: {a_['fixture']} Assertions: {a_['assertions']} Controls: {a_['controls']} Regression: {a_['regression']} Live/device/manual: {a_['live']} Open decisions: {a_['decisions']}"
newrows = []
for d, c, desc, st, m, ev, fi, lim, nxt in ROWS:
    u = CP.COV_UPDATE.get(f"{d}-{c}", {})
    newrows.append((d, c, u.get("desc", desc), u.get("status", st), u.get("method", m), u.get("ev", ev), u.get("findings", fi), u.get("lim", lim), u.get("nxt", nxt), u.get("note", "")))
    pass
for n in CP.COV_NEW:
    # insert after the last row of the same domain
    idx = max(i for i, r in enumerate(newrows) if r[0] == n[0]) + 1
    newrows.insert(idx, n)
ROWS = newrows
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
for d, c, desc, st, m, ev, fi, lim, nxt, note in ROWS:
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
    gate_rows = "\n".join(f"| {CP.REL_NAMES[r]} | {f['gates'][r]} |" for r in CP.REL)
    eclass_name = CP.ECLASS_NAMES[f["eclass"]]
    confnote_md = f"\n## Confidence note\n{f['confnote']}\n" if f.get("confnote") else ""
    md = f"""# {fid} — {f['title']}

- Domain/check IDs: {f['domains'].replace(';', ', ')} / {f['checks'].replace(';', ', ')}
- Status: validated
- Severity: {f['sev']}
- Confidence: {f['conf']}
- Release blocker: {f['blocker']} (see gate table); rationale: {f['why']}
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
- Behaviour verified: {f['acc']['behavior']}
- Fixture, environment, prerequisites: {f['acc']['fixture']}
- Assertions (pass/fail): {f['acc']['assertions']}
- Controls: {f['acc']['controls']}
- Regression checks: {f['acc']['regression']}
- Live/device/manual verification: {f['acc']['live']}
- Unresolved product/policy decisions: {f['acc']['decisions']}

## Release-gate impact (CP1)
| Release type | Impact |
| --- | --- |
{gate_rows}
B = blocks this release type. R:<role> = not a blocker; the residual risk needs explicit acceptance by that role (not accepted by the audit). - = not applicable.

## Evidence class (CP1 counting rule)
{eclass_name}
{confnote_md}
## Ownership and approval
Recommended owner role: {f['owner']}. Effort range: {f['effort']} (rough order of magnitude for one experienced developer, excluding review; not a quote). Priority: {f['prio']}. Approval: **pending** owner decision after independent review.

## Correction pass CP1
{f['cp1'] or 'No substantive change; acceptance and gate impact restated in CP1 format.'} Original version: commit 05386492 (`git show 05386492:docs/audits/AUD-001/findings/{fid}.md`{' — new in CP1, no original' if f['id'] == 'F023' else ''}).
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
    w = csv.writer(fh); w.writerow(["id", "title", "domains", "severity", "confidence", "release_blocker", "evidence_ids", "status", "recommended_owner_role", "evidence_class"] + [f"gate_{r}" for r in CP.REL])
    for f in FINDINGS:
        w.writerow([f"AUD-001-{f['id']}", f["title"], f["domains"], f["sev"], f["conf"], f["blocker"], ";".join(f"AUD-001-{e}" for e in f["ev"].split(";")), "validated", f["owner"], f["eclass"]] + [f["gates"][r] for r in CP.REL])
with open(f"{A}/reports/REMEDIATION-BACKLOG.csv", "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(["finding_id", "proposed_action", "priority", "dependency", "owner_role", "effort_range_and_assumptions", "acceptance_test", "live_device_manual_verification", "open_decisions", "approval_status"])
    deps = {"F003": "Disposable Supabase project (A03); schema change for updated_at/version", "F010": "Android/iOS toolchain and devices (A04)", "F001": "Partner decision on payment provider", "F004": "Product decision on wording; RDW special-day data", "F016": "None; enables regression tests for F002/F003/F005/F006", "F017": "Supabase access (A03)", "F018": "Legal adviser; provider DPA", "F022": "Provider contracts (A05)", "F014": "Server export endpoint for >500 sessions", "F023": "Product decisions on rounding and session bound", "F019": "Owner-approved budget; deployed-site measurement (A07)", "F007": "Product decision #3", "F005": "None", "F002": "None"}
    for f in sorted(FINDINGS, key=lambda x: (x["prio"], x["id"])):
        w.writerow([f"AUD-001-{f['id']}", f["fix"], f["prio"], deps.get(f["id"], "None"), f["owner"], f["effort"] + "; rough order of magnitude, one experienced developer, excluding review", f["accept"], f["acc"]["live"], f["acc"]["decisions"], "pending"])
with open(f"{A}/COVERAGE.csv", "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(["domain_id", "domain", "check_id", "check_description", "status", "method", "evidence_ids", "finding_ids", "limitations", "next_action", "cp1_change"])
    for d, c, desc, st, m, ev, fi, lim, nxt, note in ROWS:
        w.writerow([d, D[d], f"{d}-{c}", desc, st, m, ";".join(f"AUD-001-{e}" for e in filter(None, ev.split(";"))), ";".join(f"AUD-001-{x}" for x in filter(None, fi.split(";"))), lim, nxt, note])
from collections import Counter
print("findings", len(FINDINGS), Counter(f["sev"] for f in FINDINGS), Counter(f["conf"] for f in FINDINGS), "blockers", sum(f["blocker"] == "yes" for f in FINDINGS))
print("evidence", len(EVIDENCE), "checks", len(ROWS), Counter(r[3] for r in ROWS))
print('eclass', Counter(f['eclass'] for f in FINDINGS)); print('blocker', Counter(f['blocker'] for f in FINDINGS))
for r in CP.REL: print('gate', r, 'B:', [f['id'] for f in FINDINGS if f['gates'][r].startswith('B')])
for d in D: print(d, Counter(r[3] for r in ROWS if r[0] == d))
