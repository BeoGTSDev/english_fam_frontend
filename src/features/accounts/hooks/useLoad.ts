import { useCallback, useEffect, useState } from 'react'

type State<T> = { key: string; value?: T; failed?: boolean }

/** Loads by key. A changed key or reload drops the answer to the older request. */
export function useLoad<T>(
  key: string,
  load: (signal: AbortSignal) => Promise<T>,
) {
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState<State<T>>({ key })
  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal).then(
      (value) => {
        if (!controller.signal.aborted) setState({ key, value })
      },
      () => {
        if (!controller.signal.aborted) setState({ key, failed: true })
      },
    )
    return () => controller.abort()
  }, [key, load, revision])
  const reload = useCallback(() => setRevision((current) => current + 1), [])
  const current = state.key === key ? state : { key }
  return { value: current.value, failed: Boolean(current.failed), reload }
}
