export interface SignInCredentials {
  username: string
  password: string
  /** Stay signed in on this device; the server allows it for Students only. */
  keep?: boolean
}

export type SignInFailureReason = 'invalid-credentials' | 'unavailable'

export type SignInResult =
  | { ok: true }
  | { ok: false; reason: SignInFailureReason }

export type SignInHandler = (
  credentials: SignInCredentials,
) => Promise<SignInResult>
