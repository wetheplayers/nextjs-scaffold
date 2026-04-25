# Testing Overview

The scaffold uses **Vitest** + **React Testing Library** + **jsdom**. No E2E framework is included — pick one (Playwright, Cypress) when you need it.

## Setup

| File | Purpose |
|---|---|
| [`vitest.config.ts`](../../vitest.config.ts) | Test runner config — jsdom env, React plugin, path alias, points to setup file |
| [`vitest.setup.ts`](../../vitest.setup.ts) | Imports `@testing-library/jest-dom` matchers, runs `cleanup()` after each test |
| [`tests/`](../../tests/) | All test files |

## Running

```bash
pnpm test          # watch mode (local dev)
pnpm test:run      # one-shot (CI)
pnpm test:ui       # browser UI for the test runner
```

## Layout

Tests mirror the source tree:

```
tests/
├── app/
│   ├── (app)/
│   │   ├── layout.test.tsx     ↔ app/(app)/layout.tsx
│   │   └── settings/actions.test.ts ↔ app/(app)/settings/actions.ts
│   └── auth/
│       ├── callback.test.ts    ↔ app/auth/callback/route.ts
│       └── signout.test.ts     ↔ app/auth/signout/route.ts
├── components/
│   ├── login-form.test.tsx     ↔ components/auth/login-form.tsx
│   └── signup-form.test.tsx    ↔ components/auth/signup-form.tsx
├── hooks/
│   └── use-user.test.tsx       ↔ hooks/use-user.ts
├── lib/
│   ├── env.test.ts             ↔ lib/env/client.ts + lib/env/server.ts
│   └── supabase/middleware.test.ts ↔ lib/supabase/middleware.ts
└── example.test.tsx            ↔ app/page.tsx (rough smoke test)
```

When adding a test, place it under `tests/<mirrored-path>/<file>.test.{ts,tsx}`.

## What's covered today

- HomePage smoke render (`example.test.tsx`)
- LoginForm and SignupForm interactions: success path, error toast, validation block, privacy preservation on existing emails (`login-form.test.tsx`, `signup-form.test.tsx`)
- `(app)/layout` auth guard: redirect when unauthed, render children + email when authed (`tests/app/(app)/layout.test.tsx`)
- Middleware session refresh: `getUser()` is called, cookies rotated by the SSR client propagate onto both request and response (`tests/lib/supabase/middleware.test.ts`)
- Settings server action: validation, auth check, Supabase error, happy path (`tests/app/(app)/settings/actions.test.ts`)
- `useUser` hook: initial state, auth state change events, unsubscribe (`tests/hooks/use-user.test.tsx`)
- Env variable validation: valid input, missing, malformed (`env.test.ts`)
- `/auth/callback` handler + `safeRedirectPath` open-redirect rejection (`tests/app/auth/callback.test.ts`)
- `/auth/signout` handler: clears session and 303-redirects home; tolerates and logs signOut errors (`tests/app/auth/signout.test.ts`)

## Coverage

`pnpm test:coverage` runs the suite once with v8 coverage and writes an HTML report to `coverage/`. The vitest config sets regression-floor thresholds (lines/statements 65, branches 70, functions 50) — raise them as you add tests for your own code.

## Conventions

- **Query by role/label, not test ID.** `screen.getByRole('button', { name: /sign in/i })` over `getByTestId('submit')`. Exercises accessibility for free.
- **`userEvent` over `fireEvent`** for interactions — closer to real browser behavior.
- **Reset mocks between tests.** `beforeEach(() => vi.clearAllMocks())` is the default.
- **Mock at the module boundary**, not inside the function under test.

For specific patterns, see [patterns.md](patterns.md).

## When to update this file

- Adding a new test type (e.g. integration tests, E2E).
- Changing the runner or assertion library.
- Significantly changing test layout conventions.
