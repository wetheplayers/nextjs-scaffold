# CLAUDE.md

Project instructions for Claude Code working in this repo. This file is auto-loaded into every Claude session.

## What this project is

A Next.js 16 + Supabase scaffold — a clean starting base for new projects. The README at the project root is the entry point. Deeper material lives in [`docs/`](./docs/).

Key facts to load before doing anything:

- **Stack:** Next.js 16, React 19, TypeScript 6 (strict + `noUncheckedIndexedAccess`), Tailwind v4, shadcn (Base Nova) on `@base-ui/react`, Supabase Auth via `@supabase/ssr`.
- **Package manager:** pnpm 9.15.9 (pinned via `packageManager`). Don't use `npm` or `yarn` here.
- **Cross-cutting request handling:** `proxy.ts` (Next 16's renamed middleware) — see [`docs/decisions/0005-proxy-not-middleware.md`](./docs/decisions/0005-proxy-not-middleware.md).

## Documentation policy — **MUST READ**

> **Documentation must be created or updated alongside any work that changes the project.** Never ship a behavioral change without the matching doc change in the same commit / PR.

This applies to:

- **New features** — add or update the relevant guide in `docs/guides/`. If the feature represents an architecturally significant choice, write an ADR in `docs/decisions/`.
- **Behavior changes** — update the relevant `docs/architecture/` or `docs/guides/` page. If a documented invariant changes, the doc that asserts it must change too.
- **Dependency changes** — update `docs/reference/tech-stack.md` for major version bumps, additions, or removals.
- **New scripts** in `package.json` — update `docs/reference/scripts.md`.
- **New conventions** (a new file-naming pattern, a new error-handling rule, etc.) — update `docs/reference/conventions.md`.
- **New folders or major restructures** — update `docs/reference/project-structure.md`.
- **Architecture decisions** that are hard to reverse — write a new ADR (don't edit old ones; supersede them with a new numbered file).
- **Bug fixes that reveal a non-obvious gotcha** — add the symptom + resolution to `docs/troubleshooting.md`.

When you finish a task, before claiming it done, run through this checklist:

1. Did I change behavior, dependencies, or conventions?
2. If yes — which doc(s) under `docs/` need updating?
3. Are those updates in the same diff as the code change?
4. If a stub doc became answerable (e.g. `docs/guides/server-actions.md` once the first server action ships), did I fill it in?

If a doc _should_ exist but doesn't, create it. If a doc is wrong, fix it. **Stale docs are worse than missing docs** — they actively mislead.

When in doubt, update the doc. It's cheap.

## Conventions (short version)

The full list is in [`docs/reference/conventions.md`](./docs/reference/conventions.md). Highlights:

- **Strict TS, no `any`.** `arr[i]` is `T | undefined` — narrow before use.
- **Server Components by default.** `'use client'` only when needed.
- **Auth: always `getUser()`, never `getSession()`** — see [`docs/architecture/auth.md`](./docs/architecture/auth.md).
- **Three Supabase clients** — pick the right one for your context. Importing `lib/supabase/server` from a Client Component is a build error (and a bug).
- **Env imports:** use `clientEnv` from `@/lib/env/client` (safe anywhere) and `serverEnv` from `@/lib/env/server` (server-only, build-time-blocked in client bundles via `server-only`). Never import from `@/lib/env` — that file no longer exists.
- **Forms:** react-hook-form + Zod + `standardSchemaResolver`. Pattern in [`components/auth/login-form.tsx`](./components/auth/login-form.tsx).
- **Path alias** `@/*` resolves to project root — prefer it over `../../..`.
- **Named exports** for components/hooks/utilities. Default exports only where Next.js requires them (page, layout, route).

## Things to never do

- **Never bypass the pre-commit hook** with `--no-verify`. Fix the lint/format error.
- **Never weaken the open-redirect check** in `app/auth/callback/route.ts`. If `safeRedirectPath` rejects something legitimate, fix the caller.
- **Never use `getSession()`** for auth decisions. Use `getUser()`.
- **Never move or remove the `getUser()` call in `lib/supabase/middleware.ts`** — it's what triggers session refresh. There's a comment in the file warning about this; respect it.
- **Never commit `.env.local`, `.DS_Store`, `tsconfig.tsbuildinfo`, or `.next/`** — all gitignored, but verify with `git status` before staging.
- **Never use `npm` or `yarn`** in this repo — pnpm only. The lockfile is `pnpm-lock.yaml`.
- **Never import `@/lib/env/server` from a Client Component** — it's compile-time-blocked by `server-only`, and bypassing it (e.g., re-exporting via the client module) defeats the boundary.

## Verification before claiming done

For any non-trivial change, run the same checks CI runs:

```bash
pnpm typecheck && pnpm lint && pnpm test:run && pnpm build
```

For UI changes, also start `pnpm dev` and exercise the affected flow in a browser. Type-checking and tests verify code correctness, not feature correctness.

## Where things live

- Routing & pages → `app/`
- React components → `components/` (`ui/` for primitives, feature folders for the rest)
- Non-React code (clients, env, utils) → `lib/`
- Hooks → `hooks/` (currently empty — see [`docs/guides/custom-hooks.md`](./docs/guides/custom-hooks.md))
- Tests → `tests/` (mirror the source path)
- Docs → `docs/` (you should update these as part of any change — see policy above)

Full structure in [`docs/reference/project-structure.md`](./docs/reference/project-structure.md).

## When updating _this_ file

`CLAUDE.md` is itself documentation. If you change a convention, lift a "never do" item, or add a new one, update this file in the same commit as the change. The point of CLAUDE.md is to be authoritative — drift defeats it.
