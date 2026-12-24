import { useEffect, useState } from 'react'

/** Milliseconds from an anchor taken with performance.now(), so a changed clock changes nothing. */
export type Countdown = { anchor: number; duration: number }

/** The whole seconds left, or null while there is no countdown. */
export function useCountdown(clock: Countdown | null) {
  const [left, setLeft] = useState<number | null>(null)
  useEffect(() => {
    if (!clock) return setLeft(null)
    const update = () =>
      setLeft(
        Math.max(
          0,
          Math.ceil(
            (clock.duration - (performance.now() - clock.anchor)) / 1000,
          ),
        ),
      )
    update()
    const interval = window.setInterval(update, 1000)
    return () => window.clearInterval(interval)
  }, [clock])
  return left
}

/** The seconds only matter near the end. */
export const timeLeft = (
  seconds: number,
  minutes: (count: number) => string,
) =>
  seconds > 300
    ? minutes(Math.ceil(seconds / 60))
    : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
