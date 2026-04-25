# 0006 — server-only boundary for server env vars

- **Status:** Accepted
- **Date:** 2026-04-25

## Context

`lib/env.ts` (now deleted) exported both `clientEnv` and `serverEnv` from a single file. Both Zod parses ran unconditionally at module load. The only barrier preventing server secrets from reaching the browser was the fact that Next.js doesn't inline non-`NEXT_PUBLIC_` env vars into client bundles — meaning a server secret would be `undefined` in the browser rather than its real value, but Zod would still throw at module load *in the browser*, producing an opaque error rather than a build-time warning.

More critically: if someone adds a real secret (e.g. `SUPABASE_SERVICE_ROLE_KEY`) to the server schema and a Client Component imports the module — directly or transitively — the secret is present in Node.js during the Next.js build, which means it could be serialized into the client bundle before Next.js's stripping step runs. The single-file layout offered no structural guarantee against this.

## Decision

Split env validation into two files:

- `lib/env/client.ts` — `NEXT_PUBLIC_*` vars only. No guard needed; these are intentionally public.
- `lib/env/server.ts` — server secrets. First line: `import 'server-only'`.

The `server-only` package uses Next.js's package `exports` conditions (`react-server` condition) to throw at module resolution time when the file is included in a client bundle. This turns a latent runtime failure into a build-time error — the same guarantee already provided by `lib/supabase/server.ts`.

## Consequences

**Good:**

- Importing `serverEnv` from a Client Component is now a build error, not a runtime surprise.
- The distinction between "safe to import anywhere" and "server-only" is structurally enforced, not just documented.
- Adding new server secrets to `lib/env/server.ts` is automatically protected without any extra work.

**Bad / accepted trade-offs:**

- Two files instead of one — a minor navigation cost.
- Vitest doesn't set the `react-server` condition, so tests must alias `server-only` to a no-op stub (`tests/__mocks__/server-only.ts`). This is a one-time setup cost and is standard practice.

## Alternatives considered

- **Single-file export with runtime-only checks** — the previous state. Relies on Next.js's env-stripping behavior; provides no build-time error if someone imports the wrong module from a Client Component. Stale as soon as a real secret is added.
- **Scattered `process.env` access** — no central validation, no fail-fast behavior. Silent `undefined` bugs in production are the failure mode. Rejected for the same reason `lib/env.ts` was created in the first place.
