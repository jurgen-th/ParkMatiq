# Scope and required coverage

Audit the full tracked application and supporting configuration at the recorded
baseline. Inventory every tracked file and classify it as reviewed, generated/data
sampled, irrelevant with reason, or blocked. Inspect actual code and behavior;
documentation alone is not evidence of implementation.

| ID | Domain | Required questions and scenarios |
| --- | --- | --- |
| D01 | Product and user journeys | Registration, guest mode, login/reset, onboarding, start/stop, history/insights, receipts, settings/export/deletion; distinguish demo, implemented and externally integrated behavior. |
| D02 | Architecture and maintainability | Feature/service boundaries, coupling, duplicate logic, state ownership, async errors, dead code and extension seams; compare documented architecture with code. |
| D03 | Parking and money correctness | Known/free/unknown tariffs, rounding, minute boundaries, day caps, user caps, permits, overlapping windows, cross-midnight/day/week/year, Europe/Amsterdam DST, holiday/event limitations, snapshot immutability, invalid inputs, timer recovery and duplicate starts/stops. |
| D04 | Zones and external data | RDW provenance/refresh, GeoJSON correctness, boundary and missing-location cases, unknown prices, stale feeds, map/geocoding/EV failures, quota and license constraints, savings/insight claims and comparable periods. |
| D05 | Persistence and synchronization | Local storage schema/corruption/quota, offline writes, retries, conflict resolution, multi-tab/device concurrency, account switching/logout, guest migration, deletion propagation and recovery from partial failures. |
| D06 | Authentication and authorization | Session lifecycle, reset flows, route/data access, account enumeration, session expiry; verify server-side authorization separately from client controls. |
| D07 | Supabase and database | Schema/migrations/functions, RLS for every operation and table, cross-user isolation, constraints/indexes, delete cascades, service-role isolation, deployed-vs-repository drift where authorized access exists. |
| D08 | Application security | Threat model and trust boundaries, injection/XSS, unsafe HTML/URLs, client storage exposure, dependencies, supply chain, config/headers/CSP, abuse and third-party credentials. Do not publish secrets or exploit recipes for live targets. |
| D09 | Privacy and retention | Plates, location, accounts and analytics; collection/purpose/consent/minimization, third-party sharing, retention, export and deletion. Flag legal questions for qualified review; do not certify compliance. |
| D10 | UX and accessibility | Mobile layouts, keyboard/focus, screen readers, contrast, labels, error/loading/empty states, Dutch copy, reduced motion and WCAG 2.2 AA checks; separate automated from manual evidence. |
| D11 | PWA and offline behavior | Install/update lifecycle, cache invalidation, offline assets/data, stale state, reconnect, service-worker version changes, interrupted sessions and browser support. |
| D12 | Native and device behavior | Capacitor configuration, Android/iOS build prerequisites, permissions, geolocation accuracy/denial, notifications/reminders, foreground/background limits and drive detection; never infer native success from a browser test. |
| D13 | Performance and scalability | Bundle/asset size, zone parsing/map interaction, render/memory behavior, low-end/mobile/network conditions, sync/query volume, growth assumptions; reproducible measurements and explicit budgets. |
| D14 | Testing and engineering quality | Discover/run existing checks safely, identify missing test coverage, reproducibility, dependency/runtime compatibility, error paths; isolate audit harnesses without changing app code. |
| D15 | Delivery, operations and commercial readiness | CI/CD, environments, config management, observability, backup/restore evidence, incident handling, deployment/rollback process, provider/payment dependencies and ownership. Assess release gates against evidence, not a successful build alone. |

The README already describes provider/payment, holiday tariff, EV occupancy and
background execution limitations. Treat them as scope inputs to verify and assess,
not automatically as newly discovered defects. Mark absent features explicitly.
Add discovered subsystems to coverage; do not silently remove any domain.

## Safety and change boundaries

Audit and document only. Do not fix or refactor app code, change dependencies,
lockfiles, workflows, schemas, permissions, production settings or native projects.
Do not merge, deploy, create a new repository, send messages, open issues or PRs.
Use disposable local environments and synthetic data. Do not apply migrations,
exercise deletion, send emails/notifications or create paid sessions against live
services. Live/production testing requires explicit scoped authorization; until
then record the dependency and continue independent local work.
