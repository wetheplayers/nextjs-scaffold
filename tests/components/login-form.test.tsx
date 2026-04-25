import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// vi.mock factories are hoisted to the top of the file, so any variables they
// reference must also be hoisted via vi.hoisted(). Declaring spies inline below
// vi.mock() would crash with a ReferenceError.
const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
  signInWithPassword: vi.fn(),
  toastError: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}))

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({ auth: { signInWithPassword: mocks.signInWithPassword } }),
}))

vi.mock('sonner', () => ({
  toast: { error: mocks.toastError },
}))

import { LoginForm } from '@/components/auth/login-form'

describe('LoginForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('navigates to /dashboard on successful sign-in', async () => {
    mocks.signInWithPassword.mockResolvedValueOnce({ error: null })
    const user = userEvent.setup()
    render(<LoginForm />)

    await user.type(screen.getByLabelText(/email/i), 'paul@example.com')
    await user.type(screen.getByLabelText(/password/i), 'hunter2hunter2')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(mocks.signInWithPassword).toHaveBeenCalledWith({
      email: 'paul@example.com',
      password: 'hunter2hunter2',
    })
    expect(mocks.push).toHaveBeenCalledWith('/dashboard')
    expect(mocks.refresh).toHaveBeenCalled()
    expect(mocks.toastError).not.toHaveBeenCalled()
  })

  it('surfaces Supabase errors via toast and does not navigate', async () => {
    mocks.signInWithPassword.mockResolvedValueOnce({ error: { message: 'Invalid credentials' } })
    const user = userEvent.setup()
    render(<LoginForm />)

    await user.type(screen.getByLabelText(/email/i), 'paul@example.com')
    await user.type(screen.getByLabelText(/password/i), 'wrong-password')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(mocks.toastError).toHaveBeenCalledWith('Invalid credentials')
    expect(mocks.push).not.toHaveBeenCalled()
  })

  it('blocks submission and shows a validation message for an invalid email', async () => {
    const user = userEvent.setup()
    render(<LoginForm />)

    await user.type(screen.getByLabelText(/email/i), 'not-an-email')
    await user.type(screen.getByLabelText(/password/i), 'anything')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByText(/enter a valid email/i)).toBeInTheDocument()
    expect(mocks.signInWithPassword).not.toHaveBeenCalled()
  })
})
