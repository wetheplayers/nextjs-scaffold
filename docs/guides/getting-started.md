# Getting Started

First-run setup for a freshly cloned scaffold.

## Prerequisites

- **Node.js 22+** — the project pins this via `packageManager` in `package.json` and CI runs on 22.
- **pnpm 9+** — install via `corepack enable && corepack prepare pnpm@9.15.9 --activate`, or `npm i -g pnpm`.
- **A Supabase project** — free tier is fine. Create one at [supabase.com/dashboard](https://supabase.com/dashboard).

## Install

```bash
pnpm install
```

This also runs `simple-git-hooks` (via the `prepare` script) which installs the pre-commit hook.

## Configure environment

Copy the example file and fill in your Supabase credentials:

```bash
cp .env.example .env.local
```

Edit `.env.local` with values from your Supabase project's **Settings → API** page:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
```

See [environment.md](environment.md) for what each variable means and which schemas (client vs server) they belong to.

## Run

```bash
pnpm dev
```

Opens at [http://localhost:3000](http://localhost:3000) using Turbopack.

## Verify

- Visit `/signup` — create an account.
- Check the Supabase **Authentication → Users** dashboard. The user should appear.
- If email confirmation is enabled in Supabase, click the link — it should redirect to `/dashboard`.
- Visit `/dashboard` directly while logged out — should redirect to `/login`.

## Useful commands

```bash
pnpm typecheck   # tsc --noEmit
pnpm lint        # eslint . --max-warnings=0
pnpm test        # vitest in watch mode
pnpm test:run    # one-shot test run (CI mode)
pnpm format      # prettier --write .
pnpm build       # production build
```

Full list in [reference/scripts.md](../reference/scripts.md).

## Generating database types

Once you have tables in Supabase:

```bash
pnpm dlx supabase login
pnpm dlx supabase link --project-ref your-project-ref
pnpm db:types
```

This regenerates `lib/types/database.ts` from your live schema. Re-run any time the schema changes.

## Next steps

- Read the [auth architecture](../architecture/auth.md) before touching anything in `lib/supabase/`.
- See [adding-a-protected-page.md](adding-a-protected-page.md) (stub) for the pattern.
- If you're deploying, see [deployment.md](deployment.md) (stub).
