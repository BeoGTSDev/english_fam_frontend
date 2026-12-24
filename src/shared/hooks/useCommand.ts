import { useRef, useState } from 'react'
import { AppError } from '../errors/app-error'

/**
 * Runs one change at a time. If the outcome is uncertain, sending the same
 * change again reuses its Idempotency-Key, so the server cannot do it twice.
 */
export function useCommand(messageFor: (error: unknown) => string) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const running = useRef(false)
  const pending = useRef<{ change: string; key: string } | null>(null)

  const run = async (
    name: string,
    input: unknown,
    send: (key: string) => Promise<unknown>,
    success: string,
  ): Promise<boolean> => {
    if (running.current) return false
    running.current = true
    const change = JSON.stringify([name, input])
    if (pending.current?.change !== change)
      pending.current = { change, key: crypto.randomUUID() }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await send(pending.current.key)
      pending.current = null
      setNotice(success)
      return true
    } catch (failure) {
      const uncertain =
        failure instanceof AppError &&
        ['retryable-dependency', 'unknown'].includes(failure.kind)
      if (!uncertain) pending.current = null
      setError(messageFor(failure))
      return false
    } finally {
      running.current = false
      setBusy(false)
    }
  }
  const clear = () => {
    setError('')
    setNotice('')
  }
  return { busy, error, notice, run, clear }
}
