import { useCallback, useEffect, useRef, useState } from 'react'
import { readClientEnv } from '../../config/env'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import { AppError } from '../../shared/errors/app-error'
import { useLoad } from '../../shared/hooks/useLoad'
import { createOperationsApi, type Health } from './operations-api'

export type Check =
  | { state: 'ANSWERED'; health: Health; networkMs: number | null }
  /** Asking once more, before anything is called broken. */
  | { state: 'AGAIN' }
  | { state: 'STARTING' }
  | { state: 'OFFLINE'; since: string }
  | { state: 'DATABASE_DOWN' | 'SERVER_DOWN'; since: string }

/** The free server needs up to a minute to wake up. */
const wakingMs = 90_000
const againMs = 5_000
/** An answer normally takes far less, so by now the server was asleep. */
const slowStartMs = 4_000

/** The way to the server and back, without its database. */
async function measureNetwork(signal: AbortSignal) {
  const address = readClientEnv().apiBaseUrl.replace(/\/api\/v1\/?$/, '')
  let fastest: number | null = null
  try {
    // The best of three: one slow answer says nothing.
    for (let turn = 0; turn < 3; turn++) {
      const started = performance.now()
      await fetch(`${address}/health/live`, {
        mode: 'no-cors',
        cache: 'no-store',
        signal,
      })
      fastest = Math.min(fastest ?? Infinity, performance.now() - started)
    }
  } catch {
    // Shown as not measured.
  }
  return fastest === null ? null : Math.round(fastest)
}

/** Without an answer it keeps asking by itself until there is one. */
export function useHealth(request: AuthorizedApiRequest) {
  const failedSince = useRef(0)
  const load = useCallback(
    async (signal: AbortSignal): Promise<Check> => {
      try {
        const health = await createOperationsApi(request, signal).health()
        failedSince.current = 0
        return {
          state: 'ANSWERED',
          health,
          networkMs: await measureNetwork(signal),
        }
      } catch (error) {
        if (signal.aborted) throw error
        const first = !failedSince.current
        failedSince.current ||= Date.now()
        const since = new Date(failedSince.current).toISOString()
        if (!navigator.onLine) return { state: 'OFFLINE', since }
        if (
          !(error instanceof AppError) ||
          error.kind !== 'retryable-dependency'
        )
          throw error
        // A status means that the server is there, so it misses its database.
        if (error.status)
          return first ? { state: 'AGAIN' } : { state: 'DATABASE_DOWN', since }
        return Date.now() - failedSince.current < wakingMs
          ? { state: 'STARTING' }
          : { state: 'SERVER_DOWN', since }
      }
    },
    [request],
  )
  const { value, failed, reload } = useLoad('health', load)
  useEffect(() => {
    if (!value || value.state === 'ANSWERED') return
    const timer = setTimeout(reload, againMs)
    return () => clearTimeout(timer)
  }, [value, reload])

  const waiting = !value && !failed
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (!waiting) return
    const timer = setTimeout(() => setSlow(true), slowStartMs)
    return () => clearTimeout(timer)
  }, [waiting])
  const check: Check | undefined =
    value ?? (waiting && slow ? { state: 'STARTING' } : undefined)
  return { check, failed, reload }
}
