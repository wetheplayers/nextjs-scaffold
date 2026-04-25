# Adding a Form

The scaffold has two form patterns. Choose the right one up front — they're difficult to swap later.

## Decision rule

**Use a server action by default.** Use the react-hook-form / client pattern only when you need to call a browser-only API (e.g. `document.cookie`, the Supabase browser client that writes session cookies).

| Situation | Pattern |
|-----------|---------|
| Updating a user profile, creating a record, any server-side mutation | Server action + `useActionState` |
| Auth (sign in, sign up) — Supabase must write cookies from the browser | react-hook-form + Zod + client |

## Pattern 1 — Server action form

Use for most data mutations. The form works without JavaScript (progressive enhancement). Validation happens on the server.

**Files to look at:**
- [`app/(app)/settings/actions.ts`](../../app/(app)/settings/actions.ts) — action definition
- [`components/settings/settings-form.tsx`](../../components/settings/settings-form.tsx) — form component
- [`docs/guides/server-actions.md`](./server-actions.md) — full walkthrough

**Skeleton:**

```ts
// app/(app)/your-feature/actions.ts
'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type ActionState =
  | { status: 'idle' }
  | { status: 'success'; message: string }
  | { status: 'error'; message: string }

const schema = z.object({ name: z.string().min(1, 'Name is required') })

export async function myAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { status: 'error', message: 'Not authenticated' }

  const parsed = schema.safeParse({ name: formData.get('name') })
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Invalid input' }
  }

  // ... perform mutation ...

  revalidatePath('/your-page')
  return { status: 'success', message: 'Saved' }
}
```

```tsx
// components/your-feature/your-form.tsx
'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import { myAction, type ActionState } from '@/app/(app)/your-feature/actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

function SubmitButton() {
  const { pending } = useFormStatus()
  return <Button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save'}</Button>
}

export function YourForm({ initialName }: { initialName: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(
    myAction,
    { status: 'idle' },
  )

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" defaultValue={initialName} />
      </div>
      {state.status !== 'idle' && (
        <p aria-live="polite" className={state.status === 'error' ? 'text-destructive text-sm' : 'text-muted-foreground text-sm'}>
          {state.message}
        </p>
      )}
      <SubmitButton />
    </form>
  )
}
```

Key points:
- `useFormStatus` must be in a **child component** of the `<form>`.
- Use `defaultValue` (not `value`) on inputs — they are uncontrolled.
- `aria-live="polite"` announces status changes to screen readers; only render it when there is a message.
- Use `z.safeParse` (not `z.parse`) so you can return an error state instead of throwing.

## Pattern 2 — Client-side mutation with react-hook-form

Use when the mutation must run in the browser (auth flows that write cookies via the browser Supabase client).

**File to look at:** [`components/auth/login-form.tsx`](../../components/auth/login-form.tsx)

**Skeleton:**

```tsx
'use client'

import { useForm } from 'react-hook-form'
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema'
import { z } from 'zod'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'

const schema = z.object({
  email: z.string().email('Enter a valid email'),
})

type Values = z.infer<typeof schema>

export function MyClientForm() {
  const form = useForm<Values>({
    resolver: standardSchemaResolver(schema),
    defaultValues: { email: '' },
  })

  const { isSubmitting } = form.formState

  async function onSubmit(values: Values) {
    try {
      // call browser API / Supabase browser client here
    } catch {
      toast.error('Something went wrong. Please try again.')
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
        <fieldset disabled={isSubmitting} className="space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="email" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className="w-full">
            {isSubmitting ? 'Submitting…' : 'Submit'}
          </Button>
        </fieldset>
      </form>
    </Form>
  )
}
```

Key points:
- `<fieldset disabled={isSubmitting}>` disables all inputs during submission — no per-field plumbing.
- `noValidate` on the form skips browser built-in validation (Zod handles it).
- Transient errors go to `toast.error`; persistent validation errors appear inline via `<FormMessage />`.
- `autoComplete` attributes are always required — see [conventions](../reference/conventions.md).

## When to update this file

- When a third form pattern is introduced.
- When the library for either pattern changes (e.g. react-hook-form version, resolver API).
