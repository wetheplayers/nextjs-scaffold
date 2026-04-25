import { getCurrentUser } from '@/lib/supabase/get-current-user'
import { SettingsForm } from '@/components/settings/settings-form'

export default async function SettingsPage() {
  // Memoized — the (app) layout already called this in the same render,
  // so this returns the cached user without a second Supabase round-trip.
  const user = await getCurrentUser()

  // The (app) layout redirects unauthenticated users, so user is non-null here.
  if (!user) {
    return null
  }

  const rawDisplayName: unknown = user.user_metadata?.display_name
  const displayName = typeof rawDisplayName === 'string' ? rawDisplayName : ''

  return (
    <section className="space-y-6 py-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1 text-sm">Manage your profile information.</p>
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium">Current display name</p>
        <p className="text-muted-foreground text-sm">
          {displayName !== '' ? displayName : 'Not set'}
        </p>
      </div>
      <SettingsForm initialDisplayName={displayName} />
    </section>
  )
}
