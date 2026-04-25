import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'

// vi.mock factories are hoisted to the top of the file, so any variables they
// reference must also be hoisted via vi.hoisted(). Declaring spies inline below
// vi.mock() would crash with a ReferenceError.
const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  redirect: vi.fn((path: string) => {
    // Mimic the real next/navigation contract: redirect() never returns; it
    // throws a special marker so the rendering pipeline aborts. Tests that
    // hit the unauth branch must therefore assert the call rejects.
    throw Object.assign(new Error('NEXT_REDIRECT'), {
      digest: `NEXT_REDIRECT;replace;${path}`,
    })
  }),
}))

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn().mockResolvedValue({
    auth: { getUser: mocks.getUser },
  }),
}))

vi.mock('next/navigation', () => ({
  redirect: mocks.redirect,
}))

import AppLayout from '@/app/(app)/layout'

describe('(app)/layout AppLayout', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('redirects unauthenticated users to /login', async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: null } })

    await expect(AppLayout({ children: <p>protected content</p> })).rejects.toThrow('NEXT_REDIRECT')

    expect(mocks.redirect).toHaveBeenCalledWith('/login')
    expect(mocks.redirect).toHaveBeenCalledTimes(1)
  })

  it('renders children and the user email when authenticated', async () => {
    mocks.getUser.mockResolvedValueOnce({
      data: { user: { id: 'u1', email: 'paul@example.com' } },
    })

    const tree = await AppLayout({ children: <p>protected content</p> })
    render(tree)

    expect(screen.getByText('protected content')).toBeInTheDocument()
    expect(screen.getByText('paul@example.com')).toBeInTheDocument()
    expect(mocks.redirect).not.toHaveBeenCalled()
  })

  it('exposes the Dashboard and Settings nav links to authenticated users', async () => {
    mocks.getUser.mockResolvedValueOnce({
      data: { user: { id: 'u1', email: 'paul@example.com' } },
    })

    const tree = await AppLayout({ children: <p>x</p> })
    render(tree)

    expect(screen.getByRole('link', { name: /dashboard/i })).toHaveAttribute('href', '/dashboard')
    expect(screen.getByRole('link', { name: /settings/i })).toHaveAttribute('href', '/settings')
  })

  it('falls back to "Account" when the user has no email', async () => {
    mocks.getUser.mockResolvedValueOnce({
      data: { user: { id: 'u1', email: null } },
    })

    const tree = await AppLayout({ children: <p>x</p> })
    render(tree)

    expect(screen.getByText('Account')).toBeInTheDocument()
  })
})
