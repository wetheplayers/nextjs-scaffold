# Routing

Built on the Next.js 16 App Router. Two patterns matter: **route groups** for layout splits, and **`proxy.ts`** for cross-cutting request handling.

## Route groups

Folders wrapped in parentheses don't appear in the URL — they exist purely to scope a layout. This scaffold uses two:

```
app/
├── (auth)/         ← unauthenticated layout (centered card)
│   ├── layout.tsx
│   ├── login/page.tsx     →  /login
│   └── signup/page.tsx    →  /signup
├── (app)/          ← authenticated layout (header + auth guard)
│   ├── layout.tsx
│   └── dashboard/page.tsx →  /dashboard
└── auth/           ← real path: /auth/...
    ├── callback/route.ts
    └── signout/route.ts
```

URLs come out as `/login`, `/signup`, `/dashboard` — the `(auth)` and `(app)` segments are invisible.

**Why split them?** Different chrome (signed-out: centered card; signed-in: header with logout) and different rules (signed-in routes require an auth guard). Route groups let each layout enforce its own contract without a shared parent layout that has to handle both cases.

## The auth guard

[`app/(app)/layout.tsx`](../../app/(app)/layout.tsx) is the gate:

```ts
const supabase = await createClient()
const { data: { user } } = await supabase.auth.getUser()
if (!user) redirect('/login')
```

Anything inside `(app)/` is automatically protected — page authors don't repeat the check.

The `export const dynamic = 'force-dynamic'` is intentional: it stops Next from trying to statically render protected pages, which would defeat the guard.

## `proxy.ts` (the file formerly known as `middleware.ts`)

Next.js 16 renamed the middleware entrypoint from `middleware.ts` to `proxy.ts`, and the exported function from `middleware()` to `proxy()`. The behavior is identical. See [ADR 0005](../decisions/0005-proxy-not-middleware.md).

What this scaffold's proxy does:

```ts
export async function proxy(request: NextRequest) {
  return updateSession(request)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
```

The matcher excludes static assets and image optimization paths so we don't waste a Supabase round-trip on every PNG. Everything else hits `updateSession()`, which refreshes the auth cookie.

**Adding logic to the proxy** — extend `proxy()`, but call `updateSession()` first or its returned response gets discarded. Pattern:

```ts
export async function proxy(request: NextRequest) {
  const response = await updateSession(request)
  // additional logic that mutates `response` headers/cookies
  return response
}
```

## Route handlers vs Server Actions

This scaffold currently uses **Route Handlers** (`route.ts`) for the auth callback and signout — they're appropriate for non-form things like OAuth callbacks and POST-from-vanilla-`<form>`.

For form submissions in new features, prefer **Server Actions** (not yet shown in scaffold — see [stub guide](../guides/server-actions.md)).

## Related docs

- [Auth](auth.md) — what `updateSession()` actually does
- [ADR 0005 — proxy.ts naming](../decisions/0005-proxy-not-middleware.md)
