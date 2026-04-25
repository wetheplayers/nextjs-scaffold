# Data access

Reading and writing Supabase data in this scaffold. There are three Supabase clients — one per execution context — and the right pattern depends on where the code runs. Default to **Server Components for reads** and **Server Actions for writes**; reach for the browser client only when you need realtime, optimistic UI, or you're already inside a `'use client'` boundary you can't lift up. The three-client split itself is covered in [auth architecture](../architecture/auth.md); this guide is about how to use those clients to move data.

## Decision rule

| Situation | Where it runs | Client |
|-----------|--------------|--------|
| Page render with data on screen | Server Component | [`@/lib/supabase/server`](../../lib/supabase/server.ts) |
| User-triggered mutation (form, button) | Server Action | [`@/lib/supabase/server`](../../lib/supabase/server.ts) |
| Live-updating UI (realtime, optimistic) | Client Component | [`@/lib/supabase/client`](../../lib/supabase/client.ts) |
| Auth status in a client UI surface | Client Component | [`useUser`](../../hooks/use-user.ts) hook |

The middleware client in [`lib/supabase/middleware.ts`](../../lib/supabase/middleware.ts) is internal to `proxy.ts` — never import it from feature code.

## Reading from a Server Component

The canonical read path: an `async` Server Component creates a server client, calls `getUser()` for defense-in-depth, queries Supabase, and renders. If the data needs to reach a Client Component, pass it as props.

The scaffold's only existing read is [`app/(app)/settings/page.tsx`](../../app/(app)/settings/page.tsx), which reads `user.user_metadata.display_name` off the auth user. For an example of querying a regular table, assume a `todos` table with an `owner` foreign key on `auth.users`:

```tsx
// app/(app)/todos/page.tsx
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/supabase/get-current-user'

export default async function TodosPage() {
  // The (app) layout already invoked getCurrentUser() in this same render,
  // so this returns the cached user (no extra Supabase round-trip).
  const user = await getCurrentUser()
  if (!user) return null

  const supabase = await createClient()
  const { data: todos, error } = await supabase
    .from('todos')
    .select('id, title, done')
    .eq('owner', user.id)
    .order('created_at', { ascending: false })

  if (error) throw error

  return (
    <ul>
      {(todos ?? []).map((todo) => (
        <li key={todo.id}>{todo.title}</li>
      ))}
    </ul>
  )
}
```

Key points:

- `getCurrentUser()` is the canonical auth-check helper for Server Components and Server Actions — it wraps `supabase.auth.getUser()` in React's `cache()`, so repeated calls within one render share a round-trip.
- `await createClient()` is async because `cookies()` is async in Next 16. Use it directly when you need the Supabase client for queries; the user object comes from `getCurrentUser()`.
- Always `getUser()` semantics (which `getCurrentUser` uses internally), never `getSession()` — see [auth architecture](../architecture/auth.md).
- Errors **throw**; they propagate to the nearest `error.tsx`. See [conventions](../reference/conventions.md#errors).
- The pattern for protected pages overall lives in [adding-a-protected-page.md](./adding-a-protected-page.md).

### RLS is the security boundary

The `.eq('owner', user.id)` filter above is a **convenience**, not a security check. The real guarantee that user A can't read user B's todos comes from a Postgres **Row Level Security** policy on the `todos` table. The anon key the scaffold ships with respects RLS; without a policy, the query either returns everything (if RLS is off) or nothing (if RLS is on with no policy).

RLS is per-project — there's no scaffold-level pattern because the right policy depends on your schema. See Supabase's [Row Level Security guide](https://supabase.com/docs/guides/database/postgres/row-level-security) and design policies before you ship.

## Writing via a Server Action

Mutations go through Server Actions. The full walkthrough — `useActionState`, `useFormStatus`, error shape — is in [server-actions.md](./server-actions.md). The Supabase-specific bits are short:

```ts
'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/supabase/get-current-user'

export async function createTodo(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser()
  if (!user) return { status: 'error', message: 'Not authenticated' }

  // ...validate formData with Zod, then:
  const supabase = await createClient()
  const { error } = await supabase
    .from('todos')
    .insert({ owner: user.id, title: parsed.data.title })

  if (error) return { status: 'error', message: error.message }

  revalidatePath('/todos')
  return { status: 'success', message: 'Todo created' }
}
```

`.insert`, `.update`, and `.delete` follow the same shape — call `revalidatePath` afterwards so the Server Component cache reflects the change. The scaffold's worked example is [`app/(app)/settings/actions.ts`](../../app/(app)/settings/actions.ts) (which uses `auth.updateUser`, not a table query, but the surrounding pattern is identical).

## When to fetch from a Client Component

Most reads belong in a Server Component, with data passed down as props. The narrow set of reasons to fetch from a Client Component:

- **Realtime subscriptions** — `supabase.channel(...).on('postgres_changes', ...)`.
- **Optimistic UI** that needs to refetch after a local update.
- **User-driven queries** inside an already-client boundary (a search-as-you-type input, infinite scroll) where lifting the fetch into a parent Server Component isn't viable.

For the auth-status case (just "is there a user?"), use [`useUser`](../../hooks/use-user.ts) — see [custom-hooks.md](./custom-hooks.md). For arbitrary queries:

```tsx
'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export function LiveTodos() {
  const [todos, setTodos] = useState<Array<{ id: string; title: string }>>([])

  useEffect(() => {
    const supabase = createClient()
    supabase
      .from('todos')
      .select('id, title')
      .then(({ data }) => setTodos(data ?? []))
    // ...subscribe to realtime updates here if needed
  }, [])

  return <ul>{todos.map((t) => <li key={t.id}>{t.title}</li>)}</ul>
}
```

The browser client uses the same anon key and the same RLS policies as the server client — security still lives in Postgres.

## The service role key

The anon key the scaffold uses (`NEXT_PUBLIC_SUPABASE_ANON_KEY`) is **intended to be public**: it's bundled into the browser, and RLS does the security work. The **service role key** is different — it bypasses RLS entirely and is server-only.

The scaffold doesn't use a service role key. If a project needs one (admin scripts, jobs, cross-tenant reads), it belongs in [`lib/env/server.ts`](../../lib/env/server.ts) behind the `import 'server-only'` boundary, never imported into a Client Component, and only used with a deliberate reason — every call site is effectively bypassing your security model. See [ADR 0006 — `server-only` env boundary](../decisions/0006-server-only-env-boundary.md) for the boundary rationale.

## Generating database types

The scaffold ships a permissive stub at [`lib/types/database.ts`](../../lib/types/database.ts) so the rest of the codebase typechecks before a Supabase project is linked. As soon as you link a real schema, regenerate:

```bash
pnpm dlx supabase link --project-ref <your-project-ref>
pnpm db:types
```

`pnpm db:types` writes to a temp file and atomically renames into place — a failed run (network drop, auth error, schema fetch failure) leaves the existing types intact rather than truncating them. See [scripts.md](../reference/scripts.md) for the full script reference. After regeneration, `.from('todos')` and friends are fully typed and `.select()` columns are autocompleted.

## When to update this file

- When a new data-access pattern ships (e.g. realtime subscriptions, edge functions called from server code, a service-role usage convention).
- When `pnpm db:types` changes shape or output location.
- When the scaffold gains its first real table query — replace the pseudocode with a link to the actual file.
