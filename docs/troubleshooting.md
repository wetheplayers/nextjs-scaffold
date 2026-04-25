# Troubleshooting

Common issues you'll hit and what to do about them.

## Setup

### `Invalid environment variables` on `pnpm dev`

Env vars are validated at module load: `lib/env/client.ts` parses `NEXT_PUBLIC_*` vars, `lib/env/server.ts` parses server secrets. The error message tells you which variable is wrong.

- **`NEXT_PUBLIC_SUPABASE_URL: Invalid url`** — value isn't a full URL. Should be `https://<ref>.supabase.co`, not just `<ref>`.
- **`NEXT_PUBLIC_SUPABASE_ANON_KEY: String must contain at least 1 character(s)`** — variable is empty or missing.

Check `.env.local` exists (not just `.env.example`) and has both values filled in.

### `pnpm install` doesn't install pre-commit hooks

The `prepare` script runs `simple-git-hooks` automatically. If it didn't, run:

```bash
pnpm exec simple-git-hooks
```

You should see `[INFO] Updated git hooks. Done!`

### TypeScript errors after `git pull`

Often a stale `tsconfig.tsbuildinfo`. Delete it:

```bash
rm tsconfig.tsbuildinfo
pnpm typecheck
```

## Auth

### Logged-in user keeps getting redirected to `/login`

Most likely the proxy isn't refreshing the session. Check:

1. `proxy.ts` exists at the project root and exports a `proxy` function (not `middleware`).
2. Inside `lib/supabase/middleware.ts`, the `getUser()` call is still there — its presence is what triggers the refresh.
3. The matcher in `proxy.ts` includes the path you're hitting (it should — the default excludes only static assets).

### Email confirmation link redirects to `/dashboard` instead of where I expected

By design — `safeRedirectPath()` in `app/auth/callback/route.ts` rejects:

- Missing `next` param
- Protocol-relative URLs (`//evil.com`)
- Absolute URLs (`https://...`)
- Paths not starting with `/`

If you're sending a `next` value and it's getting rejected, log it server-side to see what's arriving. Don't loosen the validation — that's the open-redirect mitigation.

### Logout button does nothing

Open the browser network tab — the form should POST to `/auth/signout` and get a 302. If you see GET, the form's `method="post"` is missing.

If POST happens but the user is still logged in, `supabase.auth.signOut()` is failing silently. Check server logs — the route handler logs errors via `console.error`.

### "User already registered" — but signup succeeds without an error

This is Supabase's behavior for an already-registered email — it returns success-without-user instead of an error to avoid leaking which emails are registered. The signup form preserves that privacy property: it shows the same generic "Check your email for a confirmation link to finish signing up." message whether the email was new or already registered.

Trade-off: a user who tries to sign up with an email they've already registered won't receive a new confirmation email and won't be told why. We accept that UX cost rather than leak which addresses are registered. Working as intended.

## Build

### `pnpm build` fails with `Cannot find module '@/...'`

The path alias `@/*` is configured in both `tsconfig.json` and `vitest.config.ts`. If you added a third tool (e.g. Storybook), it likely needs its own alias config.

### `pnpm build` succeeds but `pnpm test:run` fails on the same import

Vitest uses its own module resolution. Check `vitest.config.ts` `resolve.alias` and ensure the alias matches `tsconfig.json`'s `paths`.

### Hydration mismatch warnings in dev

The most common cause in this scaffold is `next-themes` — the server doesn't know the user's theme until JS hydrates. `app/layout.tsx` already passes `suppressHydrationWarning` on `<html>` for this reason. If you see new warnings, they're probably from your own code.

## Tests

### `vi.mock` doesn't take effect — real module runs

`vi.mock` is hoisted to the top of the file, but if you reference a `const` declared *after* it, that const is `undefined` when the mock runs. Use `vi.hoisted()`:

```ts
const { signInWithPassword } = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
}))
vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({ auth: { signInWithPassword } }),
}))
```

See [testing/patterns.md](testing/patterns.md).

### `act()` warnings in tests

Usually a state update happening outside an awaited interaction. Wrap the action:

```ts
await user.click(button)            // user-event already wraps in act()
await waitFor(() => { ... })         // for assertions on async state
```

If you're directly calling a setState, you almost certainly want to be using user-event instead.

## Git / hooks

### Pre-commit hook hangs

Probably a TTY issue. Try:

```bash
GIT_TERMINAL_PROMPT=0 git commit -m "..."
```

If it still hangs, run `pnpm lint-staged` directly to see the actual error.

### "I just want to commit, the hook is wrong"

Don't `--no-verify`. Either:

1. Fix the lint/format error.
2. If it's a false positive in the linter, add a focused `// eslint-disable-next-line <rule>` with a comment explaining why.
3. If the *hook itself* is broken, fix `package.json`'s `lint-staged` config in a separate commit.

## When to update this file

- A user (or you) hits an issue that wasn't obvious to fix.
- Add the symptom + the resolution. Future-you will thank present-you.
