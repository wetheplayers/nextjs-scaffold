# 0005 — `proxy.ts` over `middleware.ts`

- **Status:** Accepted
- **Date:** 2026-04-24

## Context

Next.js 15 and earlier called the cross-cutting request handler "middleware" — the entrypoint was `middleware.ts` exporting a function called `middleware`. Next.js 16 renamed this to **proxy** — the entrypoint is `proxy.ts` exporting `proxy`. The behavior is unchanged.

This rename is documented in Next 16's migration guide. Both names work in 16 (with a deprecation warning on `middleware`), but only `proxy.ts` will work in 17+.

For a scaffold targeting Next 16+, we needed to pick one.

## Decision

Use `proxy.ts` and the `proxy` export name. Adopt the new convention from day one.

```ts
// proxy.ts
import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function proxy(request: NextRequest) {
  return updateSession(request)
}
```

Note: the *file* is `proxy.ts`, but the helper inside `lib/supabase/middleware.ts` keeps the older name because that's what `@supabase/ssr`'s docs and examples use. Renaming the helper would only make our code diverge from upstream patterns without functional benefit.

## Consequences

**Good:**

- Forward-compatible with Next 17+.
- No deprecation warnings on `next dev` / `next build`.
- Clear signal to readers that this scaffold is targeting current Next.

**Bad / accepted trade-offs:**

- Searches for "Next.js middleware" in tutorials and Stack Overflow won't immediately match `proxy.ts`.
- Confusing the first time you see it — "proxy" is overloaded (HTTP proxy, JS Proxy, etc.).
- The internal helper is still called `updateSession` and lives in `lib/supabase/middleware.ts` — slight naming inconsistency.

## Alternatives considered

- **Stick with `middleware.ts`** — Works in Next 16 but issues deprecation warnings, and will break in Next 17.
- **Rename the internal helper too** (`lib/supabase/middleware.ts` → `lib/supabase/proxy.ts`) — Considered, but `@supabase/ssr` examples all use the "middleware" terminology. Aligning with upstream beats internal consistency.

## References

- Next.js 16 migration notes (proxy rename)
- [Routing doc](../architecture/routing.md)
