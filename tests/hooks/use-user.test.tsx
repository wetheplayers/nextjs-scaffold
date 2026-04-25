import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'

// vi.mock factories are hoisted to the top of the file, so any variables they
// reference must also be hoisted via vi.hoisted(). Declaring spies inline below
// vi.mock() would crash with a ReferenceError.
const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  onAuthStateChange: vi.fn(),
  unsubscribe: vi.fn(),
}))

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getUser: mocks.getUser,
      onAuthStateChange: mocks.onAuthStateChange,
    },
  }),
}))

import { useUser } from '@/hooks/use-user'

const fakeUser = { id: 'user-1', email: 'test@example.com' } as import('@supabase/supabase-js').User

describe('useUser', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Default: onAuthStateChange returns a subscription object with unsubscribe
    mocks.onAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: mocks.unsubscribe } },
    })
  })

  it('starts with { user: null, loading: true } before getUser resolves', () => {
    // getUser never resolves in this test
    mocks.getUser.mockReturnValue(new Promise(() => {}))
    const { result } = renderHook(() => useUser())

    expect(result.current.user).toBeNull()
    expect(result.current.loading).toBe(true)
  })

  it('sets user and loading:false after getUser resolves with a user', async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: fakeUser } })
    const { result } = renderHook(() => useUser())

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    expect(result.current.user).toEqual(fakeUser)
  })

  it('sets user:null and loading:false after getUser resolves with null', async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: null } })
    const { result } = renderHook(() => useUser())

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    expect(result.current.user).toBeNull()
  })

  it('updates user when a SIGNED_IN auth state change event fires', async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: null } })

    let capturedCallback: Parameters<typeof mocks.onAuthStateChange>[0] | null = null
    mocks.onAuthStateChange.mockImplementation((cb) => {
      capturedCallback = cb
      return { data: { subscription: { unsubscribe: mocks.unsubscribe } } }
    })

    const { result } = renderHook(() => useUser())

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    expect(result.current.user).toBeNull()

    // Simulate SIGNED_IN event
    capturedCallback?.('SIGNED_IN', { user: fakeUser } as import('@supabase/supabase-js').Session)

    await waitFor(() => {
      expect(result.current.user).toEqual(fakeUser)
    })
  })

  it('updates user when a SIGNED_OUT auth state change event fires', async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: fakeUser } })

    let capturedCallback: Parameters<typeof mocks.onAuthStateChange>[0] | null = null
    mocks.onAuthStateChange.mockImplementation((cb) => {
      capturedCallback = cb
      return { data: { subscription: { unsubscribe: mocks.unsubscribe } } }
    })

    const { result } = renderHook(() => useUser())

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    // Simulate SIGNED_OUT event
    capturedCallback?.('SIGNED_OUT', null)

    await waitFor(() => {
      expect(result.current.user).toBeNull()
    })
  })

  // USER_UPDATED fires after auth.updateUser() — e.g. the /settings server
  // action edits the display name. Sibling Client Components rendering user
  // info must reflect the change without waiting for a router refresh.
  it('updates user when a USER_UPDATED auth state change event fires', async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: fakeUser } })

    let capturedCallback: Parameters<typeof mocks.onAuthStateChange>[0] | null = null
    mocks.onAuthStateChange.mockImplementation((cb) => {
      capturedCallback = cb
      return { data: { subscription: { unsubscribe: mocks.unsubscribe } } }
    })

    const { result } = renderHook(() => useUser())

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    const updatedUser = {
      ...fakeUser,
      user_metadata: { display_name: 'New Name' },
    } as import('@supabase/supabase-js').User

    capturedCallback?.('USER_UPDATED', {
      user: updatedUser,
    } as import('@supabase/supabase-js').Session)

    await waitFor(() => {
      expect(result.current.user).toEqual(updatedUser)
    })
  })

  it('calls unsubscribe on unmount', async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: null } })
    const { unmount } = renderHook(() => useUser())

    await waitFor(() => {
      expect(mocks.onAuthStateChange).toHaveBeenCalled()
    })

    unmount()

    expect(mocks.unsubscribe).toHaveBeenCalledOnce()
  })
})
