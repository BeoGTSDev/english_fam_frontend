// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppError } from '../../../shared/errors/app-error'
import { useAuthSession } from './useAuthSession'

const profile = {
  profile_id: 'p1',
  role: 'STUDENT' as const,
  display_name: 'Learner',
  locale: 'en',
  account_status: 'ACTIVE' as const,
}
const api = () => ({
  login: vi.fn().mockResolvedValue({
    accessToken: 'private-token',
    expiresAt: Date.now() + 60000,
  }),
  profile: vi.fn().mockResolvedValue(profile),
  logout: vi.fn().mockResolvedValue(undefined),
})
afterEach(() => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})
describe('in-memory backend session lifecycle', () => {
  it('authorizes feature requests in memory, preserves permission denial and clears expired identity', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://localhost:3000/api/v1')
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ data: { session_id: null } }))
      .mockResolvedValueOnce(
        Response.json({ error: { code: 'FORBIDDEN' } }, { status: 403 }),
      )
      .mockResolvedValueOnce(
        Response.json({ error: { code: 'AUTH_REQUIRED' } }, { status: 401 }),
      )
    vi.stubGlobal('fetch', fetcher)
    const { result } = renderHook(() => useAuthSession(api()))
    await act(async () => {
      await result.current.signIn({ username: 'u', password: 'p' })
    })
    await expect(result.current.request('assessment/current')).resolves.toEqual(
      { data: { session_id: null } },
    )
    expect(
      new Headers(fetcher.mock.calls[0][1].headers).get('Authorization'),
    ).toBe('Bearer private-token')
    await act(async () => {
      await expect(
        result.current.request('admin/assessment-reviews'),
      ).rejects.toMatchObject({ kind: 'forbidden' })
    })
    expect(result.current.profile).toEqual(profile)
    await act(async () => {
      await expect(
        result.current.request('assessment/current'),
      ).rejects.toMatchObject({ kind: 'unauthenticated' })
    })
    expect(result.current.profile).toBeNull()
  })
  it('does not let an old failed logout overwrite a newly verified session', async () => {
    const backend = api()
    let reject!: (error: Error) => void
    backend.logout.mockImplementationOnce(
      () =>
        new Promise((_resolve, fail) => {
          reject = fail
        }),
    )
    const { result } = renderHook(() => useAuthSession(backend))
    await act(async () => {
      await result.current.signIn({ username: 'u', password: 'p' })
    })
    let logout!: Promise<void>
    act(() => {
      logout = result.current.signOut()
    })
    await act(async () => {
      await result.current.signIn({ username: 'u', password: 'p' })
    })
    await act(async () => {
      reject(new Error('outage'))
      await logout
    })
    expect(result.current.profile).toEqual(profile)
    expect(result.current.notice).toBeNull()
  })
  it.each(['unauthenticated', 'forbidden'] as const)(
    'clears identity after server %s on visibility revalidation',
    async (kind) => {
      const backend = api()
      const { result } = renderHook(() => useAuthSession(backend))
      await act(async () => {
        await result.current.signIn({ username: 'u', password: 'p' })
      })
      backend.profile.mockRejectedValueOnce(new AppError(kind, 'safe'))
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        value: 'visible',
      })
      await act(async () => {
        document.dispatchEvent(new Event('visibilitychange'))
      })
      expect(result.current.profile).toBeNull()
      expect(result.current.notice).toBe('ended')
    },
  )
  it('requires verified server profile before authentication and never persists credentials', async () => {
    const backend = api()
    const storage = vi.spyOn(Storage.prototype, 'setItem')
    const { result } = renderHook(() => useAuthSession(backend))
    await act(async () => {
      expect(
        await result.current.signIn({
          username: 'u@e.test',
          password: 'secret',
        }),
      ).toEqual({ ok: true })
    })
    expect(result.current.profile).toEqual(profile)
    expect(backend.profile).toHaveBeenCalledWith('private-token')
    expect(JSON.stringify(storage.mock.calls)).not.toContain('secret')
    expect(localStorage).toHaveLength(0)
    await act(async () => {
      await result.current.signOut()
    })
    expect(result.current.profile).toBeNull()
    expect(backend.logout).toHaveBeenCalledWith('private-token')
  })
  it('revokes an issued token when profile verification fails', async () => {
    const backend = api()
    backend.profile.mockRejectedValue(new AppError('forbidden', 'safe'))
    const { result } = renderHook(() => useAuthSession(backend))
    await act(async () => {
      expect(
        (await result.current.signIn({ username: 'u', password: 'p' })).ok,
      ).toBe(false)
    })
    expect(result.current.profile).toBeNull()
    expect(backend.logout).toHaveBeenCalledWith('private-token')
  })
  it('clears profile at authoritative expiry', async () => {
    vi.useFakeTimers()
    const backend = api()
    const { result } = renderHook(() => useAuthSession(backend))
    await act(async () => {
      await result.current.signIn({ username: 'u', password: 'p' })
    })
    act(() => {
      vi.advanceTimersByTime(60001)
    })
    expect(result.current.profile).toBeNull()
    expect(result.current.notice).toBe('expired')
  })
  it('clears local identity even when server logout fails', async () => {
    const backend = api()
    backend.logout.mockRejectedValue(
      new AppError('retryable-dependency', 'safe'),
    )
    const { result } = renderHook(() => useAuthSession(backend))
    await act(async () => {
      await result.current.signIn({ username: 'u', password: 'p' })
    })
    await act(async () => {
      await result.current.signOut()
    })
    expect(result.current.profile).toBeNull()
    expect(result.current.notice).toBe('sign-out-unconfirmed')
  })
  it('ignores late login after sign-out and revokes the late session', async () => {
    const backend = api()
    let resolve!: (value: typeof profile) => void
    backend.profile.mockImplementation(
      () =>
        new Promise((done) => {
          resolve = done
        }),
    )
    const { result } = renderHook(() => useAuthSession(backend))
    let login!: Promise<unknown>
    await act(async () => {
      login = result.current.signIn({ username: 'u', password: 'p' })
      await Promise.resolve()
    })
    await act(async () => {
      await result.current.signOut()
      resolve(profile)
      await login
    })
    expect(result.current.profile).toBeNull()
    expect(backend.logout).toHaveBeenCalledWith('private-token')
  })
  it.each(['unauthenticated', 'retryable-dependency'] as const)(
    'classifies login denial %s safely',
    async (kind) => {
      const backend = api()
      backend.login.mockRejectedValue(new AppError(kind, 'safe'))
      const { result } = renderHook(() => useAuthSession(backend))
      await act(async () => {
        expect(
          await result.current.signIn({ username: 'u', password: 'p' }),
        ).toEqual({
          ok: false,
          reason:
            kind === 'unauthenticated' ? 'invalid-credentials' : 'unavailable',
        })
      })
    },
  )
})

describe('a session that is still open', () => {
  const month = 30 * 24 * 60 * 60 * 1000
  const token = 'a'.repeat(64)
  const keeping = (role: 'STUDENT' | 'GUARDIAN' = 'STUDENT') => ({
    ...api(),
    login: vi.fn().mockImplementation(async () => ({
      accessToken: token,
      expiresAt: Date.now() + month,
    })),
    profile: vi.fn().mockResolvedValue({ ...profile, role }),
  })
  const signIn = async (backend: ReturnType<typeof keeping>, keep = true) => {
    const hook = renderHook(() => useAuthSession(backend))
    await act(async () => {
      await hook.result.current.signIn({ username: 'u', password: 'p', keep })
    })
    return hook
  }
  const reopen = async (backend: ReturnType<typeof keeping>) => {
    cleanup()
    const hook = renderHook(() => useAuthSession(backend))
    await act(async () => {})
    return hook
  }

  it('is let in again without a password until signing out', async () => {
    const backend = keeping()
    await signIn(backend)
    const { result } = await reopen(backend)
    expect(result.current.profile).toEqual(profile)
    expect(result.current.opening).toBeNull()
    expect(backend.login).toHaveBeenCalledOnce()
    await act(async () => result.current.signOut())
    expect(backend.logout).toHaveBeenCalledWith(token)
    expect(localStorage).toHaveLength(0)
    expect((await reopen(backend)).result.current.profile).toBeNull()
  })
  it.each([
    ['a parent', 'GUARDIAN', true],
    ['a Student without the wish', 'STUDENT', false],
  ] as const)('lives through a reload for %s', async (_, role, keep) => {
    const backend = keeping(role)
    await signIn(backend, keep)
    const { result } = await reopen(backend)
    expect(result.current.profile?.role).toBe(role)
    expect(backend.login).toHaveBeenCalledOnce()
    await act(async () => result.current.signOut())
    expect(sessionStorage).toHaveLength(0)
  })
  it('keeps nothing on the device for a parent, or without the wish', async () => {
    await signIn(keeping('GUARDIAN'))
    expect(localStorage).toHaveLength(0)
    await signIn(keeping(), false)
    expect(localStorage).toHaveLength(0)
  })
  it('is signed out when the server ended the session', async () => {
    const backend = keeping()
    await signIn(backend)
    backend.profile.mockRejectedValue(new AppError('unauthenticated', 'Ended.'))
    const { result } = await reopen(backend)
    expect(result.current.profile).toBeNull()
    expect(result.current.notice).toBe('ended')
    expect(localStorage).toHaveLength(0)
  })
  it('does not touch what another tab kept', async () => {
    const backend = keeping()
    const { result } = await signIn(backend)
    const newer = JSON.stringify({
      accessToken: 'c'.repeat(64),
      expiresAt: Date.now() + month,
    })
    localStorage.setItem('englishfam.student-session.v1', newer)
    await act(async () => result.current.signOut())
    expect(localStorage.getItem('englishfam.student-session.v1')).toBe(newer)
  })
  it('can try again after a lost connection', async () => {
    const backend = keeping()
    await signIn(backend)
    backend.profile.mockRejectedValueOnce(
      new AppError('retryable-dependency', 'Offline.'),
    )
    const { result } = await reopen(backend)
    expect(result.current.opening).toBe('failed')
    await act(async () => result.current.open())
    expect(result.current.profile).toEqual(profile)
  })
  it('stays signed in although a month is longer than a browser timer', async () => {
    vi.useFakeTimers()
    const { result } = await signIn(keeping())
    await act(async () => vi.advanceTimersByTime(60_000))
    expect(result.current.profile).toEqual(profile)
  })
})
