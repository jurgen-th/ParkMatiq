#!/usr/bin/env python3
"""Builds evidence/inventory.csv. CP1: defined snapshot = all files tracked at the application
baseline c49bdea (81) + the audit framework files tracked at framework commit d271809 (14) = 95 rows.
Audit outputs created during AUD-001 (phases, findings, evidence, reports) are excluded: they are
audit artifacts, listed with hashes in reports/MANIFEST.csv, not application inventory.
Run from repo root: python3 -I docs/audits/AUD-001/evidence/harnesses/make_inventory.py"""
import csv, subprocess, sys
BASE = "c49bdea6589d56bb5939662ae4930303526c5da9"
files = subprocess.check_output(["git", "ls-tree", "-r", "--name-only", BASE], text=True).split()
FRAMEWORK = "d271809370873fade477edc4c30290f2f114da11"
fw = subprocess.check_output(["git", "ls-tree", "-r", "--name-only", FRAMEWORK, "docs/audits/AUD-001"], text=True).split()
def classify(p):
    if p.endswith(".geojson"): return ("generated/data sampled", "D03;D04;D13", "AUD-001-E008;AUD-001-E009;AUD-001-E017", "4.06 MB generated RDW snapshot; parsed fully by harness, schema/duplicate/overlap checks; geometry sampled, not visually verified street by street")
    if p == "package-lock.json": return ("generated/data sampled", "D08;D14", "AUD-001-E002;AUD-001-E005", "Lockfile: lifecycle scripts reviewed, installed with npm ci, scanned with npm audit; not line-reviewed")
    if p.endswith(".png"): return ("reviewed (binary asset)", "D10;D11", "AUD-001-E004;AUD-001-E016", "Icon asset; referenced by manifest; dimensions checked in build output")
    if p.startswith("src/") or p.startswith("supabase/") or p.startswith("scripts/") or p.startswith("public/"):
        dom = "D01-D15"
        return ("reviewed", dom, "AUD-001-E001", "Full static read at baseline")
    if p.startswith("docs/"): return ("reviewed", "D01;D02;D15", "AUD-001-E001;AUD-001-E021", "Documented claims compared with implementation")
    return ("reviewed", "D02;D08;D11;D12;D14;D15", "AUD-001-E001;AUD-001-E014;AUD-001-E016", "Configuration/build file read in full")
w = csv.writer(sys.stdout)
w.writerow(["path", "review_classification", "domain", "evidence", "reason", "snapshot"])
for p in files:
    w.writerow([p, *classify(p), "baseline c49bdea"])
for p in fw:
    w.writerow([p, "irrelevant (audit framework)", "n/a", "", "Audit framework added after baseline; not application code", "framework d271809"])
