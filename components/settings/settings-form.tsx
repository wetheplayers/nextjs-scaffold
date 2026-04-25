'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import { updateProfile, type ActionState } from '@/app/(app)/settings/actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" disabled={pending}>
      {pending ? 'Saving…' : 'Save'}
    </Button>
  )
}

interface SettingsFormProps {
  initialDisplayName: string
}

export function SettingsForm({ initialDisplayName }: SettingsFormProps) {
  const [state, formAction] = useActionState<ActionState, FormData>(updateProfile, {
    status: 'idle',
  })

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="display_name">Display name</Label>
        <Input
          id="display_name"
          name="display_name"
          type="text"
          autoComplete="nickname"
          defaultValue={initialDisplayName}
          maxLength={50}
        />
      </div>
      {state.status !== 'idle' && (
        <p
          aria-live="polite"
          className={
            state.status === 'error' ? 'text-destructive text-sm' : 'text-muted-foreground text-sm'
          }
        >
          {state.message}
        </p>
      )}
      <SubmitButton />
    </form>
  )
}
