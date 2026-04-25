# Scaffold — Next.js + Supabase

A pristine starting point for Next.js 16 + Supabase applications. Authentication is wired end-to-end; environment variables are validated; Tailwind v4 + shadcn/ui are ready to style on.

## Stack

- **Next.js 16** (App Router, Turbopack dev, `proxy.ts` middleware convention)
- **React 19.2**
- **TypeScript 6** (strict + `noUncheckedIndexedAccess`)
- **Tailwind CSS v4** (CSS-first config)
- **shadcn/ui** (Base Nova style, built on `@base-ui/react`)
- **Supabase** for auth and database (via `@supabase/ssr`)
- **Vitest + React Testing Library** for tests
- **ESLint flat config + Prettier** for lint/format
- **simple-git-hooks + lint-staged** for pre-commit gates
- **pnpm** as package manager

## Quick start

Requires Node.js 22+ and pnpm 9+ (Corepack will pick up the pinned `pnpm@9.15.9` automatically).

```bash
pnpm install
cp .env.example .env.local   # fill in Supabase values
pnpm dev
```

Visit http://localhost:3000.

## Environment variables

Copy `.env.example` to `.env.local` and fill in:

- `NEXT_PUBLIC_SUPABASE_URL` — your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — anon public key

Find these in the Supabase dashboard under **Project Settings → API**.

Env vars are validated at module load via two files: `lib/env/client.ts` (exports `clientEnv` with `NEXT_PUBLIC_*` vars — safe to import anywhere) and `lib/env/server.ts` (exports `serverEnv` with server secrets — `import 'server-only'` blocks it from client bundles at build time). Missing or malformed values fail with a readable error; never read `process.env` directly. See [`docs/guides/environment.md`](docs/guides/environment.md) for detail.

## Database types

Install the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) (Homebrew, npm global, or direct binary), then:

```bash
supabase link --project-ref <your-project-ref>
pnpm db:types
```

This regenerates `lib/types/database.ts` from your Supabase schema.

## Project structure

```
app/
├── (auth)/              # login, signup — centered card layout
├── (app)/               # protected routes — auth-gated by layout
├── auth/                # side-effect routes (callback, signout)
├── layout.tsx           # root: fonts, ThemeProvider, Toaster
└── page.tsx             # public landing

components/
├── ui/                  # shadcn-owned primitives (yours to edit)
├── auth/                # login/signup/logout forms
└── theme-provider.tsx   # dark mode

lib/
├── supabase/
│   ├── client.ts        # browser client — for client components
│   ├── server.ts        # server client — for RSC / actions / handlers
│   └── middleware.ts    # session refresh helper
├── env/
│   ├── client.ts        # NEXT_PUBLIC_* vars — safe anywhere
│   └── server.ts        # server secrets — server-only boundary
├── utils.ts             # cn() helper
└── types/database.ts    # Supabase-generated types

proxy.ts                 # Next 16 middleware entry — delegates to lib/supabase/middleware.ts
tests/                   # Vitest + RTL tests
```

## Auth architecture

Three Supabase clients, each bound to its execution context:

- **Browser** (`lib/supabase/client.ts`) — client components, uses `document.cookie`.
- **Server** (`lib/supabase/server.ts`) — RSC / server actions / route handlers, uses `cookies()` from `next/headers`.
- **Middleware** (`lib/supabase/middleware.ts`) — root `proxy.ts` only, mutates response cookies to propagate rotated sessions.

Route gating lives in `app/(app)/layout.tsx` — every page under `(app)/` inherits auth protection via a single `supabase.auth.getUser()` check. Anonymous requests redirect to `/login`.

Always use `getUser()` for auth decisions, never `getSession()`. `getUser()` verifies with Supabase; `getSession()` trusts the cookie, which can be forged.

## Scripts

| Command             | Does                      |
| ------------------- | ------------------------- |
| `pnpm dev`          | Dev server with Turbopack |
| `pnpm build`        | Production build          |
| `pnpm start`        | Production server         |
| `pnpm lint`         | ESLint (warnings fail)    |
| `pnpm lint:fix`     | ESLint with autofix       |
| `pnpm format`       | Prettier write            |
| `pnpm format:check` | Prettier check            |
| `pnpm typecheck`    | `tsc --noEmit`            |
| `pnpm test`         | Vitest watch              |
| `pnpm test:run`     | Vitest one-shot (CI)      |
| `pnpm test:ui`      | Vitest UI                 |
| `pnpm db:types`     | Regenerate Supabase types |

## Pre-commit hook

A `simple-git-hooks` pre-commit hook runs `lint-staged` on staged files: ESLint `--fix --max-warnings=0` + Prettier on JS/TS, Prettier on JSON/MD/CSS. Bypass in emergencies with `SKIP_SIMPLE_GIT_HOOKS=1 git commit ...`.

The hook installs automatically on `pnpm install` (via the `prepare` script).

## Using this scaffold

Recommended: push to GitHub and mark the repo as a Template (Settings → "Template repository"). For each new project, click "Use this template" to get a fresh repo.

Alternative: `npx degit <user>/scaffold my-new-project`.

Do not use git submodule / upstream merge — scaffolds diverge within a few commits, and merging upstream changes into diverged code is usually more painful than just copying the file you want.

## What's deliberately not included

- Database schema / migrations — design per project
- OAuth providers — callback route is generic, add providers per project
- Analytics, error tracking, feature flags — product-stage decisions
- State management, API abstraction (tRPC), i18n — opt in per project
- End-to-end tests (Playwright) — add when needed
- Storybook — add when needed

A generic `.github/workflows/ci.yml` _is_ included (typecheck + lint + format:check + tests + build, on Node 22). It runs out of the box; deployment-platform specifics (Vercel, Cloudflare, etc.) layer on top per project — see [`docs/guides/deployment.md`](docs/guides/deployment.md).

See [`docs/superpowers/specs/2026-04-24-nextjs-supabase-scaffold-design.md`](docs/superpowers/specs/2026-04-24-nextjs-supabase-scaffold-design.md) for full design rationale.
