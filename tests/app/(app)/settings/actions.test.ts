import { describe, it, expect, vi, beforeEach } from 'vitest'

// vi.mock factories are hoisted to the top of the file, so any variables they
// reference must also be hoisted via vi.hoisted(). Declaring spies inline below
// vi.mock() would crash with a ReferenceError.
const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  updateUser: vi.fn(),
  revalidatePath: vi.fn(),
}))

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn().mockResolvedValue({
    auth: { getUser: mocks.getUser, updateUser: mocks.updateUser },
  }),
}))

vi.mock('next/cache', () => ({
  revalidatePath: mocks.revalidatePath,
}))

import { updateProfile, type ActionState } from '@/app/(app)/settings/actions'

const idle: ActionState = { status: 'idle' }

describe('updateProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns Not authenticated when there is no user', async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: null } })

    const formData = new FormData()
    formData.set('display_name', 'Paul')

    const result = await updateProfile(idle, formData)

    expect(result).toEqual({ status: 'error', message: 'Not authenticated' })
    expect(mocks.updateUser).not.toHaveBeenCalled()
    expect(mocks.revalidatePath).not.toHaveBeenCalled()
  })

  it('returns a validation error when display_name is empty', async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: { id: 'u1' } } })

    const formData = new FormData()
    formData.set('display_name', '')

    const result = await updateProfile(idle, formData)

    expect(result).toEqual({
      status: 'error',
      message: 'Display name is required',
    })
    expect(mocks.updateUser).not.toHaveBeenCalled()
    expect(mocks.revalidatePath).not.toHaveBeenCalled()
  })

  it('returns a validation error when display_name is longer than 50 characters', async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: { id: 'u1' } } })

    const formData = new FormData()
    formData.set('display_name', 'a'.repeat(51))

    const result = await updateProfile(idle, formData)

    expect(result).toEqual({
      status: 'error',
      message: 'Display name must be 50 characters or fewer',
    })
    expect(mocks.updateUser).not.toHaveBeenCalled()
    expect(mocks.revalidatePath).not.toHaveBeenCalled()
  })

  it('returns the supabase error message when updateUser fails', async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: { id: 'u1' } } })
    mocks.updateUser.mockResolvedValueOnce({ error: { message: 'something broke' } })

    const formData = new FormData()
    formData.set('display_name', 'Paul')

    const result = await updateProfile(idle, formData)

    expect(result).toEqual({ status: 'error', message: 'something broke' })
    expect(mocks.updateUser).toHaveBeenCalledWith({
      data: { display_name: 'Paul' },
    })
    expect(mocks.revalidatePath).not.toHaveBeenCalled()
  })

  it('returns success and revalidates /settings on a happy path', async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: { id: 'u1' } } })
    mocks.updateUser.mockResolvedValueOnce({ error: null })

    const formData = new FormData()
    formData.set('display_name', 'Paul')

    const result = await updateProfile(idle, formData)

    expect(result).toEqual({ status: 'success', message: 'Profile updated' })
    expect(mocks.updateUser).toHaveBeenCalledWith({
      data: { display_name: 'Paul' },
    })
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/settings')
  })
})
