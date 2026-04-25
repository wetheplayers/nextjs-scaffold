# Adding a Protected Page

Any page inside `app/(app)/` is automatically protected. The auth guard in [`app/(app)/layout.tsx`](../../app/(app)/layout.tsx) calls `getUser()` and redirects to `/login` if no session is found. Individual pages do not repeat this check.

## Worked example — `/settings`

The settings page ([`app/(app)/settings/page.tsx`](../../app/(app)/settings/page.tsx)) is the canonical example of a protected page in this scaffold.

### Step 1: Create the folder and page file

```
app/(app)/settings/
└── page.tsx
```

The folder name becomes the URL segment. The `(app)` route group prefix does not appear in the URL.

### Step 2: Get the user in the page

The layout has already called `getCurrentUser()` in the same render, so the page-level call returns the cached user without a second round-trip. Narrow to satisfy TypeScript — avoid `!` non-null assertions on `user` itself (the layout returning early means it cannot reach the page, but TypeScript doesn't know that):

```tsx
import { getCurrentUser } from '@/lib/supabase/get-current-user'

export default async function SettingsPage() {
  // Memoized via React.cache() — the (app) layout already invoked this
  // in the same request, so the auth round-trip is shared.
  const user = await getCurrentUser()

  // The (app) layout redirects unauthenticated users; user is non-null here.
  // Return null as a narrow guard so TypeScript is satisfied.
  if (!user) return null

  // user.user_metadata is typed as Record<string, unknown> — narrow before use
  const rawDisplayName: unknown = user.user_metadata?.display_name
  const displayName = typeof rawDisplayName === 'string' ? rawDisplayName : ''

  return (
    <section>
      <h1>Settings</h1>
      {/* pass data down as props to Client Components */}
      <SettingsForm initialDisplayName={displayName} />
    </section>
  )
}
```

Key points:
- Prefer `getCurrentUser()` over a hand-rolled `createClient() + auth.getUser()` — it deduplicates within a single render via `cache()`.
- Always `getUser()` (under the hood), never `getSession()` — see [auth architecture](../architecture/auth.md).
- `user.user_metadata` values are `unknown` under strict TypeScript; narrow with `typeof` before treating as a string.
- Pass data to Client Components via props, not by fetching in the Client Component.

### Step 3: Auth check in server actions

Server actions that mutate data must call the auth helper themselves, even though the layout already guards the route. The layout runs at render time; an action can be called directly. This is defense-in-depth, not duplication:

```ts
'use server'

import { getCurrentUser } from '@/lib/supabase/get-current-user'
import { createClient } from '@/lib/supabase/server'

export async function updateProfile(_prevState: ActionState, formData: FormData) {
  const user = await getCurrentUser()
  if (!user) return { status: 'error', message: 'Not authenticated' }

  // For mutations, get a Supabase client directly:
  const supabase = await createClient()
  // ... mutation ...
}
```

See [`app/(app)/settings/actions.ts`](../../app/(app)/settings/actions.ts) for the full example.

### Step 4: Add a nav link (optional)

If the new page should appear in the site header, add a `<Link>` to the nav block in [`app/(app)/layout.tsx`](../../app/(app)/layout.tsx).

## The redirect rule

`redirect('/login')` is called only in the layout, never in individual pages. If you need to redirect for a page-specific reason (e.g. the resource doesn't exist), use `notFound()` from `next/navigation` or `redirect()` from `next/navigation` in the page itself.

## Summary

| Where | What to do |
|-------|-----------|
| `app/(app)/your-page/page.tsx` | Create the page, call `getCurrentUser()`, narrow the result |
| `app/(app)/your-page/actions.ts` | `'use server'`, call `getCurrentUser()` as defense-in-depth |
| `app/(app)/layout.tsx` | Already handles the redirect — don't add another |

See also: [auth architecture](../architecture/auth.md), [routing architecture](../architecture/routing.md), [server actions guide](./server-actions.md).

## When to update this file

- When the auth guard mechanism changes (e.g. moving the redirect to a different layer).
- When a new convention for protected pages is established.
