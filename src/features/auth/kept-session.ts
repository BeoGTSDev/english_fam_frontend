import type { BackendSession } from './api/auth-api'

const KEY = 'englishfam.student-session.v1'

/**
 * Where a Student who asked to stay signed in is remembered on this device.
 * The server decides how long the session lasts and can end it at any time.
 */
export const keptSession = {
  read(): BackendSession | null {
    try {
      const saved = JSON.parse(window.localStorage.getItem(KEY) ?? 'null')
      if (
        /^[a-f0-9]{64}$/.test(saved?.accessToken) &&
        saved.expiresAt > Date.now()
      )
        return { accessToken: saved.accessToken, expiresAt: saved.expiresAt }
    } catch {
      // Browser storage is blocked or holds something else.
    }
    return null
  },
  write(session: BackendSession) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(session))
    } catch {
      // The session still works until the page is closed.
    }
  },
  /** Another tab may have kept a newer session meanwhile; that one stays. */
  forget(session: BackendSession | null) {
    if (session && session.accessToken === keptSession.read()?.accessToken)
      window.localStorage.removeItem(KEY)
  },
}
