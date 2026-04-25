# Next.js + Supabase Scaffold — Design

**Date:** 2026-04-24
**Status:** Approved — pending plan
**Author:** Paul Buttle (with Claude)

> **TLDR — you probably don't need to read this.** This is a frozen design document
> from when the scaffold was first built. The current state of the code is the
> source of truth; the living docs are in `docs/architecture/`, `docs/guides/`,
> `docs/decisions/` (ADRs), and `docs/reference/`. Read this only if you want the
> historical reasoning behind a choice, or are recovering "why did we do it this
> way?" context that's no longer obvious from the code.

## Goal

Produce a pristine, reusable scaffold for building Next.js + Supabase applications. The scaffold is a snapshot starting point, not a living dependency. It should contain every integration point a real app needs (auth, env validation, styling, testing) wired correctly, with zero product-specific opinions baked in.

## Non-goals

- Database schema or migrations
- OAuth provider configuration
- CI workflows
- Analytics, error tracking, feature flags
- State management, API abstraction, internationalization libraries
- End-to-end tests
- Storybook

These are deferred to per-project decisions.

## Tech stack

| Component                      | Version | Role                                             |
| ------------------------------ | ------- | ------------------------------------------------ |
| Next.js                        | 16.2.4  | App Router, Turbopack dev, React compiler        |
| React                          | 19.2.5  | UI                                               |
| TypeScript                     | 6.0.3   | Strict mode + `noUncheckedIndexedAccess`         |
| Tailwind CSS                   | 4.2.4   | CSS-first config via `@theme`                    |
| shadcn/ui                      | latest  | Copy-paste component primitives                  |
| @supabase/ssr                  | 0.10.2  | Cookie-aware Supabase clients for Next.js        |
| @supabase/supabase-js          | 2.104.1 | Core Supabase SDK                                |
| react-hook-form                | latest  | Form state (required by shadcn's Form component) |
| zod                            | latest  | Env validation + form schema                     |
| @hookform/resolvers            | latest  | Bridge RHF ↔ zod                                 |
| next-themes                    | latest  | Dark mode                                        |
| Vitest + React Testing Library | latest  | Unit/component tests                             |
| ESLint (flat) + Prettier       | latest  | Lint + format                                    |
| simple-git-hooks + lint-staged | latest  | Pre-commit gate                                  |
| pnpm                           | —       | Package manager                                  |

## Architecture

Single Next.js App Router application. Rendering defaults to server components; client components are leaf-level opt-ins (login form, signup form, logout button, theme toggle).

Supabase is accessed through three distinct clients, split by execution context. This split is enforced by file location, not discipline:

| File                         | Client                         | Used by                             | Cookie handling                                 |
| ---------------------------- | ------------------------------ | ----------------------------------- | ----------------------------------------------- |
| `lib/supabase/client.ts`     | `createBrowserClient`          | Client components                   | `document.cookie`                               |
| `lib/supabase/server.ts`     | `createServerClient`           | RSC, server actions, route handlers | `cookies()` from `next/headers`                 |
| `lib/supabase/middleware.ts` | `createServerClient` (special) | Root `middleware.ts` only           | Request/response pair, mutates response cookies |

Root `middleware.ts` is a thin delegator that calls `updateSession(request)` from `lib/supabase/middleware.ts` on every request. This refreshes the access token before it expires, preventing silent session drop-off on long visits.

All env access goes through `lib/env.ts`, which parses `process.env` with two zod schemas (client vs server) at module load. Missing or malformed vars fail with a zod error naming the exact variable. No component may import `process.env` directly.

## Folder structure

```
scaffold/
├── app/
│   ├── layout.tsx              # root layout, fonts, ThemeProvider, Toaster
│   ├── page.tsx                # public landing
│   ├── globals.css             # @import "tailwindcss" + @theme tokens
│   ├── (auth)/                 # route group — no URL prefix, shared centered layout
│   │   ├── layout.tsx
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   ├── (app)/                  # route group — authed layout, redirects if no session
│   │   ├── layout.tsx
│   │   └── dashboard/page.tsx  # example protected route
│   └── auth/                   # non-grouped; real URLs for auth side-effects
│       ├── callback/route.ts   # handles email-confirm & future OAuth redirects
│       └── signout/route.ts    # POST-only signout endpoint
├── components/
│   ├── ui/                     # shadcn-owned: button, input, label, card, sonner, form
│   ├── auth/
│   │   ├── login-form.tsx
│   │   ├── signup-form.tsx
│   │   └── logout-button.tsx
│   └── theme-provider.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   ├── server.ts
│   │   └── middleware.ts
│   ├── env.ts
│   ├── utils.ts                # cn() from shadcn
│   └── types/
│       └── database.ts         # placeholder, regenerated via `pnpm db:types`
├── tests/
│   └── example.test.tsx        # one smoke test
├── public/favicon.ico
├── middleware.ts               # delegates to lib/supabase/middleware.ts
├── components.json             # shadcn config
├── next.config.ts
├── postcss.config.mjs
├── eslint.config.mjs
├── .prettierrc
├── .prettierignore
├── vitest.config.ts
├── vitest.setup.ts
├── tsconfig.json
├── .env.example
├── .gitignore
├── README.md
├── package.json
└── pnpm-lock.yaml
```

## Auth flow

### Clients

Every server-side auth check uses `supabase.auth.getUser()`, never `getSession()`. `getUser()` re-validates with Supabase; `getSession()` trusts the cookie, which can be forged locally. `getSession()` is acceptable only for UX hints where being wrong is harmless.

### Middleware

Root `middleware.ts`:

```ts
import { updateSession } from '@/lib/supabase/middleware'
export async function middleware(request: NextRequest) {
  return updateSession(request)
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] }
```

`updateSession` constructs a Supabase client wired to request/response cookie jars, calls `getUser()` to trigger a refresh if needed, and returns the mutated `NextResponse`. The mutation is what propagates rotated cookies back to the browser.

### Route gating

`app/(app)/layout.tsx` is the single protection point for all authenticated pages:

```ts
const {
  data: { user },
} = await supabase.auth.getUser()
if (!user) redirect('/login')
```

Every page under `(app)/` inherits protection. No per-page boilerplate. Future onboarding gates plug in with one additional check in the same file.

### Sign-in flow

1. User submits login form (client component).
2. Client calls `supabase.auth.signInWithPassword()`.
3. On success, `router.refresh()` — re-runs server layout, which now sees a session.
4. Server layout (or route handler) redirects into `/dashboard`.

### Sign-up flow

1. User submits signup form.
2. Client calls `supabase.auth.signUp` with `options.emailRedirectTo` set to `${window.location.origin}/auth/callback`.
3. User receives confirmation email, clicks link.
4. Browser hits `/auth/callback?code=...`.
5. `callback/route.ts` calls `supabase.auth.exchangeCodeForSession(code)` server-side.
6. Redirect to `/dashboard`.

### Sign-out flow

`logout-button.tsx` renders `<form action="/auth/signout" method="post">`. The server handler calls `supabase.auth.signOut()` and redirects to `/`. No client-side session mutation — avoids hydration and cookie-race bugs.

## Env validation

`lib/env.ts`:

```ts
const clientSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
})

const serverSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
})

const client = clientSchema.parse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
})
const server = serverSchema.parse(process.env)

export const env = { ...client, ...server }
```

Rules:

- All client-exposed vars carry `NEXT_PUBLIC_` prefix; anything without it is server-only.
- No fallbacks on sensitive vars — missing secrets crash at boot.
- Every consumer imports `env` from `@/lib/env`, never `process.env` directly.

`.env.example` ships with documented placeholders and a pointer to Supabase dashboard → Project Settings → API.

## Styling

Tailwind v4 CSS-first:

- `app/globals.css` contains `@import "tailwindcss";` and a `@theme { … }` block declaring design tokens (colors, fonts, radii).
- No `tailwind.config.ts`. Content detection is zero-config.
- `postcss.config.mjs` with `@tailwindcss/postcss`.
- `prettier-plugin-tailwindcss` auto-sorts class names on save and via `lint-staged`.

shadcn/ui is initialized with `npx shadcn init`, configured for the CSS-variable-based theme (matches Tailwind v4's token model). Initial components: `button`, `input`, `label`, `card`, `sonner`, `form`.

Dark mode via `next-themes` with `class` strategy. `<ThemeProvider>` mounts in root layout. No theme toggle UI ships in the scaffold — it's a one-component addition per project.

## Dev ergonomics

### Scripts

```jsonc
{
  "dev": "next dev --turbopack",
  "build": "next build",
  "start": "next start",
  "lint": "eslint . --max-warnings=0",
  "lint:fix": "eslint . --fix",
  "format": "prettier --write .",
  "format:check": "prettier --check .",
  "typecheck": "tsc --noEmit",
  "test": "vitest",
  "test:ui": "vitest --ui",
  "db:types": "supabase gen types typescript --linked > lib/types/database.ts",
}
```

### TypeScript config

- `"strict": true`
- `"noUncheckedIndexedAccess": true`
- `"moduleResolution": "bundler"`
- `"paths": { "@/*": ["./*"] }`

### Linting

ESLint flat config (`eslint.config.mjs`) with:

- `next/core-web-vitals`
- `@typescript-eslint`
- `eslint-plugin-jsx-a11y`
- `eslint-plugin-tailwindcss`

`--max-warnings=0` in CI — warnings are failures.

### Pre-commit

`simple-git-hooks` + `lint-staged`, configured in `package.json`:

- Staged `.{ts,tsx,js,jsx}` → `eslint --fix` + `prettier --write`
- Staged `.{json,md,css}` → `prettier --write`

Chosen over `husky` to avoid postinstall scripts and a separate `.husky/` directory.

### Testing

Vitest with `@vitejs/plugin-react`, jsdom environment, `@/` alias mirrored from tsconfig. `vitest.setup.ts` wires `@testing-library/jest-dom` matchers. One smoke test in `tests/` so `pnpm test` produces a real pass on day one.

### Editor

`.vscode/settings.json` enables format-on-save via Prettier and ESLint autofix. `.vscode/extensions.json` recommends Tailwind CSS IntelliSense, ESLint, Prettier. Both checked into git.

## Distribution model

The scaffold is used as a **snapshot starting point**, not a living dependency. Recommended flow:

1. Push scaffold to GitHub, mark repo as a Template (Settings → "Template repository").
2. For each new project: GitHub "Use this template" → new repository.
3. Clone, `pnpm install`, copy `.env.example` → `.env.local`, fill in Supabase values.

Alternative: `npx degit <user>/scaffold <project>` for local/CLI workflows.

Do not use git submodule / upstream-merge. Scaffolds diverge from real apps within a few commits; pulling upstream changes into a diverged `app/(app)/layout.tsx` is almost always more painful than just copying the single file you want.

## Open questions / deferred

- **Onboarding flow** — shape depends on product. The `(app)/layout.tsx` guard accommodates a second `redirect()` with no structural change. User metadata boolean or `profiles` table is a per-project call.
- **OAuth providers** — `/auth/callback` is generic; adding Google/GitHub/etc. is configuration in Supabase dashboard + one UI button on login form.
- **Deployment target** — scaffold is portable; Vercel is the obvious default for Next.js but nothing in the code binds to it.

## Implementation order (preview for planning phase)

The writing-plans skill will produce the full plan. Expected high-level sequence:

1. `git init` done; `.gitignore`, `README.md` skeleton, `package.json` with all deps.
2. TypeScript + ESLint + Prettier + Vitest config files.
3. Tailwind v4 + PostCSS + `globals.css` with `@theme`.
4. shadcn init, pull initial components.
5. `lib/env.ts` + `.env.example`.
6. `lib/supabase/{client,server,middleware}.ts` + root `middleware.ts`.
7. Root layout, ThemeProvider, landing page.
8. `(auth)/` group with login + signup pages and forms.
9. `(app)/` group with guarded layout and dashboard placeholder.
10. `/auth/callback` and `/auth/signout` route handlers.
11. Smoke test.
12. `.vscode/` config, pre-commit hooks, final README pass.
13. Verify `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test` all pass clean.
