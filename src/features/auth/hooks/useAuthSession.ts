import { useCallback, useEffect, useRef, useState } from 'react'
import { AppError } from '../../../shared/errors/app-error'
import {
  apiRequest,
  type AuthorizedApiRequest,
} from '../../../shared/api/api-client'
import {
  authApi,
  type BackendSession,
  type SessionProfile,
} from '../api/auth-api'
import type { SignInHandler } from '../auth.types'
import type { SessionNoticeCode } from '../components/SessionNotice'
import { keptSession } from '../kept-session'

/** Browsers cannot count further and would end a longer wait at once. */
const longestTimerMs = 2 ** 31 - 1
const refused = (error: unknown) =>
  error instanceof AppError &&
  ['unauthenticated', 'forbidden'].includes(error.kind)

export function useAuthSession(api = authApi) {
  const [profile, setProfile] = useState<SessionProfile | null>(null)
  const [notice, setNotice] = useState<SessionNoticeCode | null>(null)
  /** Somebody who is still signed in is being let in again. */
  const [opening, setOpening] = useState<'waiting' | 'failed' | null>(() =>
    keptSession.read() ? 'waiting' : null,
  )
  const session = useRef<BackendSession | null>(null)
  const generation = useRef(0)
  const pending = useRef(false)
  const clear = useCallback((message: SessionNoticeCode | null = null) => {
    generation.current++
    keptSession.forget(session.current)
    session.current = null
    setProfile(null)
    setOpening(null)
    setNotice(message)
  }, [])

  const open = useCallback(async () => {
    const kept = keptSession.read()
    if (!kept) return setOpening(null)
    setOpening('waiting')
    const revision = ++generation.current
    session.current = kept
    try {
      const verified = await api.profile(kept.accessToken)
      if (generation.current !== revision) return
      setProfile(verified)
      setOpening(null)
    } catch (error) {
      if (generation.current !== revision) return
      if (refused(error)) clear('ended')
      else setOpening('failed')
    }
  }, [api, clear])
  useEffect(() => void open(), [open])

  const signIn: SignInHandler = async ({ username, password, keep }) => {
    if (pending.current) return { ok: false, reason: 'unavailable' }
    pending.current = true
    const revision = ++generation.current
    let issued: BackendSession | undefined
    try {
      issued = await api.login(username, password, keep)
      const verified = await api.profile(issued.accessToken)
      if (generation.current !== revision || issued.expiresAt <= Date.now()) {
        void api.logout(issued.accessToken).catch(() => {})
        return { ok: false, reason: 'unavailable' }
      }
      session.current = issued
      keptSession.write(issued, Boolean(keep) && verified.role === 'STUDENT')
      setProfile(verified)
      setNotice(null)
      return { ok: true }
    } catch (error) {
      if (issued) void api.logout(issued.accessToken).catch(() => {})
      return {
        ok: false,
        reason:
          error instanceof AppError && error.kind === 'unauthenticated'
            ? 'invalid-credentials'
            : 'unavailable',
      }
    } finally {
      pending.current = false
    }
  }

  const signOut = async () => {
    const token = session.current?.accessToken
    clear()
    const revision = generation.current
    if (!token) return
    try {
      await api.logout(token)
    } catch (error) {
      if (generation.current === revision && !refused(error))
        setNotice('sign-out-unconfirmed')
    }
  }
  const request: AuthorizedApiRequest = useCallback(
    async <T>(path: string, init: RequestInit = {}): Promise<T> => {
      if (init.signal?.aborted)
        throw new AppError(
          'retryable-dependency',
          'The request was cancelled.',
          { code: 'REQUEST_CANCELLED' },
        )
      const active = session.current,
        revision = generation.current
      if (!active || active.expiresAt <= Date.now()) {
        clear('expired')
        throw new AppError('unauthenticated', 'Authentication is required.')
      }
      const headers = new Headers(init.headers)
      headers.set('Authorization', `Bearer ${active.accessToken}`)
      try {
        const value = await apiRequest<T>(path, { ...init, headers })
        if (generation.current !== revision)
          throw new AppError('unauthenticated', 'Authentication is required.')
        return value
      } catch (error) {
        if (
          generation.current === revision &&
          error instanceof AppError &&
          error.kind === 'unauthenticated'
        )
          clear('ended')
        throw error
      }
    },
    [clear],
  )

  useEffect(() => {
    const active = session.current
    if (!active || !profile) return
    const revision = generation.current
    const expire = () => {
      if (generation.current === revision) clear('expired')
    }
    const left = Math.max(0, active.expiresAt - Date.now())
    const timer =
      left > longestTimerMs ? undefined : window.setTimeout(expire, left)
    const revalidate = async () => {
      if (document.visibilityState !== 'visible') return
      if (active.expiresAt <= Date.now()) {
        expire()
        return
      }
      try {
        const current = await api.profile(active.accessToken)
        if (generation.current === revision) {
          setProfile((previous) =>
            previous && JSON.stringify(previous) === JSON.stringify(current)
              ? previous
              : current,
          )
          setNotice(null)
        }
      } catch (error) {
        if (generation.current !== revision) return
        if (refused(error)) clear('ended')
        else setNotice('unverified')
      }
    }
    document.addEventListener('visibilitychange', revalidate)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', revalidate)
    }
  }, [api, clear, profile])

  useEffect(
    () => () => {
      generation.current++
      session.current = null
    },
    [],
  )
  return { profile, notice, opening, open, signIn, signOut, request }
}
