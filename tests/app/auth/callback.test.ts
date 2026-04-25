import { describe, it, expect, vi, beforeEach } from 'vitest'

// vi.mock factories are hoisted to the top of the file, so any variables they
// reference must also be hoisted via vi.hoisted(). Declaring spies inline below
// vi.mock() would crash with a ReferenceError.
const mocks = vi.hoisted(() => ({
  exchangeCodeForSession: vi.fn(),
}))

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn().mockResolvedValue({
    auth: { exchangeCodeForSession: mocks.exchangeCodeForSession },
  }),
}))

import { safeRedirectPath, GET } from '@/app/auth/callback/route'

// ---------------------------------------------------------------------------
// Unit tests: safeRedirectPath
// ---------------------------------------------------------------------------

describe('safeRedirectPath', () => {
  it.each([
    // Falsy / empty inputs fall back to /dashboard
    [null, '/dashboard'],
    ['', '/dashboard'],

    // Valid relative paths are passed through
    ['/foo', '/foo'],
    ['/foo/bar?baz=1', '/foo/bar?baz=1'],
    ['/', '/'],

    // Protocol-relative URLs are rejected
    ['//evil.com', '/dashboard'],
    ['///evil.com', '/dashboard'],

    // Absolute URLs are rejected
    ['https://evil.com', '/dashboard'],
    ['http://evil.com/path', '/dashboard'],

    // Paths without a leading slash are rejected
    ['foo', '/dashboard'],
    ['../etc/passwd', '/dashboard'],

    // Backslash variants are rejected (no leading /)
    ['\\\\evil.com', '/dashboard'],
  ] as const)('safeRedirectPath(%j) → %j', (input, expected) => {
    expect(safeRedirectPath(input)).toBe(expected)
  })
})

// ---------------------------------------------------------------------------
// Integration tests: GET /auth/callback
// ---------------------------------------------------------------------------

describe('GET /auth/callback', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('redirects to the safe `next` path on successful code exchange', async () => {
    mocks.exchangeCodeForSession.mockResolvedValueOnce({ error: null })

    const req = new Request('http://localhost/auth/callback?code=abc&next=/foo')
    const res = await GET(req as Parameters<typeof GET>[0])

    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe('http://localhost/foo')
  })

  it('redirects to /dashboard (not the attacker origin) when `next` is a malicious absolute URL', async () => {
    mocks.exchangeCodeForSession.mockResolvedValueOnce({ error: null })

    const req = new Request('http://localhost/auth/callback?code=abc&next=https://evil.com')
    const res = await GET(req as Parameters<typeof GET>[0])

    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe('http://localhost/dashboard')
  })

  it('redirects to /login?error=auth_callback when `code` is missing', async () => {
    const req = new Request('http://localhost/auth/callback?next=/foo')
    const res = await GET(req as Parameters<typeof GET>[0])

    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe('http://localhost/login?error=auth_callback')
    expect(mocks.exchangeCodeForSession).not.toHaveBeenCalled()
  })

  it('redirects to /login?error=auth_callback when exchangeCodeForSession returns an error', async () => {
    mocks.exchangeCodeForSession.mockResolvedValueOnce({
      error: { message: 'invalid code' },
    })

    const req = new Request('http://localhost/auth/callback?code=bad&next=/foo')
    const res = await GET(req as Parameters<typeof GET>[0])

    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe('http://localhost/login?error=auth_callback')
  })
})
