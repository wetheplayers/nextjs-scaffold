# Conventions

Code conventions used in this scaffold. These aren't theoretical — they're what the existing code follows. New code should match.

## Files & folders

- **kebab-case** for filenames: `login-form.tsx`, `use-user.ts`, `not-found.tsx`.
- **Route segments** follow Next.js conventions: `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `route.ts`, `not-found.tsx`.
- **Route groups** in parens (`(auth)`, `(app)`) when scoping a layout — they don't appear in the URL.
- **Path alias** `@/*` resolves to the project root. Prefer it over deep relative paths (`../../../lib/foo`).

## TypeScript

- **Strict mode is non-negotiable** — `strict: true` plus `noUncheckedIndexedAccess: true`.
- `arr[i]` returns `T | undefined`. Narrow before using.
- **No `any`.** Use `unknown` and narrow.
- **No default exports** for components, hooks, or utilities. Named exports only. (Page/layout files are the exception — Next.js requires default exports there.)
- **Type imports** explicit: `import { type NextRequest } from 'next/server'`.

## React

- **Server Components by default.** Add `'use client'` only when you need state, effects, refs, or browser APIs.
- **Client Components** that need data should accept it as props from a Server Component parent — don't fetch in client code unless you're reacting to user input.
- **`router.refresh()`** after mutations that affect Server Components (login, signup, signout). Without it, RSC tree stays stale.

## Auth

- Always `getUser()`, never `getSession()`. `getSession()` reads a cookie the client could have set. See [auth architecture](../architecture/auth.md).
- Auth guards belong in layouts (`app/(app)/layout.tsx`), not in individual pages — pages would have to repeat the check.
- Mutations that require auth (e.g. server actions) must `getUser()` first, even if a layout above already checked.

## Forms

- **react-hook-form + Zod + `standardSchemaResolver`.**
- **`<fieldset disabled={isSubmitting}>`** to disable inputs during submission — single attribute, no per-field plumbing.
- **Toast for transient errors**, form-level errors via `setError('root', ...)` for persistent ones.
- **`autoComplete` attributes always set.** `email`, `current-password`, `new-password`, etc.
- **Validation messages** are user-facing strings, not codes — keep them readable.

## Styling

- **Tailwind v4 with CSS variables.** Tokens live in `app/globals.css` under `@theme inline`.
- **`cn()` from `lib/utils.ts`** for conditional classes — uses `clsx` + `tailwind-merge` to resolve conflicts.
- **No inline styles.** Tailwind covers it; if it doesn't, add a CSS variable or extend the theme.
- **shadcn primitives in `components/ui/`.** Add new ones via `pnpm dlx shadcn add <component>` — they go to the right path automatically (configured in `components.json`).

## Imports

Order (Prettier doesn't enforce this; ESLint partially does — be consistent):

1. Built-ins (`node:*`)
2. Third-party (`react`, `next`, `zod`, ...)
3. Internal alias (`@/lib/...`, `@/components/...`)
4. Relative (`./foo`, `../bar`)
5. Type-only imports inline with their group, prefixed `type`

## Comments

Default to none. Only write a comment when the *why* is non-obvious — a hidden constraint, a workaround, a security-critical invariant.

The `lib/supabase/middleware.ts` comment about not moving `getUser()` is the right kind of comment: removing it would silently break session refresh.

## Errors

- **Server Components / Server Actions:** throw. Errors propagate to `error.tsx`.
- **Route Handlers:** return a `NextResponse` with appropriate status — don't throw.
- **Client Components:** catch, show a toast (transient) or set form error (persistent).
- **Never `catch` and silently swallow.** Either re-throw, log + re-throw, or surface to the user.

## Testing

- Tests live in `tests/` mirroring the source path (`tests/components/login-form.test.tsx` ↔ `components/auth/login-form.tsx`).
- Use `screen.getByRole` / `getByLabelText` over `getByTestId` — exercises accessibility too.
- One mock setup per test file via `vi.mock(...)`. Reset between tests with `vi.clearAllMocks()`.
- See [testing/patterns.md](../testing/patterns.md).

## Git

- **Conventional Commits**: `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`. The existing log follows this.
- **One concern per commit.** Don't bundle a refactor with a feature.
- **Never `--no-verify`** — fix the hook failure.
- **Never `--amend` published commits.** Make a new commit.

## When to update this file

When you establish a new convention (e.g. introducing a new state-management library, changing the form pattern). Conventions encoded only in commit messages get lost.
