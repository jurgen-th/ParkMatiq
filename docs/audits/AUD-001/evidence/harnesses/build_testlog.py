#!/usr/bin/env python3
"""Builds evidence/test-log.csv from the raw harness logs (run from repo root)."""
import csv, json, os
A = "docs/audits/AUD-001"; L = f"{A}/evidence/logs"; BASE = "c49bdea"
H = "docs/audits/AUD-001/evidence/harnesses"
rows = []
def add(tid, dom, cmd, env, exp, act, status, code, ev):
    rows.append([tid, dom, f"local checkout @ {BASE}", cmd, env, exp, act, status, code, ev, "2026-11-28"])
add("T01-UTC", "D14", "node --test src/utils/periods.test.mjs", "Node 22.23.5 TZ=UTC", "8 pass", "8 pass", "pass", 0, "AUD-001-E003")
add("T01-AMS", "D14", "node --test src/utils/periods.test.mjs", "Node 22.23.5 TZ=Europe/Amsterdam", "8 pass", "8 pass", "pass", 0, "AUD-001-E003")
add("T02-build", "D14", "npm run build", "Node 22.23.5 Vite 5.4.21", "exit 0", "exit 0, 811 kB JS chunk warning", "pass", 0, "AUD-001-E004")
add("T02-ci", "D14", "npm ci --no-audit --no-fund", "npm 10.9.9", "exit 0", "462 packages", "pass", 0, "AUD-001-E002")
add("T02-audit", "D08", "npm audit --json", "npm 10.9.9", "0 advisories", "20 advisories (2 critical)", "fail", 1, "AUD-001-E005")
def jl(path):
    for line in open(path):
        line = line.strip()
        if line.startswith("{"): yield json.loads(line)
for r in jl(f"{L}/E006-tariff-cases.jsonl"):
    if r.get("summary"): continue
    add(f"{r['id']}@{r['tz']}", "D03", f"TZ={r['tz']} node --import ./{H}/register.mjs {H}/tariff_cases.mjs", f"Node 22.23.5 TZ={r['tz']}", str(r["expected"]), str(r.get("actual")), "pass" if r["pass"] else "fail", 0, "AUD-001-E006")
for r in jl(f"{L}/E009-zone-cases.jsonl"):
    st = "pass" if r.get("pass") else ("fail" if r.get("pass") is False else "observed")
    if r["id"] == "T10-ins": st = "fail"
    act = {k: v for k, v in r.items() if k not in ("id", "desc")}
    add(r["id"] + (f":{r.get('point')}" if r["id"] == "T04-03" else ""), "D03;D04", f"TZ=Europe/Amsterdam node --import ./{H}/register.mjs {H}/zone_cases.mjs", "Node 22.23.5", r.get("expected", "record"), json.dumps(act, ensure_ascii=False)[:300], st, 0, "AUD-001-E009")
for r in jl(f"{L}/E011-sync-cases.jsonl"):
    if r.get("summary"): continue
    add(r["id"], "D05", f"AUDIT_FAKE_SUPABASE=1 node --import ./{H}/register.mjs {H}/sync_cases.mjs", "Node 22.23.5 fake Supabase", json.dumps(r["expected"]), json.dumps(r["actual"]), "pass" if r["pass"] else "fail", 0, "AUD-001-E011")
for r in jl(f"{L}/E013-e2e.jsonl"):
    i = r["id"]
    if i in ("env",): continue
    if i == "T08-axe":
        add(f"T08-axe:{r['screen']}", "D10", f"node {H}/e2e.cjs", "Chromium 158 + axe-core 4.10.3", "0 violations", json.dumps(r["violations"])[:300], "pass" if not r["violations"] else "fail", 0, "AUD-001-E015"); continue
    if "pass" in r: st = "pass" if r["pass"] else "fail"
    elif i == "T07-10": st = "fail" if r["saysPaid"] else "pass"
    elif i in ("T07-05",): st = "fail"
    elif i == "T07-06": st = "fail" if not r["hasPromptLog"] else "pass"
    elif i == "T07-08": st = "fail" if r["acceptedWithoutCheck"] else "pass"
    elif i == "T07-11": st = "fail" if r["firstStartLost"] else "pass"
    elif i == "T07-13": st = "fail" if r["sessionLost"] else "pass"
    elif i == "T07-14": st = "pass" if "€" in r["hint"] else "fail"
    else: st = "observed"
    act = {k: v for k, v in r.items() if k not in ("t", "id", "desc")}
    ev = "AUD-001-E017" if i.startswith("T09") else ("AUD-001-E015" if i.startswith("T08") else ("AUD-001-E007" if i in ("T07-05", "T07-15") else "AUD-001-E013"))
    script = "e2e_receipt_evening.cjs" if i == "T07-15" else "e2e.cjs"
    add(i + (f"@{r.get('deviceTZ')}" if i == "T07-10" else ""), "D01-D13", f"node {H}/{script}", "Chromium 158, Playwright 1.63.0, local preview", r.get("expected", r.get("desc", "record")) if isinstance(r.get("expected", ""), str) else str(r.get("expected")), json.dumps(act, ensure_ascii=False)[:300], st, 0, ev)
for r in jl(f"{L}/E015-a11y.jsonl"):
    i = r["id"]
    if i == "T08-contrast": add(f"T08-contrast:{r['scheme']}:{r['route']}", "D10", f"node {H}/a11y.cjs", "Chromium 158 + axe-core", "0 contrast failures", f"{r['failingNodes']} nodes, min {r['minRatio']}", "pass" if not r["failingNodes"] else "fail", 0, "AUD-001-E015")
    elif i == "T08-kbd-02": add(i, "D10", f"node {H}/a11y.cjs", "Chromium 158", "visible focus on buttons", f"buttonsWithoutIndicator={r['buttonsWithoutIndicator']}", "pass" if r["buttonsWithoutIndicator"] == 0 else "fail", 0, "AUD-001-E015")
    elif i == "T08-motion": add(i, "D10", f"node {H}/a11y.cjs", "Chromium 158 reducedMotion=reduce", "no animation", f"{len(r['animating'])} animated", "fail" if r["animating"] else "pass", 0, "AUD-001-E015")
    elif i == "T08-zoom": add(i, "D10", f"node {H}/a11y.cjs", "Chromium 158", "zoom allowed", r["viewport"], "pass" if not r["zoomBlocked"] else "fail", 0, "AUD-001-E015")
add("T10-dist", "D08;D11", "see E016 log", "local dist/", "CSP present; no secrets", "no CSP; no secrets found", "fail", 0, "AUD-001-E016")
with open(f"{A}/evidence/test-log.csv", "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(["test_id", "domain", "target_baseline", "command_or_steps", "environment", "expected", "actual", "status", "exit_code", "evidence_id", "date"]); w.writerows(rows)
from collections import Counter
print(len(rows), Counter(r[7] for r in rows))
