import { useSyncExternalStore } from 'react'
import { getNextTheme, themeAt, type Theme } from './themes'

/*
 * One theme for the whole app, sign-in page included. It follows the clock.
 * A theme picked on the sign-in page stays until the next part of the day.
 */
let period = themeAt(new Date())
let theme = period
const listeners = new Set<() => void>()

function show(next: Theme) {
  theme = next
  document.documentElement.dataset.theme = next
  // Colors the strip around the clock on phones like the bar below it.
  const bar = getComputedStyle(document.documentElement).getPropertyValue(
    '--color-surface',
  )
  if (bar)
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', bar.trim())
  listeners.forEach((listener) => listener())
}

export function followClock() {
  const now = themeAt(new Date())
  if (now === period) return
  period = now
  show(now)
}

/** Called once when the app starts. Phones stop timers in the background. */
export function startTheme() {
  period = themeAt(new Date())
  show(period)
  setInterval(followClock, 60_000)
  document.addEventListener('visibilitychange', followClock)
}

export const cycleTheme = () => show(getNextTheme(theme))

export const useTheme = () =>
  useSyncExternalStore<Theme>(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => theme,
    () => 'ocean',
  )
