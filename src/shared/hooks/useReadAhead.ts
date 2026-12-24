import { useCallback, useEffect, useRef } from 'react'

/**
 * Reads one item by id and keeps the answer, and already fetches the item the
 * person will most likely open next.
 */
export function useReadAhead<T>(
  load: (id: string) => Promise<T>,
  next: string | undefined,
): (id: string) => Promise<T> {
  const kept = useRef(new Map<string, Promise<T>>())
  const read = useCallback(
    (id: string) => {
      const known = kept.current.get(id)
      if (known) return known
      const answer = load(id)
      kept.current.set(id, answer)
      answer.catch(() => kept.current.delete(id))
      return answer
    },
    [load],
  )
  useEffect(() => {
    if (next) read(next).catch(() => undefined)
  }, [next, read])
  return read
}
