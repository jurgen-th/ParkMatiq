#!/usr/bin/env python3
"""Renders AUD-001 edition-2 registers from registers_e2.py and coverage_e2.py, builds the test log
from the recorded harness logs, and cross-checks every ID. Run from the repository root:
  python3 docs/audits/AUD-001/evidence/harnesses/build_registers_e2.py"""
import csv, os, sys, json, glob, re
sys.path.insert(0, os.path.dirname(__file__))
from registers_e2 import EVIDENCE, FINDINGS, REJECTED, BASE, REL, REL_NAMES, ECLASS_NAMES
from coverage_e2 import D, ROWS
A = os.path.normpath(os.path.join(os.path.dirname(__file__), "..", ".."))
DATE = "2026-12-07"
ev_ids = {e["id"] for e in EVIDENCE}; f_ids = {f["id"] for f in FINDINGS}; chk = {r[0] for r in ROWS}
err = []
for f in FINDINGS:
    for e in f["ev"].split(";"):
        if e not in ev_ids: err.append(f"{f['id']} cites unknown {e}")
    for c in f["checks"].split(";"):
        if c not in chk: err.append(f"{f['id']} cites unknown check {c}")
    for r in REL: assert r in f["gates"], f["id"]
for cid, st, desc, m, ev, fi, lim, nxt in ROWS:
    assert st in {"verified", "partial", "blocked", "not_applicable"}, cid
    for e in filter(None, ev.split(";")):
        if e not in ev_ids: err.append(f"{cid} cites unknown {e}")
    for x in filter(None, fi.split(";")):
        if x not in f_ids: err.append(f"{cid} cites unknown {x}")
for f in FINDINGS:  # every finding must be reachable from coverage
    if not any(f["id"] in r[5].split(";") for r in ROWS): err.append(f"{f['id']} not referenced by any coverage row")
for _, _, _, ev in REJECTED:
    for e in ev.split(";"):
        if e not in ev_ids: err.append(f"rejected cites {e}")
if len(chk) != len(ROWS): err.append("duplicate check id")
if err: print("\n".join(err)); sys.exit(1)

for f in FINDINGS:
    bl = [r for r in REL if f["gates"][r].startswith("B")]
    f["blocker"] = "yes" if any(r != "paid" for r in bl) else ("paid-only" if bl else "no")
    a = f["accept"]
    f["accept_text"] = (f"Behaviour: {a['behavior']} Fixture/environment: {a['fixture']} Assertions: {a['assertions']} Controls: {a['controls']} "
                        f"Regression: {a['regression']} Live/device/manual: {a['live']} Open decisions: {a['decisions']}")

for d in ("findings", "evidence", "reports"): os.makedirs(f"{A}/{d}", exist_ok=True)
for p in glob.glob(f"{A}/findings/AUD-001-F*.md") + glob.glob(f"{A}/evidence/AUD-001-E*.md"): os.remove(p)
for f in FINDINGS:
    fid = f"AUD-001-{f['id']}"; evs = ", ".join(f"AUD-001-{e}" for e in f["ev"].split(";")); a = f["accept"]
    gate_rows = "\n".join(f"| {REL_NAMES[r]} | {f['gates'][r]} |" for r in REL)
    conf = f"\n## Confidence note\n{f['confnote']}\n" if f.get("confnote") else ""
    open(f"{A}/findings/{fid}.md", "w").write(f"""# {fid} — {f['title']}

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
- Behaviour verified: {a['behavior']}
- Fixture, environment, prerequisites: {a['fixture']}
- Assertions (pass/fail): {a['assertions']}
- Controls: {a['controls']}
- Regression checks: {a['regression']}
- Live/device/manual verification: {a['live']}
- Unresolved product/policy decisions: {a['decisions']}

## Release-gate impact
| Release type | Impact |
| --- | --- |
{gate_rows}

B = blocks this release type. R:<role> = not a blocker; the residual risk needs explicit acceptance by that role (not accepted by the audit). - = not applicable.

## Evidence class
{ECLASS_NAMES[f['eclass']]} (each finding is counted once, under the strongest evidence that shows the behaviour).
{conf}
## Ownership and approval
Recommended owner role: {f['owner']}. Effort range: {f['effort']} (rough order of magnitude for one experienced developer, excluding review; not a quote). Priority: {f['prio']}. Approval: **pending** owner decision after independent review.
""")

for e in EVIDENCE:
    refs = sorted({f["id"] for f in FINDINGS if e["id"] in f["ev"].split(";")}); crefs = [r[0] for r in ROWS if e["id"] in r[4].split(";")]
    open(f"{A}/evidence/AUD-001-{e['id']}.md", "w").write(f"""# AUD-001-{e['id']} — {e['title']}

- Date/time with timezone: {DATE} (UTC), during AUD-001 edition 2
- Baseline commit: `{BASE}`
- Related checks: {', '.join(crefs) or '—'}; related findings: {', '.join('AUD-001-' + x for x in refs) or '—'}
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
""")

with open(f"{A}/reports/FINDINGS.csv", "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(["id", "title", "domains", "severity", "confidence", "release_blocker", "evidence_ids", "status", "recommended_owner_role", "evidence_class"] + [f"gate_{r}" for r in REL])
    for f in FINDINGS:
        w.writerow([f"AUD-001-{f['id']}", f["title"], f["domains"], f["sev"], f["conf"], f["blocker"], ";".join(f"AUD-001-{e}" for e in f["ev"].split(";")), "validated", f["owner"], f["eclass"]] + [f["gates"][r] for r in REL])

DEPS = {"F001": "Partner decision on product scope (decision 1)", "F002": "Decision on where presentations are hosted", "F003": "None", "F004": "Disposable Supabase project (A03); schema change for updated_at/version",
        "F005": "Product decision on wording; RDW special-day data", "F006": "Decision on where presentations are hosted; F002", "F007": "None", "F008": "Data owner", "F009": "Product decision 3",
        "F010": "None", "F011": "None", "F012": "Android/iOS toolchain and devices (A04)", "F013": "Designer", "F014": "Server export for >500 sessions (A03)", "F015": "Privacy lead",
        "F016": "Legal adviser; provider DPA", "F017": "None; enables regression tests for all other fixes", "F018": "Supabase/hosting access (A03, A07)", "F019": "Owner-approved budget; deployed-site measurement (A07)",
        "F020": "None", "F021": "Allowed origin list", "F022": "Supabase settings (A03)", "F023": "None", "F024": "None", "F025": "Product decisions on rounding and session bound", "F026": "Provider contracts (A05)"}
with open(f"{A}/reports/REMEDIATION-BACKLOG.csv", "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(["finding_id", "proposed_action", "priority", "dependency", "owner_role", "effort_range_and_assumptions", "acceptance_test", "live_device_manual_verification", "open_decisions", "approval_status"])
    for f in sorted(FINDINGS, key=lambda x: (x["prio"], x["id"])):
        w.writerow([f"AUD-001-{f['id']}", f["fix"], f["prio"], DEPS[f["id"]], f["owner"], f"{f['effort']}; rough order of magnitude, one experienced developer, excluding review", f["accept_text"], f["accept"]["live"], f["accept"]["decisions"], "pending"])

with open(f"{A}/COVERAGE.csv", "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(["domain_id", "domain", "check_id", "check_description", "status", "method", "evidence_ids", "finding_ids", "limitations", "next_action"])
    for cid, st, desc, m, ev, fi, lim, nxt in ROWS:
        dd = cid[:3]
        w.writerow([dd, D[dd], cid, desc, st, m, ";".join("AUD-001-" + x for x in filter(None, ev.split(";"))), ";".join("AUD-001-" + x for x in filter(None, fi.split(";"))), lim, nxt])

# ── test log from recorded logs ────────────────────────────────────────────────
L = f"{A}/evidence/logs"; codes = {}
for line in open(f"{L}/exit-codes.txt"):
    m = re.match(r"(E\d+) (.*) exit (\d+)", line.strip())
    if m: codes[(m.group(1), m.group(2))] = m.group(3)
def code(eid, sub=""):
    for (e, s), c in codes.items():
        if e == eid and sub in s: return c
    return ""
DOM = {"T03": "D03", "T04": "D04", "T05": "D03", "T06": "D05", "T07": "D01", "T08": "D10", "T09": "D13", "T10": "D04", "T11": "D11", "T12": "D16", "T13": "D12"}
def dom(tid):
    if tid == "T06-S9": return "D16"
    if tid in ("T07-24", "T07-25"): return "D16"
    if tid in ("T07-22", "T07-06", "T07-07"): return "D09"
    if tid.startswith("T07-1") and tid[:6] in ("T07-11", "T07-12", "T07-13"): return "D05"
    return DOM.get(tid[:3], "D01")
TL = []
def add(tid, d, cmd, env, exp, act, st, ec, ev): TL.append([tid, d, f"local checkout @ {BASE[:7]}", cmd, env, exp, act, st, ec, "AUD-001-" + ev, DATE])
ENVN = {e["id"]: e for e in EVIDENCE}
add("T01", "D14", "node --test src/utils/periods.test.mjs", "Node 22.23.5", "8 pass", "8 pass", "pass", "0", "E003")
add("T02-build", "D14", "npm run build", "Node 22.23.5", "exit 0", "exit 0", "pass", "0", "E004")
add("T02-build-demo", "D16", "npm run build:demo", "Node 22.23.5", "exit 0", "exit 0", "pass", "0", "E004")
add("T02-audit", "D08", "npm audit --json", "npm 10.9.9", "no advisories", "22 advisories (3 critical, 10 high)", "fail", "1", "E005")
add("T04-data", "D04", "zone_data_check.py", "Python 3.13", "valid data", "see E007-zone-data.json (observation)", "observe", "0", "E007")
def val(x): return json.dumps(x, ensure_ascii=False)[:160] if not isinstance(x, str) else x[:160]
def jl(path, ev, cmdkey, env, sub=""):
    ec = code(ev, sub); n = 0
    for line in open(path):
        try: o = json.loads(line)
        except Exception: continue
        tid = o.get("id")
        if not tid or o.get("summary") or o.get("kind") not in ("assert", "observe"): continue
        if o["kind"] == "observe":
            act = {k: v for k, v in o.items() if k not in ("id", "kind", "desc", "t", "tz", "cat")}
            add(tid, dom(tid), cmdkey, env, "observation", val(act), "observe", ec, ev)
        else:
            add(tid + (f"@{o['tz']}" if "tz" in o else ""), dom(tid), cmdkey, env, val(o.get("expected", o.get("desc", ""))), val(o.get("actual", "")), "pass" if o.get("pass") else "fail", ec, ev)
        n += 1
    return n
for tz in ("Europe-Amsterdam", "UTC", "America-New_York"):
    jl(f"{L}/E006-tariff-{tz}.jsonl", "E006", "tariff_cases.mjs", f"Node 22.23.5 TZ={tz.replace('-', '/', 1) if tz != 'UTC' else 'UTC'}", tz.replace('-', '/', 1) if tz != 'UTC' else 'UTC')
jl(f"{L}/E008-zone-cases.jsonl", "E008", "zone_cases.mjs", "Node 22.23.5 TZ=Europe/Amsterdam")
jl(f"{L}/E009-sync-cases.jsonl", "E009", "sync_cases.mjs (AUDIT_FAKE_SUPABASE=1)", "Node 22.23.5, simulated backend")
jl(f"{L}/E011-e2e.jsonl", "E011", "e2e.cjs", "Chromium 158 / Playwright 1.63.0")
jl(f"{L}/E012-demo-isolation.jsonl", "E012", "demo_isolation.cjs", "Chromium 158, published layout on 127.0.0.1:4180")
jl(f"{L}/E013-sw-update.jsonl", "E013", "sw_update.cjs", "Chromium 158")
jl(f"{L}/E014-a11y.jsonl", "E014", "a11y.cjs", "Chromium 158, axe-core 4.10.3")
jl(f"{L}/E015-receipt-evening.jsonl", "E015", "e2e_receipt_evening.cjs", "Chromium 158, pdftotext")
jl(f"{L}/E016-perf.jsonl", "E016", "perf.cjs 5", "Chromium 158, CPU 4x, 1.6 Mbps/150 ms")
jl(f"{L}/E017-drive-cases.jsonl", "E017", "drive_cases.mjs", "Node 22.23.5")
with open(f"{A}/evidence/test-log.csv", "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(["test_id", "domain", "target_baseline", "command_or_steps", "environment", "expected", "actual", "status", "exit_code", "evidence_id", "date"]); w.writerows(TL)

with open(f"{A}/reports/REJECTED-AND-UNVERIFIED.csv", "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(["id", "hypothesis", "outcome", "evidence_ids"])
    for r in REJECTED: w.writerow([r[0], r[1], r[2], ";".join("AUD-001-" + e for e in r[3].split(";"))])

import collections
st = collections.Counter(r[1] for r in ROWS); sev = collections.Counter(f["sev"] for f in FINDINGS); tls = collections.Counter(r[7] for r in TL)
print(f"findings={len(FINDINGS)} {dict(sev)} evidence={len(EVIDENCE)} coverage={len(ROWS)} {dict(st)} tests={len(TL)} {dict(tls)} rejected={len(REJECTED)}")
