# 0002 — Three-client Supabase pattern

- **Status:** Accepted
- **Date:** 2026-04-24

## Context

Supabase auth uses cookie-based sessions. In a Next.js App Router app, cookies need to be read/written from three different execution contexts, each with different APIs and constraints:

1. **Browser** — cookies via `document.cookie`, can be set anywhere, anytime.
2. **Server Component / Route Handler / Server Action** — cookies via Next's `cookies()`. *Read-only* in Server Components (Next throws if you try to write). *Writable* in Route Handlers and Server Actions.
3. **Middleware (`proxy.ts`)** — cookies via `NextRequest`/`NextResponse`. Writes must be attached to the outgoing response, not the request.

Using one client for all three contexts means either (a) it doesn't work in some contexts, or (b) it has lots of conditional logic.

## Decision

Three separate clients in `lib/supabase/`, each tailored to its context:

| File | Function | Context |
|---|---|---|
| `client.ts` | `createClient()` (sync, no args) | Client Components |
| `server.ts` | `createClient()` (async, awaits `cookies()`) | RSC / Route Handlers / Server Actions |
| `middleware.ts` | `updateSession(request)` | Used only by `proxy.ts` |

Server client wraps cookie-set in `try/catch` to silently no-op in read-only RSC contexts. The proxy client mutates the response cookies so the refreshed session gets back to the browser.

Always use `getUser()`, never `getSession()` — `getSession()` reads from a cookie the client could have set; `getUser()` re-validates against Supabase's auth server.

## Consequences

**Good:**

- Each client is small and obvious — no branching on context.
- The session-refresh contract is explicit: it happens in the proxy and only in the proxy.
- TypeScript and import-time errors catch most "wrong client in wrong place" mistakes.

**Bad / accepted trade-offs:**

- New contributors have to learn the three-client distinction.
- Easy to accidentally import the server client from a Client Component (Next will error at build, but not in editor).

## Alternatives considered

- **Single client with context detection** (`typeof window === 'undefined'` etc.) — Fragile, harder to reason about, fights TypeScript.
- **Use `getSession()` everywhere** — Faster (no network call) but **insecure**. The session cookie is client-writable; we'd be trusting unverified data.
- **Don't refresh sessions in middleware** — Means tokens expire mid-session and users get random logouts. Non-starter.

## References

- [Supabase Next.js auth helpers docs](https://supabase.com/docs/guides/auth/server-side/nextjs)
- [`@supabase/ssr` repo](https://github.com/supabase/auth-helpers)
- [Auth architecture doc](../architecture/auth.md)
