import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/supabase/get-current-user'

// cookies() already opts this into dynamic rendering; this export just makes the intent explicit.
export const dynamic = 'force-dynamic'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="mx-auto flex max-w-5xl items-center justify-between p-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-sm font-medium">
              Scaffold
            </Link>
            <nav className="flex items-center gap-3">
              <Link
                href="/dashboard"
                className="text-muted-foreground hover:text-foreground text-sm transition-colors"
              >
                Dashboard
              </Link>
              <Link
                href="/settings"
                className="text-muted-foreground hover:text-foreground text-sm transition-colors"
              >
                Settings
              </Link>
            </nav>
          </div>
          <p className="text-muted-foreground text-sm">{user.email ?? 'Account'}</p>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-4">{children}</main>
    </div>
  )
}
