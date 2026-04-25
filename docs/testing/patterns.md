# Testing Patterns

The patterns the existing tests use, with worked examples. Match these when adding new tests.

## Mocking Next.js navigation

`useRouter`, `usePathname`, etc. don't work in jsdom — mock them.

```ts
import { vi } from 'vitest'

const push = vi.fn()
const refresh = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh }),
  // add usePathname, useSearchParams as needed
}))
```

After a test that should have navigated:

```ts
expect(push).toHaveBeenCalledWith('/dashboard')
expect(refresh).toHaveBeenCalled()
```

See [`tests/components/login-form.test.tsx`](../../tests/components/login-form.test.tsx).

## Mocking Supabase

The browser client has nested method calls — `vi.hoisted` makes the mock available to `vi.mock`:

```ts
const { signInWithPassword } = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
}))

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: { signInWithPassword },
  }),
}))
```

Then in tests:

```ts
signInWithPassword.mockResolvedValueOnce({ error: null })
// ...
signInWithPassword.mockResolvedValueOnce({
  error: { message: 'Invalid login credentials' },
})
```

`vi.hoisted` is needed because `vi.mock` runs before normal `const` declarations are initialized.

## Mocking Sonner toast

```ts
vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}))
```

Then assert with `toHaveBeenCalledWith(...)`.

## userEvent setup

```ts
import userEvent from '@testing-library/user-event'

const user = userEvent.setup()
await user.type(screen.getByLabelText(/email/i), 'a@b.co')
await user.click(screen.getByRole('button', { name: /sign in/i }))
```

Always `await` user-event calls — they're async (they advance fake timers, flush microtasks).

## Querying

In order of preference:

1. `getByRole(role, { name: /label/i })` — most accessible
2. `getByLabelText(/email/i)` — for form fields
3. `getByText(/heading/i)` — for non-interactive text
4. `getByTestId('foo')` — last resort

If you need `getByTestId`, that's a hint the component has an accessibility problem — fix the component if you can.

## Async assertions

For things that happen after a state update (toast appearing, navigation firing):

```ts
await waitFor(() => {
  expect(toast.error).toHaveBeenCalledWith('Invalid login credentials')
})
```

`waitFor` retries until the assertion passes or times out (default 1000ms).

## Cleanup

`vitest.setup.ts` already runs `cleanup()` after each test — don't repeat it. Just reset mocks:

```ts
beforeEach(() => {
  vi.clearAllMocks()
})
```

## Testing the env module

`lib/env/client.ts` and `lib/env/server.ts` each parse `process.env` at import. Tests use dynamic import inside the test (after `vi.resetModules()`) so each case gets a fresh parse:

```ts
beforeEach(() => {
  vi.resetModules()
  process.env = { ...originalEnv }
})

it('rejects malformed URL', async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'not-a-url'
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'x'
  await expect(import('@/lib/env/client')).rejects.toThrow(/NEXT_PUBLIC_SUPABASE_URL/)
})
```

A single `tests/lib/env.test.ts` file covers both `lib/env/client.ts` and `lib/env/server.ts` — see it for the full pattern, including the matching `describe` block for `serverEnv`.

## Testing route handlers (not yet shown)

Route handlers (e.g. `app/auth/callback/route.ts`) take `Request` and return `Response`. Test them as functions:

```ts
import { GET } from '@/app/auth/callback/route'

const req = new Request('http://localhost/auth/callback?code=abc&next=/foo')
const res = await GET(req)
expect(res.status).toBe(307)
expect(res.headers.get('location')).toBe('http://localhost/foo')
```

Mock the Supabase server client at the module boundary with `vi.mock('@/lib/supabase/server', …)`.

## When to update this file

- Adding a new pattern (e.g. testing server actions, testing hooks).
- A pattern documented here changes (e.g. moving from `vi.hoisted` to a different mock strategy).
