import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// vi.mock factories are hoisted to the top of the file, so any variables they
// reference must also be hoisted via vi.hoisted(). Declaring spies inline below
// vi.mock() would crash with a ReferenceError.
const mocks = vi.hoisted(() => ({
  signUp: vi.fn(),
  toastError: vi.fn(),
}))

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({ auth: { signUp: mocks.signUp } }),
}))

vi.mock('sonner', () => ({
  toast: { error: mocks.toastError },
}))

import { SignupForm } from '@/components/auth/signup-form'

describe('SignupForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows the success message after a successful signup', async () => {
    mocks.signUp.mockResolvedValueOnce({
      data: { user: { id: 'u1', email: 'a@b.co' } },
      error: null,
    })
    const user = userEvent.setup()
    render(<SignupForm />)

    await user.type(screen.getByLabelText(/email/i), 'a@b.co')
    await user.type(screen.getByLabelText(/password/i), 'hunter2hunter2')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(await screen.findByText(/check your email for a confirmation link/i)).toBeInTheDocument()
    expect(mocks.toastError).not.toHaveBeenCalled()
  })

  // Privacy preservation: when an email is already registered, Supabase
  // deliberately returns `{ data: { user: null }, error: null }` so the client
  // cannot distinguish a fresh signup from a re-attempt. The form must render
  // the same success message in both cases — surfacing a "user already exists"
  // toast would leak account existence to attackers performing email
  // enumeration. Do not "fix" this test by adding an already-registered branch.
  it('shows the same success message when the email is already registered (privacy preservation)', async () => {
    mocks.signUp.mockResolvedValueOnce({
      data: { user: null },
      error: null,
    })
    const user = userEvent.setup()
    render(<SignupForm />)

    await user.type(screen.getByLabelText(/email/i), 'taken@b.co')
    await user.type(screen.getByLabelText(/password/i), 'hunter2hunter2')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(await screen.findByText(/check your email for a confirmation link/i)).toBeInTheDocument()
    expect(mocks.toastError).not.toHaveBeenCalled()
  })

  it('surfaces Supabase errors via toast and does not show the success message', async () => {
    mocks.signUp.mockResolvedValueOnce({
      data: { user: null },
      error: { message: 'rate limit exceeded' },
    })
    const user = userEvent.setup()
    render(<SignupForm />)

    await user.type(screen.getByLabelText(/email/i), 'a@b.co')
    await user.type(screen.getByLabelText(/password/i), 'hunter2hunter2')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(mocks.toastError).toHaveBeenCalledWith('rate limit exceeded')
    expect(screen.queryByText(/check your email for a confirmation link/i)).not.toBeInTheDocument()
  })

  it('blocks submission and shows a validation message for an invalid email', async () => {
    const user = userEvent.setup()
    render(<SignupForm />)

    await user.type(screen.getByLabelText(/email/i), 'not-an-email')
    await user.type(screen.getByLabelText(/password/i), 'hunter2hunter2')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(await screen.findByText(/enter a valid email/i)).toBeInTheDocument()
    expect(mocks.signUp).not.toHaveBeenCalled()
  })

  it('blocks submission and shows a validation message for a short password', async () => {
    const user = userEvent.setup()
    render(<SignupForm />)

    await user.type(screen.getByLabelText(/email/i), 'a@b.co')
    await user.type(screen.getByLabelText(/password/i), 'short')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(await screen.findByText(/at least 8 characters/i)).toBeInTheDocument()
    expect(mocks.signUp).not.toHaveBeenCalled()
  })
})
