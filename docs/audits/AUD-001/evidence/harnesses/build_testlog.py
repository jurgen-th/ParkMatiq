#!/usr/bin/env python3
"""Builds evidence/test-log.csv from raw harness logs (run from repo root).
CP1: rows carry `run` = original | CP1. Original rows are kept as history (T07-14 relabelled
T07-14a/T07-14b); CP1 rows come from evidence/logs/cp1 with exit codes recorded per run.
Status values: pass | fail (application assertion failure) | observed (no assertion) |
harness-error."""
import csv, json, os
A = "docs/audits/AUD-001"; L = f"{A}/evidence/logs"; BASE = "c49bdea"
H = "docs/audits/AUD-001/evidence/harnesses"
rows = []
RUN = 'original'
def add(tid, dom, cmd, env, exp, act, status, code, ev):
    rows.append([tid, dom, f"local checkout @ {BASE}", cmd, env, exp, act, status, code, ev, "2026-11-28", RUN])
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
    if i == "T07-14": i = "T07-14a" if "previous online" in r.get("desc", "") else "T07-14b"
    add(i + (f"@{r.get('deviceTZ')}" if i == "T07-10" else ""), "D01-D13", f"node {H}/{script}", "Chromium 158, Playwright 1.63.0, local preview", r.get("expected", r.get("desc", "record")) if isinstance(r.get("expected", ""), str) else str(r.get("expected")), json.dumps(act, ensure_ascii=False)[:300], st, 0, ev)
for r in jl(f"{L}/E015-a11y.jsonl"):
    i = r["id"]
    if i == "T08-contrast": add(f"T08-contrast:{r['scheme']}:{r['route']}", "D10", f"node {H}/a11y.cjs", "Chromium 158 + axe-core", "0 contrast failures", f"{r['failingNodes']} nodes, min {r['minRatio']}", "pass" if not r["failingNodes"] else "fail", 0, "AUD-001-E015")
    elif i == "T08-kbd-02": add(i, "D10", f"node {H}/a11y.cjs", "Chromium 158", "visible focus on buttons", f"buttonsWithoutIndicator={r['buttonsWithoutIndicator']}", "pass" if r["buttonsWithoutIndicator"] == 0 else "fail", 0, "AUD-001-E015")
    elif i == "T08-motion": add(i, "D10", f"node {H}/a11y.cjs", "Chromium 158 reducedMotion=reduce", "no animation", f"{len(r['animating'])} animated", "fail" if r["animating"] else "pass", 0, "AUD-001-E015")
    elif i == "T08-zoom": add(i, "D10", f"node {H}/a11y.cjs", "Chromium 158", "zoom allowed", r["viewport"], "pass" if not r["zoomBlocked"] else "fail", 0, "AUD-001-E015")
add("T10-dist", "D08;D11", "see E016 log", "local dist/", "CSP present; no secrets", "no CSP; no secrets found", "fail", 0, "AUD-001-E016")
# ── CP1 runs ────────────────────────────────────────────────────────────────
RUN = 'CP1'; C = f"{L}/cp1"
def cp1(path, dom, cmd, env, ev, code):
    for r in jl(path):
        if r.get("summary") or r.get("id") in ("env",): continue
        if "harnessError" in r or r.get("kind") in ("harness-error", "precondition-failed"):
            add(r.get("id", "harness"), dom, cmd, env, "no harness error", json.dumps(r)[:300], "harness-error", 2, ev); continue
        st = "observed" if r.get("kind") == "observe" else ("pass" if r.get("pass") else "fail")
        act = r.get("actual", {k: v for k, v in r.items() if k not in ("t", "id", "desc", "kind", "expected", "pass", "tz")})
        sfx = f"@{r['tz']}" if r.get("tz") and r["id"].startswith("T03") else f":{r['point']}" if r["id"] == "T04-03" else f":{r['server']}#{r['run']}" if r["id"] == "T09-03" else f":{r['server']}" if r["id"] == "T09-03-summary" else ""
        add(r["id"] + sfx, dom, cmd, env, json.dumps(r.get("expected", "observation"), ensure_ascii=False)[:200], json.dumps(act, ensure_ascii=False)[:300], st, code, ev)
for tz in ("Europe-Amsterdam", "UTC", "America-New_York"):
    cp1(f"{C}/E023-tariff-{tz}.jsonl", "D03", f"TZ={tz.replace('-', '/', 1)} node --import ./{H}/register.mjs {H}/tariff_cases.mjs", f"Node 22.23.5 TZ={tz}", "AUD-001-E023", 1)
cp1(f"{C}/E024-zone-cases.jsonl", "D03;D04", f"TZ=Europe/Amsterdam node --import ./{H}/register.mjs {H}/zone_cases.mjs", "Node 22.23.5", "AUD-001-E024", 1)
cp1(f"{C}/E025-sync-cases.jsonl", "D05", f"AUDIT_FAKE_SUPABASE=1 node --import ./{H}/register.mjs {H}/sync_cases.mjs", "Node 22.23.5 fake Supabase", "AUD-001-E025", 1)
cp1(f"{C}/E026-e2e.jsonl", "D01-D13", f"node {H}/e2e.cjs", "Chromium 158, Playwright 1.63.0, local preview", "AUD-001-E026", 1)
cp1(f"{C}/E027-sw-update.jsonl", "D11", f"node {H}/sw_update.cjs", "Chromium 158, local switchable server", "AUD-001-E027", 0)
cp1(f"{C}/E028-perf.jsonl", "D13", f"node {H}/perf.cjs <logdir> 5", "Chromium 158, CPU 4x, 1.6 Mbps/150 ms", "AUD-001-E028", 0)
cp1(f"{C}/E029-a11y.jsonl", "D10", f"node {H}/a11y.cjs", "Chromium 158 + axe-core 4.10.3", "AUD-001-E029", 1)
cp1(f"{C}/E030-receipt-evening.jsonl", "D03", f"node {H}/e2e_receipt_evening.cjs", "Chromium 158", "AUD-001-E030", 1)
with open(f"{A}/evidence/test-log.csv", "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(["test_id", "domain", "target_baseline", "command_or_steps", "environment", "expected", "actual", "status", "exit_code", "evidence_id", "date", "run"]); w.writerows(rows)
from collections import Counter
print(len(rows), Counter((r[11], r[7]) for r in rows))
import collections
ids = collections.Counter((r[0], r[11]) for r in rows); print('duplicate ids', [k for k, v in ids.items() if v > 1])
