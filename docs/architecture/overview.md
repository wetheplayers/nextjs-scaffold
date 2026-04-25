# Architecture Overview

A minimal Next.js 16 + Supabase scaffold. The goal is a working auth-gated app skeleton with strict typing, validated env, and a quality gate — nothing more.

## High-level shape

```
Browser ──► proxy.ts (Next.js proxy / "middleware")
              │  refreshes Supabase session on every request
              ▼
          app/ router
            ├── (auth)/      ← unauthenticated layout (login, signup)
            ├── (app)/       ← protected layout (auth guard via getUser())
            ├── auth/        ← OAuth/email-confirm callback + signout
            ├── error.tsx    ← global error boundary
            └── not-found.tsx
              │
              ▼
          components/
            ├── ui/          ← shadcn (Base Nova) primitives over @base-ui/react
            └── auth/        ← LoginForm, SignupForm, LogoutButton
              │
              ▼
          lib/
            ├── supabase/    ← client / server / middleware
            ├── env/         ← Zod-validated env (client.ts + server.ts; server-only boundary)
            └── utils.ts     ← cn()
```

## Layers

**Edge layer — `proxy.ts`.** Calls `updateSession()` for every request that isn't a static asset. This refreshes the Supabase session cookie *before* any Server Component runs. Session refresh must happen here, not deeper, because Server Components can't write cookies.

**Routing layer — `app/`.** Uses [route groups](routing.md) to split unauthenticated and authenticated layouts. The `(app)` layout is the auth guard — no page inside it renders without a verified user.

**Component layer — `components/`.** UI primitives (`ui/`) are thin wrappers over `@base-ui/react`. Feature components (`auth/`) are client components when they need form state, otherwise stay as Server Components by default.

**Library layer — `lib/`.** Pure functions and clients. No React. Three Supabase clients ([why](../decisions/0002-supabase-three-client.md)) plus a `getCurrentUser()` helper that wraps `supabase.auth.getUser()` in React's `cache()` for per-request memoization, a Zod-validated env module split into `lib/env/client.ts` and `lib/env/server.ts` ([why](../decisions/0006-server-only-env-boundary.md)), and a `cn()` helper.

## Data flow: a protected page render

1. Browser requests `/dashboard`.
2. `proxy.ts` runs, calls `updateSession(request)` which calls `supabase.auth.getUser()` → refreshes the session cookie if expired.
3. Next.js routes the request to `app/(app)/layout.tsx`.
4. The layout calls `getUser()` again on the server — if no user, `redirect('/login')`.
5. `app/(app)/dashboard/page.tsx` renders as a Server Component with the verified user available.

The double `getUser()` (once in proxy, once in layout) is intentional: the proxy refreshes the cookie, the layout enforces the guard. They're cheap because the second call hits Supabase's in-memory cache.

## What this scaffold deliberately does *not* include

- Database schema, migrations, or RLS policies — see [`lib/types/database.ts`](../../lib/types/database.ts) (stub) and run `pnpm db:types` against your linked project.
- A specific state-management library — React Server Components handle most read state; reach for client state only when needed.
- Email templates or password-reset flows — Supabase handles these, but UX wiring is project-specific.
- A component library beyond auth + a handful of `ui/` primitives.

## Related docs

- [Auth architecture](auth.md) — how the three Supabase clients fit together
- [Routing](routing.md) — route groups and `proxy.ts`
- [Tech stack](../reference/tech-stack.md) — pinned versions
- ADRs: [Next 16](../decisions/0001-nextjs-16.md), [three-client Supabase](../decisions/0002-supabase-three-client.md)
