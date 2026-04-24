import { LogoutButton } from '@/components/auth/logout-button'

export default function DashboardPage() {
  return (
    <section className="space-y-6 py-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          You&apos;re signed in. This is a protected route.
        </p>
      </div>
      <LogoutButton />
    </section>
  )
}
