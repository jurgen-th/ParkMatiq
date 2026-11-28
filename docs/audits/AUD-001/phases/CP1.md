# CP1 — Correction pass after independent quality review — 2026-11-28 (UTC)

- Status: **complete — ready for independent re-review** (not independently approved).
- Starting HEAD = reviewed commit `05386492cea32a8477cb573675e1056de4837ec1`; baseline unchanged
  (`c49bdea…`); only `docs/audits/AUD-001/` changed. Original phase reports P00–P06 are unchanged
  history; this file supplements them.
- Full mapping of review items to corrections: [`reports/AUDIT-CORRECTION-RESPONSE.md`](../reports/AUDIT-CORRECTION-RESPONSE.md).

## Work

1. Harnesses made regression-grade: exit 0/1/2, assertions vs observations, stable IDs, no wall-clock
   expectations; tariff cases categorised (TZ, INVALID, OVERLAP, PARSE, LONG, ROUNDING/CAP observations);
   two-tab test captures tab A's session with a clock-only control; T07-14 split into 14a/14b.
2. New executed checks: reload recovery (T07-16), tariff snapshot immutability with positive control (T07-17),
   geolocation denial (T07-18), offline interruption (T07-19), keyboard-only start/stop (T07-20), 320 px reflow
   (T07-21), DST paid windows spanning the switch (T03-22..25), SW version transition (T11-01, E027),
   repeated load measurements with/without compression (E028).
3. Registers: overlay `evidence/harnesses/registers_cp1.py` applied by `build_registers.py` — new finding F023,
   evidence E023–E031, structured acceptance tests, per-release-type gate matrix, evidence classes,
   coverage 100 → 114 checks (splits/additions, none deleted; `cp1_change` column).
4. Counts corrected: permit 465 cases / 147 municipality pairs (exhaustive, defined); overlap sample
   103/2,008 points; inventory fixed to the defined 95-row snapshot.
5. Technical report regenerated from registers; partner DOCX/PPTX regenerated, rendered, inspected (VISUAL-QA CP1).

## Results

- Findings 23: High 4, Medium 12, Low 6, Informational 1; confirmed 18, probable 4, unverified 1.
- Coverage 114: verified 78, partial 22, blocked 14.
- CP1 test-log rows: 78 pass, 64 application assertion failures (all linked to findings), 29 observations,
  0 harness errors.
- Gates: demo 0 blocking (17 residual risks need acceptance); public 5; account 8; native 9; paid 16.

## Remaining limitations

Live Supabase (A03), native devices (A04), provider terms (A05), deployed site (A07), Safari/Firefox,
screen reader, Microsoft Office rendering, Node 24 parity, U2 (renamed chunks) — see ACCESS.md and
TECHNICAL-REPORT §7.

- Next exact action: independent re-review using `reports/HANDOFF.md` and `reports/AUDIT-CORRECTION-RESPONSE.md`.
