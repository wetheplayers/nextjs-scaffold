import 'server-only'
import { cache } from 'react'
import { createClient } from './server'

// Per-request memoized auth check. React's `cache()` deduplicates calls
// inside a single Server Component render, so the (app) layout, any page
// under it, and any server action invoked during that render share one
// `supabase.auth.getUser()` round-trip.
//
// Note: this does NOT carry across requests, and does NOT span the
// `proxy.ts` session-refresh call (proxy runs in a separate request
// boundary before React rendering starts). Three call sites collapse to
// two network round-trips — the proxy refresh, and one shared auth check
// for the rest of the render.
export const getCurrentUser = cache(async () => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
})
