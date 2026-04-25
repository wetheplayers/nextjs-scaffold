'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/supabase/get-current-user'

export type ActionState =
  | { status: 'idle' }
  | { status: 'success'; message: string }
  | { status: 'error'; message: string }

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

  if (!user) {
    return { status: 'error', message: 'Not authenticated' }
  }

  const parsed = displayNameSchema.safeParse({
    display_name: formData.get('display_name'),
  })

  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Invalid input'
    return { status: 'error', message }
  }

  const { display_name } = parsed.data

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({
    data: { display_name },
  })

  if (error) {
    return { status: 'error', message: error.message }
  }

  revalidatePath('/settings')
  return { status: 'success', message: 'Profile updated' }
}
