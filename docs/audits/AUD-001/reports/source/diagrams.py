#!/usr/bin/env python3
"""Writes reports/source/diagrams/diagrams.html (editable source of the Word report's
figures). Counts come from FINDINGS.csv and COVERAGE.csv. Rendered to PNG by
render_diagrams.cjs. Run from docs/audits/AUD-001."""
import csv, os
A = os.getcwd()
F = list(csv.DictReader(open(f"{A}/reports/FINDINGS.csv")))
COV = list(csv.DictReader(open(f"{A}/COVERAGE.csv")))
sev = {s: sum(f["severity"] == s for f in F) for s in ["High", "Medium", "Low", "Informational"]}
names = {"D01": "Journeys", "D02": "Architecture", "D03": "Money and time", "D04": "Zone data", "D05": "Sync", "D06": "Login", "D07": "Database", "D08": "Security", "D09": "Privacy", "D10": "Accessibility", "D11": "Offline", "D12": "Native app", "D13": "Speed", "D14": "Testing", "D15": "Operations", "D16": "Demo tooling"}
MAXTOT = max(sum(c["domain_id"] == d for c in COV) for d in names)
rows = ""
for d, n in names.items():
    v = [sum(c["domain_id"] == d and c["status"] == s for c in COV) for s in ("verified", "partial", "blocked")]
    tot = sum(v)
    seg = "".join(f'<span class="seg {k}" style="width:{x/MAXTOT*100:.2f}%">{x if x else ""}</span>' for k, x in zip(("v", "p", "b"), v))
    rows += f'<div class="crow"><span class="cl">{n}</span><span class="bar">{seg}</span></div>'
mx = max(sev.values())
bars = "".join(f'<div class="sb"><div class="sv">{n}</div><div class="sc {k[0].lower()}" style="height:{n/mx*220:.0f}px"></div><div class="sl">{k if k!="Informational" else "Info"}</div></div>' for k, n in sev.items())
REL = [("demo", "Informed closed demo"), ("public", "Public price/timing assistant (no accounts)"), ("account", "With accounts and sync"), ("native", "App-store apps"), ("paid", "Paid parking service")]
grows = ""
for r, n in REL:
    bl = [f["id"].replace("AUD-001-", "") for f in F if f[f"gate_{r}"].startswith("B")]
    rk = [f for f in F if f[f"gate_{r}"].startswith("R")]
    pill = '<span class="pill ok">Only with conditions</span>' if not bl else '<span class="pill no">Not ready</span>'
    grows += f'<div class="grow"><span class="gn">{n}</span>{pill}<span class="gb">{len(bl)} blocking finding{"" if len(bl) == 1 else "s"}<br><span class="gr">{len(rk)} other risks need explicit acceptance</span></span></div>'
html = f"""<!doctype html><html><head><meta charset="utf-8"><style>
body{{font-family:Carlito,Calibri,Arial,sans-serif;margin:0;background:#fff;color:#0B1F3A}}
.fig{{width:1100px;padding:30px;box-sizing:border-box;background:#fff}}
.row{{display:flex;align-items:center;gap:18px}}
.box{{border-radius:16px;padding:22px 26px;font-size:26px}}
.navy{{background:#002D72;color:#fff}} .light{{background:#EEF2F8}} .red{{background:#FBEAE8;border:3px dashed #B42318}} .green{{background:#E8F3EA}}
h3{{margin:0 0 8px;font-size:30px}} .small{{font-size:22px;color:#4A5B78}} .redt{{color:#B42318;font-weight:700}}
.arrow{{font-size:44px;color:#8A98B0}}
.step{{width:165px;text-align:center}} .circ{{width:110px;height:110px;border-radius:55px;background:#002D72;color:#F7D117;font-size:46px;font-weight:700;display:flex;align-items:center;justify-content:center;margin:0 auto 10px}}
.risk{{width:165px;min-height:170px;border-radius:14px;background:#FBEAE8;padding:10px;box-sizing:border-box;text-align:center;font-size:22px;font-weight:700}}
.risk .id{{display:block;color:#B42318;font-size:18px;margin-top:8px}}
.crow{{display:flex;align-items:center;margin:6px 0}} .cl{{width:220px;font-size:25px;text-align:right;padding-right:14px}}
.bar{{display:flex;width:780px}} .seg{{display:inline-block;height:36px;color:#fff;font-size:22px;font-weight:700;text-align:center;line-height:34px}}
.v{{background:#1E7B34}} .p{{background:#A15C07}} .b{{background:#B42318}}
.legend span{{display:inline-block;margin-right:28px;font-size:22px}} .legend i{{display:inline-block;width:20px;height:20px;margin-right:8px;vertical-align:-3px}}
.sb{{display:inline-block;width:200px;text-align:center;vertical-align:bottom;margin:0 20px}} .sv{{font-size:30px;font-weight:700}} .sc{{width:110px;margin:6px auto}} .sl{{font-size:24px}}
.grow{{display:flex;align-items:center;gap:22px;background:#EEF2F8;border-radius:14px;padding:16px 22px;margin:10px 0}} .gn{{width:330px;font-size:25px;font-weight:700}} .pill{{width:230px;text-align:center;border-radius:30px;padding:10px 0;color:#fff;font-size:22px;font-weight:700}} .ok{{background:#1E7B34}} .no{{background:#B42318}} .gb{{font-size:21px}} .gr{{color:#4A5B78;font-size:19px}}
.h{{background:#B42318}} .m{{background:#A15C07}} .l{{background:#4A5B78}} .i{{background:#8A98B0}}
</style></head><body>
<div class="fig" id="arch"><div class="row" style="align-items:stretch">
 <div class="box navy" style="width:380px"><h3>Driver's phone (the app)</h3><div>Screens, price engine, history<br><br>History stored on the phone first</div><br><div style="color:#F7D117">Prices: copy of RDW open data (2 Aug 2026), shipped inside the app</div></div>
 <div style="display:flex;flex-direction:column;justify-content:space-around"><span class="arrow">⟷</span><span class="arrow">⟷</span><span class="arrow">⟷</span><span class="arrow" style="color:#B42318">✕</span></div>
 <div style="display:flex;flex-direction:column;gap:18px;width:580px">
  <div class="box light"><h3>Accounts and sync (optional)</h3><div class="small">Supabase: login, copy of profile and sessions</div></div>
  <div class="box light"><h3>Map, address search, EV charge points</h3><div class="small">Esri map tiles · PDOK and Nominatim search · Open Charge Map</div></div>
  <div class="box red"><h3>Presentation version at /demo/</h3><div class="redt">Same web address: shares the phone's storage with the real app (F002, F006)</div></div>
  <div class="box red"><h3>Payment to municipality or licensed provider</h3><div class="redt">Not built — nothing is paid (F001)</div></div>
 </div></div></div>
<div class="fig" id="journey"><div class="row" style="justify-content:space-between">
 {''.join(f'<div class="step"><div class="circ">{i+1}</div><div style="font-size:24px;font-weight:700">{s}</div></div>' for i, s in enumerate(["Find spot", "See price", "Start", "Stop", "Receipt", "History"]))}
 </div><div class="row" style="justify-content:space-between;margin-top:18px">
 <div class="risk">Opening /demo/ on the same phone overwrites real data<span class="id">F002</span></div><div class="risk">"Free" may be a guess; permit in wrong city<span class="id">F005 · F003</span></div>
 <div class="risk">Offline use can revive or delete a session<span class="id">F004 · F011</span></div><div class="step"></div>
 <div class="risk">Looks like paid parking<span class="id">F001 · F024</span></div><div class="risk">Savings can be negative<span class="id">F010</span></div></div></div>
<div class="fig" id="coverage"><div class="legend"><span><i class="v"></i>Verified</span><span><i class="p"></i>Partial</span><span><i class="b"></i>Blocked (needs access)</span></div>{rows}</div>
<div class="fig" id="gates">{grows}</div>
<div class="fig" id="severity" style="width:1000px">{bars}</div>
</body></html>"""
os.makedirs(f"{A}/reports/source/diagrams", exist_ok=True)
open(f"{A}/reports/source/diagrams/diagrams.html", "w").write(html)
print("ok", sev)
