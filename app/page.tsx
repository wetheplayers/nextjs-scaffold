import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 p-8">
      <div className="max-w-2xl text-center">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          Next.js + Supabase Scaffold
        </h1>
        <p className="text-muted-foreground mt-4 text-lg">
          A pristine starting point. Authentication, type-safe environment variables, and a
          component kit — wired up and ready to build on.
        </p>
      </div>
      <div className="flex gap-3">
        <Button nativeButton={false} render={<Link href="/login">Log in</Link>} />
        <Button
          nativeButton={false}
          variant="outline"
          render={<Link href="/signup">Sign up</Link>}
        />
      </div>
    </main>
  )
}
