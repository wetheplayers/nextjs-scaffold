# Environment Variables

Env vars are validated at module load time using Zod. If a required variable is missing or malformed, the app fails fast on import — no silent runtime errors.

## Two files, two boundaries

```
lib/env/
  client.ts   ← NEXT_PUBLIC_* vars; safe to import from anywhere
  server.ts   ← server secrets; import 'server-only' blocks client bundle inclusion
```

- **`lib/env/client.ts`** exports `clientEnv` with only `NEXT_PUBLIC_*` vars. Safe to import from Server Components, Client Components, Route Handlers, and middleware.
- **`lib/env/server.ts`** exports `serverEnv` with server-only secrets. The first line is `import 'server-only'` — importing this from a Client Component is a **build-time error**, not a runtime one.

## How the boundary is enforced

`import 'server-only'` at the top of `lib/env/server.ts` uses Next.js's package `exports` conditions to throw at module resolution time when the file is included in a client bundle. This means you get a clear build error rather than the silent runtime failure that would occur if a server secret were bundled into the browser. See [ADR 0006](../decisions/0006-server-only-env-boundary.md) for the rationale.

## Variables

### `NEXT_PUBLIC_SUPABASE_URL`
- **Where:** `clientEnv.NEXT_PUBLIC_SUPABASE_URL` (import from `@/lib/env/client`)
- **Format:** A full URL (validated via `z.string().url()`)
- **Source:** Supabase Dashboard → Settings → API → Project URL
- **Example:** `https://abcdefghij.supabase.co`

### `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **Where:** `clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY` (import from `@/lib/env/client`)
- **Format:** Non-empty string
- **Source:** Supabase Dashboard → Settings → API → Project API keys → `anon` `public`
- **Notes:** This key is *intended* to be public. Real security comes from Row Level Security (RLS) on your tables.

### `NEXT_PUBLIC_SITE_URL` *(optional in dev, required in prod)*
- **Where:** `clientEnv.NEXT_PUBLIC_SITE_URL` (import from `@/lib/env/client`)
- **Format:** A full URL (validated via `z.string().url()`)
- **Default:** `http://localhost:3000` (so dev, tests, and CI work without configuration)
- **Used by:** `metadataBase` in `app/layout.tsx`, `app/sitemap.ts`, `app/robots.ts`
- **Notes:** Set this to your canonical production origin (e.g. `https://app.example.com`) so OpenGraph cards, share previews, and the sitemap point to the right host. Without it, all of those fall back to `localhost:3000`, which is harmless in dev but breaks SEO and link previews in prod.

### `SUPABASE_SERVICE_ROLE_KEY` *(optional, server-only)*
- **Where:** Add to `serverSchema` in `lib/env/server.ts` if you need it
- **Source:** Supabase Dashboard → Settings → API → `service_role` `secret`
- **Notes:** Bypasses RLS. **Never expose to the client.** Only use in Server Actions, Route Handlers, or background jobs that genuinely need admin access.

## Files

| File | Committed? | Purpose |
|---|---|---|
| `.env.example` | yes | Documents required vars with placeholder values |
| `.env.local` | **no** (gitignored) | Your real local values |
| `.env` | **no** (gitignored) | Avoid — `.env.local` is preferred per Next.js convention |

## Adding a new variable

**Client variable (`NEXT_PUBLIC_*`):**
1. Add it to `clientSchema` in `lib/env/client.ts`.
2. Add a placeholder line to `.env.example`.
3. Add the real value to `.env.local`.
4. Add it to your CI secrets (`.github/workflows/ci.yml`).
5. Add it to your deploy environment (Vercel project settings, etc.).

**Server-only secret:**
1. Add it to `serverSchema` in `lib/env/server.ts`.
2. Follow steps 2–5 above.
3. Import `serverEnv` only from Server Components, Route Handlers, or Server Actions — never from Client Components.

## Validation behavior

If validation fails at import, you'll see a formatted error like:

```
Invalid environment variables:
  NEXT_PUBLIC_SUPABASE_URL: Invalid url
  NEXT_PUBLIC_SUPABASE_ANON_KEY: String must contain at least 1 character(s)
```

This is by design. It's better to crash on `next dev` than to limp along and hit confusing 500s in production.
