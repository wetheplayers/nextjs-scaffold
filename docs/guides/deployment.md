# Deployment

This guide covers deploying the scaffold to Vercel (the primary target), with notes on self-hosting and other platforms.

## Why Vercel is the primary target

Next.js is built and maintained by Vercel. The auth patterns this scaffold relies on — proxy session refresh, Server Actions, React Server Components, and cookie writes across the server/client boundary — all work on Vercel without any configuration changes. Vercel's edge network handles Next.js middleware (proxy.ts) natively, and preview deployments get first-class support out of the box.

Self-hosting or deploying to Cloudflare Workers/Pages also works but requires platform-specific notes. See [Self-hosting / other platforms](#self-hosting--other-platforms) below.

## Prerequisites

- A Vercel account (free tier is sufficient for getting started).
- The project repository connected to Vercel (via GitHub, GitLab, or Bitbucket).
- A Supabase project with the anon key and project URL available.

## Environment variables

The following variables must be set in the Vercel dashboard before a build can succeed:

| Variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Dashboard → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Dashboard → Project Settings → API → Project API keys → `anon public` |

Set both in Vercel under **Project Settings → Environment Variables**. Mark each variable for **Production** and **Preview** (and optionally Development if you use Vercel's local dev integration).

The `lib/env/client.ts` Zod parser validates these at module load time. If either is missing, the build fails immediately with a clear error — fail-fast, no silent misconfiguration.

## Supabase URL configuration

After you have a deployed URL, update Supabase so auth redirects work correctly.

In **Supabase Dashboard → Authentication → URL Configuration**:

1. **Site URL** — set to your production origin, e.g. `https://app.example.com`. Email confirmation links are built from this value. If it's wrong, links will point to the wrong host.

2. **Redirect URLs** — add:
   - `https://app.example.com/auth/callback` (production)
   - Any preview origins you need, e.g. `https://*-yourteam.vercel.app/auth/callback`

   Supabase accepts wildcards in redirect URLs, but the syntax is specific — see [Supabase redirect URL docs](https://supabase.com/docs/guides/auth/redirect-urls) for the current supported patterns before relying on a wildcard.

## First deploy

**Option 1 — CLI:**

```bash
pnpm dlx vercel
```

Follow the prompts. Vercel detects Next.js automatically.

**Option 2 — Dashboard:**

Connect your repository via the Vercel dashboard (New Project → Import Git Repository). Vercel handles the rest.

Either way, set the environment variables described above before the first build completes or trigger a redeploy after setting them.

## Build settings

Vercel's auto-detected defaults are correct for this scaffold. You do not need a `vercel.json`.

| Setting | Value |
|---|---|
| Build command | `pnpm build` |
| Install command | `pnpm install --frozen-lockfile` |
| Output directory | `.next/` (Next.js default) |
| Node version | 22 (set in Project Settings → General if not already) |

The `packageManager` field in `package.json` pins pnpm via Corepack. Vercel enables Corepack automatically, so the correct pnpm version is resolved without any extra configuration.

## Preview environments

Every push to a non-main branch creates a Vercel preview deployment with its own URL. You have two options for how to handle Supabase in previews:

**Option 1 — Share the development Supabase project across all previews.** Simple to set up: add the same `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to the Preview environment scope in Vercel. The downside is that auth state (sessions, users created during testing) accumulates in one project and can leak between preview URLs.

**Option 2 — Use a dedicated Supabase project for previews.** Create a separate Supabase project (e.g. "myapp-preview") and set its credentials only in Vercel's Preview environment scope, keeping Production scoped to the production project. This is the recommended approach for any project handling real user data.

Note that Vercel preview URLs are dynamic (`https://<hash>-yourteam.vercel.app`), so you will need to keep the Supabase redirect URL list updated, or rely on a wildcard pattern.

## Self-hosting / other platforms

The build output is a standard Next.js build. Most platforms that support Node.js can host it.

**Cloudflare Workers / Pages:**
Use [`@cloudflare/next-on-pages`](https://github.com/cloudflare/next-on-pages) to adapt the build for Cloudflare's runtime. Note that Cloudflare Workers runs in a V8 isolate, not Node.js — some Node.js APIs are unavailable. Test the auth flow end-to-end before committing to this platform.

**Self-hosted (Node.js):**
```bash
pnpm build
pnpm start
```
Run this behind any reverse proxy (nginx, Caddy, etc.) that forwards cookies correctly. The proxy session refresh (`proxy.ts`) runs on every request — ensure your hosting runtime supports Next.js middleware fully. `output: 'standalone'` in `next.config.ts` is available if you need a self-contained build artifact, but is not the default.

**Fly.io / Railway / Render:**
All support Node.js containers. Use the `pnpm build && pnpm start` pattern. Set environment variables via each platform's secrets UI.

## Troubleshooting

See [docs/troubleshooting.md](../troubleshooting.md) for issues with environment variables, auth redirects, and build failures.

## When to update this file

- A new deployment target is tested and supported — add a section.
- The Supabase URL configuration steps change — update the dashboard paths.
- The environment variable set grows (new server-only vars, etc.) — update the table.
