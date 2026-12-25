import { useEffect, useState, type ReactNode } from 'react'
import { motionAllowed } from './motion'
import { LogoShape } from './ui'
import { waves } from './waves'

const KEY = 'englishfam.launched'
/** As long as the two animations in index.css. */
const fillMs = 500
const clearMs = 750

const alreadyShown = () => {
  try {
    return window.sessionStorage.getItem(KEY) !== null
  } catch {
    return false
  }
}

/** Fills its box, with a wave on top. */
export const Water = ({ className }: { className: string }) => (
  <span className={`absolute inset-0 bg-current ${className}`}>
    <svg
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      className="absolute -inset-x-1/2 bottom-[calc(100%-1px)] h-[12%] w-[200%] animate-launch-sway fill-current"
    >
      <path d={waves[0]} />
    </svg>
  </span>
)

/**
 * Covers the page once when the app is opened: the logo fills up, then a wave
 * passes and leaves the page. While something is still being waited for, the
 * full logo stays with the words that say so.
 */
export function Launch({ waiting }: { waiting?: ReactNode }) {
  const [still] = useState(() => !motionAllowed() || alreadyShown())
  const [filled, setFilled] = useState(still)
  const [done, setDone] = useState(still)
  const clearing = filled && !waiting

  useEffect(() => {
    try {
      window.sessionStorage.setItem(KEY, '1')
    } catch {
      // It is then shown again after a reload.
    }
    const timer = setTimeout(() => setFilled(true), fillMs)
    return () => clearTimeout(timer)
  }, [])
  useEffect(() => {
    if (!clearing) return
    const timer = setTimeout(() => setDone(true), clearMs)
    return () => clearTimeout(timer)
  }, [clearing])

  if (done && !waiting) return null
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      <div
        className={`pointer-events-auto absolute inset-0 overflow-y-auto bg-canvas ${clearing ? 'animate-launch-leave' : ''}`}
      >
        <LogoShape className="absolute top-2/5 left-1/2 size-28 -translate-1/2 overflow-hidden bg-action/20 text-action">
          <Water className={still ? '' : 'animate-launch-fill'} />
        </LogoShape>
        {filled && waiting && (
          <div className="absolute inset-x-0 top-2/5 mt-20 px-4 pb-6 motion-safe:animate-appear">
            {waiting}
          </div>
        )}
      </div>
      {clearing && (
        <span aria-hidden="true">
          <Water className="animate-launch-wave text-wave-one" />
          <Water className="animate-launch-wave text-hero-to [animation-delay:60ms]" />
        </span>
      )}
    </div>
  )
}
