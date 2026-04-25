# Scripts

Every script defined in [`package.json`](../../package.json), what it does, and when to use it.

| Script | Command | When |
|---|---|---|
| `dev` | `next dev --turbopack` | Local development. Turbopack for fast HMR. |
| `build` | `next build` | Production build. CI runs this; deploy platforms run this. |
| `start` | `next start` | Run the production build locally. Rarely needed. |
| `lint` | `eslint . --max-warnings=0` | Strict lint. Used by CI and the pre-commit hook. |
| `lint:fix` | `eslint . --fix` | Auto-fix what ESLint can. |
| `format` | `prettier --write .` | Format every file. |
| `format:check` | `prettier --check .` | Verify formatting without writing. CI runs this. |
| `typecheck` | `tsc --noEmit` | Type-check without emitting JS. CI runs this. |
| `test` | `vitest` | Watch-mode tests for local dev. |
| `test:run` | `vitest run` | One-shot test run. CI runs this. |
| `test:ui` | `vitest --ui` | Browser UI for the test runner. Optional. |
| `test:coverage` | `vitest run --coverage` | One-shot run with v8 coverage. HTML report under `coverage/`. |
| `db:types` | `supabase gen types typescript --linked > lib/types/database.ts.tmp && mv lib/types/database.ts.tmp lib/types/database.ts` | Regenerate DB types after schema changes. Writes to a temp file then moves it, so a failed run won't truncate the existing `database.ts`. Requires `supabase link` first. |
| `prepare` | `simple-git-hooks \|\| true` | Auto-runs after `pnpm install`. Installs pre-commit hook. The `\|\| true` prevents hard failures in CI where hooks aren't wanted. |

## Pre-commit hook

Configured in `package.json` via `simple-git-hooks`:

```json
"simple-git-hooks": {
  "pre-commit": "pnpm lint-staged"
}
```

`lint-staged` runs:

- `*.{ts,tsx,js,jsx,mjs,cjs}` → `eslint --fix --max-warnings=0 --no-warn-ignored` then `prettier --write`
- `*.{json,md,css}` → `prettier --write`

`--no-warn-ignored` is needed because eslint is configured to ignore `next-env.d.ts` (a Next-generated file that Next's docs explicitly ask you to commit). Without it, eslint would emit a "file is ignored" warning whenever `next-env.d.ts` is staged, which `--max-warnings=0` would treat as failure.

A failing hook blocks the commit. Don't bypass with `--no-verify` — fix the issue.

## Verification commands (most common)

When verifying that a change is clean before committing or claiming done:

```bash
pnpm typecheck && pnpm lint && pnpm test:run && pnpm build
```

That's the same set CI runs.

## When to update this file

- Adding a new script to `package.json`.
- Renaming a script.
- Changing what a script does (e.g. switching test runner).
