import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { clientEnv } from '@/lib/env/client'

// Importing clientEnv (not serverEnv) here is intentional: the SSR Supabase
// client only needs the URL + anon key, both of which are public. Using
// serverEnv would force lib/env/server.ts to re-declare those fields, which
// duplicates the schema and risks the two getting out of sync.
export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            )
          } catch {
            // Called from a Server Component — cookies() is read-only there.
            // Middleware refreshes cookies; this branch is an expected no-op.
          }
        },
      },
    },
  )
}
