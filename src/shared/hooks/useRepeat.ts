import { useEffect } from 'react'

/** Does the work now and again some time after it finished. A failure only waits for the next turn. */
export function useRepeat(
  work: ((signal: AbortSignal) => Promise<unknown>) | null,
  pause: number,
) {
  useEffect(() => {
    if (!work) return
    const abort = new AbortController()
    let timer: number | undefined
    const run = async () => {
      await work(abort.signal).catch(() => {})
      if (!abort.signal.aborted) timer = window.setTimeout(run, pause)
    }
    void run()
    return () => {
      abort.abort()
      window.clearTimeout(timer)
    }
  }, [work, pause])
}
