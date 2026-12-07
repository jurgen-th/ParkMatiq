# Handoff — AUD-001 edition 2 (2026-12-07 UTC)

For the independent quality review (ChatGPT) and the ParkMatiq partners.

## What this is
A full re-audit of ParkMatiq at `main` `0c905ef2b47b1adc27818d3e06517a774b5906a5`, overwriting edition 1 (baseline
`c49bdea`; recoverable at commit `22ad3d6`). Branch `audit/AUD-001-framework`; the branch was brought to the current
app state by merging main into it (merge commit `e9c2d73`, audit branch only).

## Deliverables
- Partner Word report: `reports/ParkMatiq-AUD-001-Partner-Report.docx` (10 pages)
- Partner PowerPoint: `reports/ParkMatiq-AUD-001-Partner-Briefing.pptx` (14 slides, notes)
- Technical report: `reports/TECHNICAL-REPORT.md`; registers `reports/FINDINGS.csv`, `REMEDIATION-BACKLOG.csv`,
  `REJECTED-AND-UNVERIFIED.csv`, `COVERAGE.csv`, `evidence/test-log.csv`

## Headline
26 findings (5 High, 14 Medium, 6 Low, 1 Informational); 124 checks (88 verified, 22 partial, 14 blocked).
New this edition: the presentation build published at `/demo/` shares storage with the real app on the same origin
and overwrote/deleted real data in a local reproduction (F002, High); developer tooling is publicly reachable and
production screens carry "demo" labels (F006); the privacy page names outdated providers (F015); the bookkeeping
CSV has no not-paid marker (part of F001); first-install offline relaunch has no price (part of F019).

## Points for the reviewer to challenge
1. F002 severity (High) and evidence class: storage damage shown on a local reproduction of the GitHub Pages layout,
   not on the live site; account upload shown only with the simulated backend; whether accounts are on live is U4.
2. T12-05 (blank first visit with the app installed) is an observation with an established cause, not an assertion.
3. Harness corrections during this edition: T07-20 focus matcher (false failure fixed), T07-14 controlled clock,
   T12-05 extended to capture the cause. See phases/P03.md.
4. D16 is an audit-plan extension beyond the 15 required domains (phases/P00.md).
5. Demo closed-release gate has no B items but 19 residual risks; conditions in TECHNICAL-REPORT §10.

## Open access needs (ACCESS.md)
A03 disposable Supabase; A04 devices; A05 provider terms; A07 live site/Actions variables (incl. U4); A08 Microsoft
Office rendering; A09 screen reader.

## Approvals
Independent review: **pending**. Remediation approval: **not requested**. Merge approval: **not requested**.
Nothing in the app was changed.

## Persistence
See the push result in CHECKPOINTS.md (E2-P06).
