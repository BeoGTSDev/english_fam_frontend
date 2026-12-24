import { useCallback, useState } from 'react'
import { useLoad } from './useLoad'

export interface Page<T> {
  items: T[]
  next: string | null
}

/** A long list, read one page after the other. A changed key starts again. */
export function usePages<T>(
  key: string,
  load: (cursor: string | null, signal?: AbortSignal) => Promise<Page<T>>,
) {
  const first = useLoad(
    key,
    useCallback((signal: AbortSignal) => load(null, signal), [load]),
  )
  const [older, setOlder] = useState<(Page<T> & { of: Page<T> }) | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const start = first.value
  const rest = older && older.of === start ? older : null
  const next = rest ? rest.next : (start?.next ?? null)
  const more = async () => {
    if (!start || !next) return
    setBusy(true)
    setFailed(false)
    try {
      const page = await load(next)
      setOlder({
        of: start,
        items: [...(rest?.items ?? []), ...page.items],
        next: page.next,
      })
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  return {
    items: start && [...start.items, ...(rest?.items ?? [])],
    failed: first.failed,
    reload: first.reload,
    more: next ? { load: () => void more(), busy, failed } : null,
  }
}
