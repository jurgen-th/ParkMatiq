#!/usr/bin/env python3
"""Writes reports/MANIFEST.csv: SHA-256 of every audit output (excluding the manifest itself).
Run from docs/audits/AUD-001 as the last step before committing."""
import csv, glob, hashlib, os
BASE = "0c905ef2b47b1adc27818d3e06517a774b5906a5"; DATE = "2026-12-07"
def purpose(p):
    if p.endswith(".docx"): return "Partner Word report (editable)"
    if p.endswith(".pptx"): return "Partner PowerPoint briefing (editable)"
    if p.startswith("reports/previews/"): return "Rendered preview for visual QA"
    if p.startswith("reports/source/"): return "Editable source asset for partner deliverables"
    if p.startswith("reports/"): return "Technical deliverable"
    if p.startswith("findings/"): return "Finding record"
    if p.startswith("evidence/harnesses/"): return "Audit-only harness"
    if p.startswith("evidence/logs/"): return "Raw sanitized evidence log"
    if p.startswith("evidence/"): return "Evidence record/register"
    if p.startswith("phases/"): return "Phase report"
    return "Audit framework/state"
rows = []
for p in sorted(glob.glob("**/*", recursive=True)):
    if os.path.isdir(p) or p == "reports/MANIFEST.csv" or "__pycache__" in p: continue
    h = hashlib.sha256(open(p, "rb").read()).hexdigest()
    rows.append([f"docs/audits/AUD-001/{p}", purpose(p), f"AUD-001 edition 2 {DATE}", BASE, h])
with open("reports/MANIFEST.csv", "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(["output_path", "purpose", "version_date", "baseline", "sha256"]); w.writerows(rows)
print(len(rows), "entries")
