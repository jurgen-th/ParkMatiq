# Evidence, classification and checkpoints

## Execution rules

1. Verify repository remote, branch, baseline, clean/dirty status and applicable
   instructions before work. Preserve unrelated changes. If tracked application
   files differ from the baseline, stop that investigation and record the drift;
   do not silently audit mixed versions.
2. Inventory the code, configuration, scripts, tests and integrations. Create a
   local-only test plan with exact targets and expected outcomes before execution.
   Review package lifecycle scripts before installing dependencies.
3. Use static review plus targeted executable checks where possible. Keep audit
   harnesses under `evidence/harnesses/`; do not introduce app changes.
   Existing commands are candidates, not proof that they work.
4. Every claim links to a baseline file/line or evidence ID. Record command,
   working directory, date, runtime/tool versions, environment, synthetic fixture,
   expected/actual result and exit status. Distinguish observed facts, inferences,
   hypotheses and externally dependent claims.
5. Reproduce important findings, check intended behavior and attempt to disprove
   them. Deduplicate related symptoms; retain affected-domain links.
6. After each phase, update all registers and save a checkpoint before continuing.
   Never mark an unexecuted, skipped or blocked check as passing.

## Finding classification

Stable IDs: AUD-001-F001 onward. Evidence: AUD-001-E001 onward.
Confidence: confirmed / probable / unverified. Severity and confidence are separate.

| Severity | Meaning |
| --- | --- |
| Critical | Credible immediate severe exposure, such as broad unauthorized access or uncontrolled financial impact. |
| High | Material security, privacy, pricing or core-flow failure with a realistic trigger. |
| Medium | Significant limited-impact failure, reliability gap or maintainability risk. |
| Low | Small localized impact or low-risk deficiency. |
| Informational | Improvement or documented constraint without demonstrated defect. |

Justify severity with impact, likelihood, prerequisites, affected users/data and
scope. Do not use tool severity alone. Separate release blockers from severity
and state the reasoning. Record false positives and rejected hypotheses with reasons.
Do not claim legal, penetration-test or production certification.

## Phase sequence and exit gates

| Phase | Work | Required checkpoint artifacts |
| --- | --- | --- |
| P00 | Preflight, baseline, inventory, access and safe test plan | phases/P00.md, ACCESS.md, inventory, baseline and exact commands in STATE |
| P01 | Product/architecture map and threat/data-flow model | phases/P01.md, diagrams, D01-D02 mapping, trust boundaries and domain test plan |
| P02 | Static review across all 15 domains | phases/P02.md, coverage per check, candidate findings with code evidence |
| P03 | Safe validation and reproduction | phases/P03.md, test execution log, harnesses/evidence, confirmed/rejected candidates and explicit blocked checks |
| P04 | Synthesis, prioritized remediation proposals and release gates | phases/P04.md, technical report, finding register, remediation backlog and conditional readiness assessment |
| P05 | Partner DOCX/PPTX production and visual verification | phases/P05.md, reports and editable sources, rendered previews, accessibility/consistency checks |
| P06 | Completeness/self-check and handoff for independent review | phases/P06.md, completed REVIEW-CHECKLIST, manifest, unresolved blockers, final resume/handoff summary |

Phases can finish with documented blockers, but affected domains remain partial
or blocked. Audit completion requires P06; complete-with-limitations is distinct
from fully verified. A blocked DOCX/PPTX generation or preview leaves deliverables
incomplete. Independent quality review remains pending after Claude finishes.

## Persisted state protocol

STATE.json is the resume entry point. At each checkpoint update phase statuses,
current task, completed and next actions, evidence/finding counters, baseline,
blockers and artifact paths. Append date, phase, work, checks, unresolved items,
changed files and exact next action to CHECKPOINTS.md. Save intermediate progress
before context compaction, interruptions or lengthy work; checkpoints are not
limited to phase boundaries.

On resume, reread README, STATE, latest checkpoints and relevant evidence;
verify git status and baseline, reconcile incomplete writes, then continue the
next unfinished task. Never restart completed work merely because context was lost.
Commit only audit-folder changes when Git is available; commit each completed
phase with a descriptive message. A commit is not a substitute for a checkpoint.
If commit/push access is unavailable, preserve local files and report the exact
blocker; never claim work is on GitHub until verified there.
