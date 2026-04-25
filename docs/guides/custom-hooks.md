# Custom Hooks

Custom React hooks live in `hooks/` at the project root. The `@/hooks/*` path alias resolves there.

## Patterns

### File naming

- **File:** `use-thing.ts` (kebab-case).
- **Export:** `useThing` (camelCase, prefixed with `use`).
- **No default exports** — named exports only, matching the rest of the scaffold's convention.
- **`'use client'`** directive at the top — hooks use React state/effects and can only run in the browser.

Component-specific hooks that are used by exactly one component and are unlikely to be reused can colocate next to that component instead of living in `hooks/`.

### SSR safety

Hooks that read client state (auth, `localStorage`, etc.) must be safe on first render. The pattern is to initialise state to a neutral value and populate it inside `useEffect`:

```ts
const [user, setUser] = useState<User | null>(null)
const [loading, setLoading] = useState(true)

useEffect(() => {
  // fetch / subscribe here
}, [])
```

`useState` initial values render on both server and client. `useEffect` only runs on the client. This avoids hydration mismatches.

## Worked example — `useUser`

[`hooks/use-user.ts`](../../hooks/use-user.ts) is the canonical hook in this scaffold.

It gives any Client Component access to the currently signed-in Supabase user without each component having to wire up its own `getUser()` call and auth subscription.

### Key fragments

```ts
'use client'

import { useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

export function useUser(): { user: User | null; loading: boolean } {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()

    // Initial fetch — getUser(), not getSession() (see auth architecture)
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user)
      setLoading(false)
    })

    // Keep in sync with auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        event === 'SIGNED_IN' ||
        event === 'SIGNED_OUT' ||
        event === 'TOKEN_REFRESHED' ||
        event === 'USER_UPDATED'
      ) {
        setUser(session?.user ?? null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  return { user, loading }
}
```

Design notes:
- Uses `getUser()` (not `getSession()`) — see [auth architecture](../architecture/auth.md) for why this matters.
- Subscribes to `onAuthStateChange` so the value stays current after sign-in/out, token refresh, or `auth.updateUser()` (the latter fires `USER_UPDATED` — without handling it, profile edits made via a server action wouldn't reflect in sibling Client Components until a route refresh).
- Returns `loading: true` until the first `getUser()` resolves — callers can show a skeleton or nothing while loading.
- Unsubscribes on unmount, preventing memory leaks.

### Usage

```tsx
'use client'

import { useUser } from '@/hooks/use-user'

export function UserGreeting() {
  const { user, loading } = useUser()

  if (loading) return null
  if (!user) return <p>Not signed in</p>
  return <p>Hello, {user.email}</p>
}
```

## Testing hooks

Use `renderHook` from `@testing-library/react` and the `vi.hoisted` mock pattern.

See [`tests/hooks/use-user.test.tsx`](../../tests/hooks/use-user.test.tsx) for a complete example covering:
- Initial state (`{ user: null, loading: true }`)
- Resolved states (user present, user null)
- Auth state change events updating the hook's return value
- Unmount calling `unsubscribe()`

## When to update this file

- When a new hook ships and establishes a new pattern.
- When the testing approach for hooks changes.
