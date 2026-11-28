# fake-supabase.mjs — modelled semantics and limitations (CP1)

Used only by `sync_cases.mjs` (AUD-001-E011, E025) to exercise the unmodified client modules
`src/services/storage/index.js`, `src/services/backend/sync.js`, `startSession.js`, `stopSession.js`.

## Modelled (what the fake does)

| supabase-js call used by the app | Fake behaviour | Basis |
| --- | --- | --- |
| `auth.getSession()` | Returns `{ data: { session } }` for the harness-selected user, or null | Shape used at `sync.js:19-23` |
| `from('profiles').upsert(row)` | Online: merges supplied columns into the user's row (insert if absent), like PostgREST `merge-duplicates` upsert on the primary key; rejects a row whose `id` ≠ current user (RLS-like) | `schema.sql` PK and policy |
| `from('sessions').upsert(row)` | Online: replaces the row keyed `(user_id, id)`; RLS-like owner check | `schema.sql` PK `(user_id, id)` |
| `select().eq().maybeSingle()` / `.order().limit()` | Returns the current user's profile / sessions sorted by id desc | `sync.js:114-117` |
| Network failure | Returns `{ data: null, error: { message } }` — **does not throw**, which is how supabase-js reports fetch failures | supabase-js postgrest-js behaviour |
| Latency | Per-call configurable delay; requests complete in delay order (used for S5) | — |
| `rpc('delete_user')` | Deletes the user's profile and sessions | `schema.sql:51-61` |

## Not modelled (limitations)

- Real network ordering, HTTP/2 multiplexing, retries inside supabase-js, token refresh,
  session expiry, rate limits, triggers, constraint errors, payload size limits.
- Real RLS/grant evaluation and the deployed schema (may differ from the repository).
- `auth.signOut()` network behaviour and multi-device session revocation.
- Whether the real service ever reorders two upserts from one client (S5 depends on this;
  the fake shows the client has no ordering/versioning guard, not that reordering happens).

## Consequence for findings

F003 and F009 (S4) are **confirmed as client-logic behaviour under these semantics**. Behaviour
against a real Supabase project is **unverified** until the disposable-project test in the
F003 acceptance criterion is run (ACCESS.md A03).
