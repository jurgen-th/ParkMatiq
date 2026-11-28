# Access and execution prerequisites

Setup verified GitHub read/write access for the connected account to
`jurgen-th/ParkMatiq`. Claude Code's own GitHub credentials and push access
have not been verified. Local shell clone during setup failed with
`getaddrinfo() thread failed to start`; setup uses the GitHub connector instead.
This is a setup environment limitation, not evidence of an application problem.

No backend, production, mobile-device or external-provider access was requested
or tested. No audit commands have been run. Never place credentials here.

| ID | Required access/tool | Current status | Affected checks | Safe alternative / next action |
| --- | --- | --- | --- | --- |
| A01 | Claude checkout and branch write access | Unverified | Persistence and GitHub delivery | Verify remote/ref and credentials in P00; retain local checkpoints if push blocked |
| A02 | Local runtime/package install/test/browser tools | Unverified | Build and executable checks | Inspect actual versions/scripts; follow existing Node 24 CI baseline |
| A03 | Disposable Supabase project and synthetic accounts | Not supplied | Live RLS, auth, sync and deletion verification | Static schema review; mark unexecuted live checks blocked |
| A04 | Android/iOS toolchain and test devices | Not supplied | Native builds/background/permissions | Static config review; explicitly bound browser-only conclusions |
| A05 | External provider test access and contracts | Not supplied | Payments, tariff freshness, EV live status | Inspect repository integration seams and documented provider gaps |
| A06 | DOCX/PPTX authoring and render tools | Unverified | Partner deliverables and visual QA | Verify early in P00; record exact missing capability if unavailable |

For each discovered blocker add: ID, check IDs, needed capability, sanitized
error, requested owner action, workaround, residual uncertainty and status.
Ask for essential access only when independent work cannot proceed.
