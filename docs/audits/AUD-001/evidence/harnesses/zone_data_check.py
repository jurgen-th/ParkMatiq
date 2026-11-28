#!/usr/bin/env python3
"""T04: structural checks of the bundled RDW zone snapshot (read-only).
Usage: python3 -I zone_data_check.py <path-to-nl-parking-zones.geojson>"""
import json, sys, collections
d = json.load(open(sys.argv[1], encoding="utf-8"))
F = d["features"]; S = d["schedules"]
out = {}
out["metadata"] = d.get("metadata")
out["features"] = len(F)
out["schedules"] = len(S)
out["geometry_types"] = dict(collections.Counter(f["geometry"]["type"] for f in F))
out["unknown_tariff_features"] = sum(1 for f in F if f["properties"]["sched"] is None)
out["priced_features"] = sum(1 for f in F if f["properties"]["sched"] is not None)
out["municipalities"] = len({f["properties"]["municipality"] for f in F})
mun_unknown = collections.Counter(f["properties"]["municipality"] for f in F if f["properties"]["sched"] is None)
mun_priced = collections.Counter(f["properties"]["municipality"] for f in F if f["properties"]["sched"] is not None)
out["municipalities_all_unknown"] = sorted(m for m in mun_unknown if m not in mun_priced)
out["features_with_dayCap"] = sum(1 for f in F if f["properties"].get("dayCap"))
# schedule validity
bad = []
for k, ws in S.items():
    for w in ws:
        d0, s0, e0, r = w
        if not (0 <= d0 <= 6 and 0 <= s0 < e0 <= 1440 and r > 0): bad.append((k, w))
    # overlapping windows same day
    by = collections.defaultdict(list)
    for d0, s0, e0, r in ws: by[d0].append((s0, e0, r))
    for d0, lst in by.items():
        lst.sort()
        for a, b in zip(lst, lst[1:]):
            if b[0] < a[1]: bad.append((k, "overlap", d0, a, b))
out["invalid_or_overlapping_windows"] = len(bad)
out["invalid_examples"] = bad[:5]
rates = [w[3] for ws in S.values() for w in ws]
out["rate_min_max"] = [min(rates), max(rates)]
out["rates_with_more_than_2_decimals"] = sum(1 for r in rates if round(r, 2) != r)
# areaid reuse across municipalities (permit/identity risk)
by_aid = collections.defaultdict(set)
for f in F:
    p = f["properties"]; by_aid[p["areaid"]].add(p["municipality"])
reused = {a: m for a, m in by_aid.items() if len(m) > 1}
out["areaids_total"] = len(by_aid)
out["areaids_reused_across_municipalities"] = len(reused)
top = sorted(reused.items(), key=lambda kv: -len(kv[1]))[:5]
out["most_reused_examples"] = [(a, len(m)) for a, m in top]
# empty / suspicious descriptions with markup-like chars
out["desc_with_lt_or_amp"] = sum(1 for f in F if any(c in (f["properties"]["desc"] or "") for c in "<&>"))
out["desc_with_script_like"] = sum(1 for f in F if "<script" in (f["properties"]["desc"] or "").lower())
# ring closure and degenerate rings
def rings(g):
    if g["type"] == "Polygon": return g["coordinates"]
    return [r for p in g["coordinates"] for r in p]
open_rings = sum(1 for f in F for r in rings(f["geometry"]) if r[0] != r[-1])
short_rings = sum(1 for f in F for r in rings(f["geometry"]) if len(r) < 4)
out["open_rings"] = open_rings; out["rings_lt_4_points"] = short_rings
lons = [c[0] for f in F for r in rings(f["geometry"]) for c in r]
lats = [c[1] for f in F for r in rings(f["geometry"]) for c in r]
out["bbox"] = [min(lons), min(lats), max(lons), max(lats)]
out["coords_outside_NL_box"] = sum(1 for x, y in zip(lons, lats) if not (3.2 <= x <= 7.3 and 50.7 <= y <= 53.6))
out["holes_features"] = sum(1 for f in F if (f["geometry"]["type"] == "Polygon" and len(f["geometry"]["coordinates"]) > 1) or (f["geometry"]["type"] == "MultiPolygon" and any(len(p) > 1 for p in f["geometry"]["coordinates"])))
print(json.dumps(out, indent=1, ensure_ascii=False))
