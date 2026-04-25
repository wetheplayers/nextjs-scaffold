import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

describe('lib/env/client', () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    vi.resetModules()
    process.env = { ...originalEnv }
  })

  afterEach(() => {
    process.env = originalEnv
  })

  it('parses valid client env vars', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'valid-anon-key'

    const { clientEnv } = await import('@/lib/env/client')

    expect(clientEnv.NEXT_PUBLIC_SUPABASE_URL).toBe('https://example.supabase.co')
    expect(clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBe('valid-anon-key')
  })

  it('throws a readable error on missing NEXT_PUBLIC_SUPABASE_URL', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'x'

    await expect(import('@/lib/env/client')).rejects.toThrow(/NEXT_PUBLIC_SUPABASE_URL/)
  })

  it('throws on malformed URL, naming the offending field', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'not-a-url'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'x'

    await expect(import('@/lib/env/client')).rejects.toThrow(/NEXT_PUBLIC_SUPABASE_URL/)
  })

  it('defaults NEXT_PUBLIC_SITE_URL to http://localhost:3000 when unset', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'x'
    delete process.env.NEXT_PUBLIC_SITE_URL

    const { clientEnv } = await import('@/lib/env/client')

    expect(clientEnv.NEXT_PUBLIC_SITE_URL).toBe('http://localhost:3000')
  })

  it('accepts a configured NEXT_PUBLIC_SITE_URL', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'x'
    process.env.NEXT_PUBLIC_SITE_URL = 'https://app.example.com'

    const { clientEnv } = await import('@/lib/env/client')

    expect(clientEnv.NEXT_PUBLIC_SITE_URL).toBe('https://app.example.com')
  })

  it('throws on a malformed NEXT_PUBLIC_SITE_URL', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'x'
    process.env.NEXT_PUBLIC_SITE_URL = 'not-a-url'

    await expect(import('@/lib/env/client')).rejects.toThrow(/NEXT_PUBLIC_SITE_URL/)
  })
})

describe('lib/env/server', () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    vi.resetModules()
    process.env = { ...originalEnv }
  })

  afterEach(() => {
    process.env = originalEnv
  })

  it('defaults NODE_ENV to development when not set', async () => {
    delete (process.env as Record<string, string | undefined>).NODE_ENV

    const { serverEnv } = await import('@/lib/env/server')

    expect(serverEnv.NODE_ENV).toBe('development')
  })

  it('accepts NODE_ENV="test"', async () => {
    ;(process.env as Record<string, string>)['NODE_ENV'] = 'test'

    const { serverEnv } = await import('@/lib/env/server')

    expect(serverEnv.NODE_ENV).toBe('test')
  })

  it('accepts NODE_ENV="production"', async () => {
    ;(process.env as Record<string, string>)['NODE_ENV'] = 'production'

    const { serverEnv } = await import('@/lib/env/server')

    expect(serverEnv.NODE_ENV).toBe('production')
  })
})
