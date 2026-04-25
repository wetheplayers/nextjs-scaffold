import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { NextRequest } from 'next/server'

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
}))

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn().mockResolvedValue({
    auth: { signOut: mocks.signOut },
  }),
}))

import { POST } from '@/app/auth/signout/route'

describe('POST /auth/signout', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    vi.clearAllMocks()
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
  })

  it('signs the user out and redirects home with status 303', async () => {
    mocks.signOut.mockResolvedValueOnce({ error: null })
    const request = new NextRequest('http://localhost/auth/signout', { method: 'POST' })

    const response = await POST(request)

    expect(mocks.signOut).toHaveBeenCalledTimes(1)
    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('http://localhost/')
    expect(consoleErrorSpy).not.toHaveBeenCalled()
  })

  it('still redirects when signOut returns an error and logs the failure', async () => {
    mocks.signOut.mockResolvedValueOnce({ error: { message: 'token expired' } })
    const request = new NextRequest('http://localhost/auth/signout', { method: 'POST' })

    const response = await POST(request)

    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('http://localhost/')
    expect(consoleErrorSpy).toHaveBeenCalledWith('signOut failed:', 'token expired')
  })
})
