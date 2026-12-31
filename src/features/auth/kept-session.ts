import type { BackendSession } from './api/auth-api'

const KEY = 'englishfam.student-session.v1'
/** This tab, which lives through a reload, comes before the whole device. */
const places = ['sessionStorage', 'localStorage'] as const

/**
 * Where a session is remembered: in its tab until that is closed or, for a
 * Student who asked to stay signed in, on this device. The server decides how
 * long the session lasts and can end it at any time.
 */
const readFrom = (place: (typeof places)[number]): BackendSession | null => {
  try {
    const saved = JSON.parse(window[place].getItem(KEY) ?? 'null')
    if (
      /^[a-f0-9]{64}$/.test(saved?.accessToken) &&
      saved.expiresAt > Date.now()
    )
      return { accessToken: saved.accessToken, expiresAt: saved.expiresAt }
  } catch {
    // Browser storage is blocked or holds something else.
  }
  return null
}

export const keptSession = {
  read: () => readFrom('sessionStorage') ?? readFrom('localStorage'),
  write(session: BackendSession, onDevice: boolean) {
    try {
      window[onDevice ? 'localStorage' : 'sessionStorage'].setItem(
        KEY,
        JSON.stringify(session),
      )
    } catch {
      // The session still works until the page is closed.
    }
  },
  /** Another tab may have kept a newer session meanwhile; that one stays. */
  forget(session: BackendSession | null) {
    for (const place of places)
      if (session && session.accessToken === readFrom(place)?.accessToken)
        window[place].removeItem(KEY)
  },
}
