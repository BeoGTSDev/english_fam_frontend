import { useEffect, useState, type ReactNode } from 'react'
import { Icon } from '../../../shared/ui/Icon'
import { Card } from '../../../shared/ui/ui'

/** Counts up to a number, at once when the device asks for less motion. */
function useCountUp(end: number) {
  const [still] = useState(
    () =>
      window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches !==
      true,
  )
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (still) return
    const start = performance.now()
    let frame = 0
    const step = (now: number) => {
      const share = Math.min(1, Math.max(0, now - start) / 700)
      setShown(Math.round(end * share))
      if (share < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [end, still])
  return still ? end : shown
}

/** One star to try again, two for well done, three for excellent. */
const stars = [
  { from: 0, delay: '' },
  { from: 0.5, delay: '[animation-delay:200ms]!' },
  { from: 0.8, delay: '[animation-delay:400ms]!' },
]

export function Score({
  title,
  correct,
  total,
  text,
  children,
}: {
  title: string
  correct: number
  total: number
  /** Says the numbers in words. */
  text: (correct: number, total: number) => string
  children?: ReactNode
}) {
  const shown = useCountUp(correct)
  return (
    <Card className="text-center">
      <p aria-hidden="true" className="flex justify-center gap-2">
        {stars.map(({ from, delay }) => {
          const won = correct > 0 && correct / total >= from
          return (
            <Icon
              key={from}
              name="star"
              className={`size-10 ${won ? `fill-current text-warning motion-safe:animate-pop ${delay}` : 'text-line'}`}
            />
          )
        })}
      </p>
      <div role="status">
        <p className="mt-4 text-2xl font-bold">{title}</p>
        <p
          // Read out once, when it has counted to the end.
          aria-hidden={shown !== correct || undefined}
          className="mt-1 text-lg text-ink-soft tabular-nums"
        >
          {text(shown, total)}
        </p>
      </div>
      {children && (
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {children}
        </div>
      )}
    </Card>
  )
}
