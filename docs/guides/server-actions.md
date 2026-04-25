# Server Actions

Server actions are async functions marked `'use server'` that run on the server, called directly from the client via a form or `startTransition`. Use them for data mutations (profile updates, creating records, etc.).

The auth forms in this scaffold call Supabase directly from the browser because the browser client needs `document.cookie` access to land the session. For everything else, prefer server actions.

## Worked example — `/settings` profile update

The `/settings` page lets a signed-in user update their display name. The full source is in:

- [`app/(app)/settings/actions.ts`](../../app/(app)/settings/actions.ts) — the server action
- [`components/settings/settings-form.tsx`](../../components/settings/settings-form.tsx) — the form component
- [`app/(app)/settings/page.tsx`](../../app/(app)/settings/page.tsx) — the page

### Action state shape

Server actions that back `useActionState` must accept `(prevState, formData)` and return a value on every code path. Define a discriminated union for the return type:

```ts
export type ActionState =
  | { status: 'idle' }
  | { status: 'success'; message: string }
  | { status: 'error'; message: string }
```

Export this type so the form component can import it.

### The action file

```ts
'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/supabase/get-current-user'

const displayNameSchema = z.object({
  display_name: z
    .string()
    .min(1, 'Display name is required')
    .max(50, 'Display name must be 50 characters or fewer'),
})

export async function updateProfile(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  // Defense-in-depth — server actions run in a separate request from the
  // page render, so the layout's auth gate does not protect this call.
  const user = await getCurrentUser()
  if (!user) return { status: 'error', message: 'Not authenticated' }

  const parsed = displayNameSchema.safeParse({
    display_name: formData.get('display_name'),
  })

  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Invalid input'
    return { status: 'error', message }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({
    data: { display_name: parsed.data.display_name },
  })

  if (error) return { status: 'error', message: error.message }

  revalidatePath('/settings')
  return { status: 'success', message: 'Profile updated' }
}
```

Key points:
- **Every code path returns an `ActionState`** — no implicit `undefined`.
- **`getCurrentUser()` first** — defense-in-depth even if a layout already guards the route. The helper wraps `supabase.auth.getUser()` in React's `cache()` so repeated calls within a render are free; in an action (which is its own request), it runs once.
- **Zod validates FormData** — `formData.get(...)` returns `FormDataEntryValue | null`; Zod's `z.string()` accepts it but `safeParse` fails on null, giving a clean error message.
- **`revalidatePath`** invalidates the Server Component cache so the page re-renders with fresh data after a successful update.

### `useActionState` in the form component

```tsx
'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import { updateProfile, type ActionState } from '@/app/(app)/settings/actions'

export function SettingsForm({ initialDisplayName }: { initialDisplayName: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(
    updateProfile,
    { status: 'idle' },
  )

  return (
    <form action={formAction} className="space-y-4">
      <input name="display_name" defaultValue={initialDisplayName} />
      {state.status !== 'idle' && (
        <p aria-live="polite">
          {state.message}
        </p>
      )}
      <SubmitButton />
    </form>
  )
}
```

- `useActionState` is imported from `react` (React 19 — previously `useFormState` from `react-dom`).
- The `<form action={formAction}>` pattern enables progressive enhancement: the form works without JavaScript.
- `defaultValue` (not `value`) on the input so it is uncontrolled and survives re-renders with `state`.

### `useFormStatus` for the submit button

`useFormStatus` must live in a **child component** of the form, not in the same component that renders the `<form>`:

```tsx
function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" disabled={pending}>
      {pending ? 'Saving…' : 'Save'}
    </Button>
  )
}
```

### Auth check pattern

Every server action that mutates data must call `getUser()`, regardless of whether a layout above already redirected unauthenticated users. Layouts run at render time; actions can be invoked directly. See [auth architecture](../architecture/auth.md).

### Validation and user-facing errors

Validate with `z.safeParse` (not `z.parse`) so you can return an error `ActionState` without throwing. Map validation failures to human-readable strings that go into `state.message`. The `aria-live="polite"` region in the form announces them to screen readers.

## When to update this file

- When a new server action pattern ships (e.g. optimistic updates, streaming).
- When the `useActionState` / `useFormStatus` API changes.
