import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { error } = await supabase.auth.signOut()
  if (error) {
    // Surface for observability; still redirect — middleware's getUser()
    // will catch any lingering invalid session on the next protected request.
    console.error('signOut failed:', error.message)
  }
  return NextResponse.redirect(new URL('/', request.url), { status: 303 })
}
