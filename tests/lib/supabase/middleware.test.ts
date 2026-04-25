import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

// vi.mock factories are hoisted to the top of the file, so any variables they
// reference must also be hoisted via vi.hoisted(). Declaring spies inline below
// vi.mock() would crash with a ReferenceError.
const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  createServerClient: vi.fn(),
}))

// Stub clientEnv so the real lib/env/client.ts (which throws on missing
// NEXT_PUBLIC_* values) is bypassed. Vitest only forwards VITE_* env vars by
// default, so the production env loader can't see Supabase values from .env.local.
vi.mock('@/lib/env/client', () => ({
  clientEnv: {
    NEXT_PUBLIC_SUPABASE_URL: 'https://test.supabase.co',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test-anon-key',
  },
}))

vi.mock('@supabase/ssr', () => ({
  createServerClient: mocks.createServerClient,
}))

import { updateSession } from '@/lib/supabase/middleware'

type CookiesAdapter = {
  getAll: () => Array<{ name: string; value: string }>
  setAll: (cookies: Array<{ name: string; value: string; options?: unknown }>) => void
}

function getAdapter(): CookiesAdapter {
  const call = mocks.createServerClient.mock.calls[0]
  if (!call) throw new Error('createServerClient was not called')
  return call[2].cookies as CookiesAdapter
}

describe('updateSession', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.createServerClient.mockImplementation(() => ({
      auth: { getUser: mocks.getUser },
    }))
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null })
  })

  it('forces a session refresh by calling getUser() exactly once', async () => {
    const request = new NextRequest('http://localhost/dashboard')

    await updateSession(request)

    expect(mocks.getUser).toHaveBeenCalledTimes(1)
  })

  it('passes the public Supabase URL and anon key into createServerClient', async () => {
    const request = new NextRequest('http://localhost/dashboard')

    await updateSession(request)

    expect(mocks.createServerClient).toHaveBeenCalledWith(
      expect.stringMatching(/^https?:\/\//),
      expect.any(String),
      expect.objectContaining({
        cookies: expect.objectContaining({
          getAll: expect.any(Function),
          setAll: expect.any(Function),
        }),
      }),
    )
  })

  it('returns a response object with cookies that downstream middleware can read', async () => {
    const request = new NextRequest('http://localhost/dashboard')

    const response = await updateSession(request)

    expect(response).toBeDefined()
    expect(response.cookies).toBeDefined()
    expect(typeof response.headers.get).toBe('function')
  })

  it('cookie adapter getAll exposes incoming request cookies to the SSR client', async () => {
    const request = new NextRequest('http://localhost/dashboard', {
      headers: { cookie: 'sb-access-token=incoming-token' },
    })

    await updateSession(request)

    const cookies = getAdapter().getAll()
    expect(cookies).toContainEqual(
      expect.objectContaining({ name: 'sb-access-token', value: 'incoming-token' }),
    )
  })

  it('rotated cookies (set by the SSR client during getUser) propagate to the response', async () => {
    // The SSR client calls cookies.setAll inside getUser when it rotates a
    // session. The returned response must carry those cookies, otherwise the
    // browser never sees the new tokens and gets logged out next request.
    mocks.getUser.mockImplementationOnce(async () => {
      getAdapter().setAll([
        { name: 'sb-access-token', value: 'rotated', options: { httpOnly: true, path: '/' } },
      ])
      return { data: { user: { id: 'u1' } }, error: null }
    })
    const request = new NextRequest('http://localhost/dashboard')

    const response = await updateSession(request)

    expect(response.cookies.get('sb-access-token')?.value).toBe('rotated')
    // ...and they should also be reflected on the request so any code further
    // down the proxy chain sees the rotated value.
    expect(request.cookies.get('sb-access-token')?.value).toBe('rotated')
  })
})
