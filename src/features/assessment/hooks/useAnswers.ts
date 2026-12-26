import { useCallback, useEffect, useRef, useState } from 'react'
import type { PaperAnswer } from '../api/test-api'

const pause = 3000

/**
 * The answers of a running test. Every change is saved at once; without a
 * network it waits here and is sent again.
 */
export function useAnswers(
  first: PaperAnswer[],
  save: (answer: PaperAnswer) => Promise<unknown>,
) {
  const [answers, setAnswers] = useState(
    () => new Map(first.map((answer) => [answer.id, answer])),
  )
  const [failed, setFailed] = useState(false)
  const [unsaved, setUnsaved] = useState<ReadonlySet<string>>(new Set())
  const latest = useRef(answers)
  const waiting = useRef(new Set<string>())
  const working = useRef<Promise<boolean> | null>(null)
  const retry = useRef<number | undefined>(undefined)

  /** True once nothing is left to send. */
  const flush = useCallback((): Promise<boolean> => {
    window.clearTimeout(retry.current)
    working.current ??= (async () => {
      try {
        while (waiting.current.size) {
          const [id] = waiting.current as Set<string> & [string]
          const answer = latest.current.get(id)!
          await save(answer)
          // It may have changed again while it was on its way.
          if (latest.current.get(id) === answer) waiting.current.delete(id)
          setUnsaved(new Set(waiting.current))
        }
        setFailed(false)
      } catch {
        setFailed(true)
        retry.current = window.setTimeout(() => void flush(), pause)
      } finally {
        working.current = null
      }
      return waiting.current.size === 0
    })()
    return working.current
  }, [save])
  useEffect(() => () => window.clearTimeout(retry.current), [])

  const change = useCallback(
    (id: string, part: Partial<PaperAnswer>, delay = 0) => {
      const before = latest.current.get(id) ?? {
        id,
        response: null,
        later: false,
        plays: 0,
      }
      latest.current = new Map(latest.current).set(id, { ...before, ...part })
      setAnswers(latest.current)
      waiting.current.add(id)
      setUnsaved(new Set(waiting.current))
      window.clearTimeout(retry.current)
      // Typing is sent once the learner pauses.
      retry.current = window.setTimeout(() => void flush(), delay)
    },
    [flush],
  )
  return { answers, change, flush, failed, unsaved }
}
