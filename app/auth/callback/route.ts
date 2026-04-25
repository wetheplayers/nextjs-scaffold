import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Only accept relative same-origin paths. Rejects protocol-relative (//evil.com)
// and absolute-URL (https://evil.com) inputs that `new URL(next, request.url)`
// would otherwise resolve to an off-origin redirect.
export function safeRedirectPath(raw: string | null): string {
  if (!raw) return '/dashboard'
  return raw.startsWith('/') && !raw.startsWith('//') ? raw : '/dashboard'
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const next = safeRedirectPath(url.searchParams.get('next'))

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(new URL(next, request.url))
    }
    console.error('auth/callback exchangeCodeForSession failed:', error.message)
  }

  // Fallback: no code or exchange failed. The login page can later read
  // `?error=auth_callback` to surface a message — currently ignored.
  return NextResponse.redirect(new URL('/login?error=auth_callback', request.url))
}
