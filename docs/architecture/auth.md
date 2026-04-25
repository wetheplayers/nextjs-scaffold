# Auth Architecture

Auth is handled by Supabase Auth via the [`@supabase/ssr`](https://github.com/supabase/auth-helpers) package. There are **three Supabase clients**, each for a different execution context. Using the wrong one leaks sessions, breaks cookies, or silently fails.

## The three clients

| File | Used in | Why this one |
|---|---|---|
| [`lib/supabase/client.ts`](../../lib/supabase/client.ts) | Client Components, browser code | Reads/writes auth cookies via `document.cookie` |
| [`lib/supabase/server.ts`](../../lib/supabase/server.ts) | Server Components, Route Handlers, Server Actions | Reads/writes Next.js `cookies()` — handles read-only RSC context with try/catch |
| [`lib/supabase/middleware.ts`](../../lib/supabase/middleware.ts) | `proxy.ts` only | Mutates the outgoing `NextResponse` cookies so the refreshed session reaches the browser |

**Rule of thumb:** if you're inside a `'use client'` boundary, use `client.ts`. If you're in a Server Component / Route Handler / Server Action, use `server.ts`. The middleware client is internal to the proxy and you should never import it from feature code.

## Session refresh — the critical bit

Supabase access tokens are short-lived (default ~1 hour). Without refresh, every protected page eventually breaks. This scaffold refreshes on every request via `proxy.ts`:

```ts
// proxy.ts
export async function proxy(request: NextRequest) {
  return updateSession(request)
}
```

Inside [`updateSession`](../../lib/supabase/middleware.ts), the call to `supabase.auth.getUser()` is what triggers the refresh. **Do not move or remove that call** — there's a comment in the file warning about this. Without it, the refreshed cookie never gets attached to the response.

## `getUser()` vs `getSession()`

This scaffold always uses `getUser()`, never `getSession()`.

- `getSession()` reads the session from the cookie. The client could have written that cookie. Don't trust it.
- `getUser()` re-validates the session against Supabase's auth server. Slower (one network hop), but trustworthy.

For auth guards, always `getUser()` — and in Server Components / Server Actions, **prefer the memoized [`getCurrentUser()`](../../lib/supabase/get-current-user.ts) helper** over calling `supabase.auth.getUser()` directly. It wraps the call in React's `cache()` so the layout, page, and any descendant Server Component share one round-trip per request:

```ts
import { getCurrentUser } from '@/lib/supabase/get-current-user'

const user = await getCurrentUser() // memoized within this render
```

Server Actions also call `getCurrentUser()` for defense-in-depth — actions run in a separate request from the page render, so the cache there is single-use, but the import path stays consistent. See [`app/(app)/layout.tsx`](../../app/(app)/layout.tsx) and [`app/(app)/settings/actions.ts`](../../app/(app)/settings/actions.ts).

The browser-side `useUser` hook calls `supabase.auth.getUser()` directly because `cache()` is server-only.

## Auth flow: login

1. User submits [`components/auth/login-form.tsx`](../../components/auth/login-form.tsx).
2. Form calls `supabase.auth.signInWithPassword()` from the **browser client**.
3. Supabase sets the session cookie via `document.cookie`.
4. Form calls `router.refresh()` to re-render Server Components with the new auth state.
5. Next request — `proxy.ts` validates the cookie, `(app)/layout.tsx` lets the user through.

`router.refresh()` is essential — without it the user appears logged-out until they navigate.

## Auth flow: signup

[`components/auth/signup-form.tsx`](../../components/auth/signup-form.tsx) handles a Supabase quirk: when an email is already registered, `signUp()` returns success-without-error and an empty `data.user`. The form treats this case identically to a successful signup, showing the same generic "check your email" message either way.

This is a deliberate UX-vs-privacy trade-off in favor of privacy: branching on `data.user === null` would tell an attacker which emails are already registered. A user who tries to sign up with an already-registered email won't receive a new confirmation email and won't be told why — we accept that cost to avoid leaking account existence.

The confirmation email links to `/auth/callback?code=…&next=…`.

## Auth flow: callback

[`app/auth/callback/route.ts`](../../app/auth/callback/route.ts) handles email-confirmation links and OAuth returns:

1. Exchanges the `code` for a session via `exchangeCodeForSession()`.
2. Validates the `next` redirect target through `safeRedirectPath()` — this rejects:
   - Missing/empty values → `/dashboard`
   - Protocol-relative URLs (`//evil.com`) → `/dashboard`
   - Absolute URLs (`https://evil.com`) → `/dashboard`
   - Anything that doesn't start with `/` → `/dashboard`
3. Redirects to the validated path.

This is the **open-redirect mitigation** — without `safeRedirectPath`, an attacker could craft `/auth/callback?code=…&next=//evil.com` and turn your auth flow into a phishing vector. The Supabase Next.js docs originally suggested using `searchParams.get('next')` directly in `NextResponse.redirect(new URL(next, request.url))`, which silently follows protocol-relative and absolute URLs. This scaffold rejects anything that isn't a same-origin path.

## Auth flow: signout

[`app/auth/signout/route.ts`](../../app/auth/signout/route.ts) is a **POST-only** route handler. The button in [`components/auth/logout-button.tsx`](../../components/auth/logout-button.tsx) submits a real `<form method="POST">`.

POST is deliberate — a GET signout would be CSRF-vulnerable (any cross-site image with `src="/auth/signout"` would log users out).

## Adding a new protected route

Place it under `app/(app)/`. The layout guard takes care of redirecting unauthenticated users. See [adding-a-protected-page.md](../guides/adding-a-protected-page.md) for the worked example.

## Adding a new public route

Place it at the top level of `app/` or under a non-`(app)` route group. The proxy will still refresh sessions, but no guard runs.

## Related docs

- [Routing](routing.md) — how `proxy.ts` and route groups interact
- [ADR 0002 — Three-client Supabase](../decisions/0002-supabase-three-client.md)
