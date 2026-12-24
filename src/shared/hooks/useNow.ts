import { useEffect, useState } from 'react'

const minute = 60_000

/** The time, renewed as soon as a new minute starts. */
export function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timer = 0
    const wait = () => {
      timer = window.setTimeout(show, minute - (Date.now() % minute))
    }
    // Phones stop timers in the background, so coming back counts as well.
    const show = () => {
      clearTimeout(timer)
      setNow(new Date())
      wait()
    }
    wait()
    document.addEventListener('visibilitychange', show)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', show)
    }
  }, [])
  return now
}
