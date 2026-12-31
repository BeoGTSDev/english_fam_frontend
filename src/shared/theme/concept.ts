import { apiRequest } from '../api/api-client'

/** The looks an administrator can give to the whole site. */
export const concepts = ['TET', 'NONE'] as const
export type Concept = (typeof concepts)[number]

const KEY = 'english-family.concept'
const everyTenMinutes = 600_000
const known = (value: unknown) => concepts.find((item) => item === value)
const listeners = new Set<() => void>()
let concept: Concept = 'TET'

export const currentConcept = () => concept

export function onConcept(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export function showConcept(next: Concept) {
  concept = next
  document.documentElement.dataset.concept = next
  try {
    window.localStorage.setItem(KEY, next)
  } catch {
    // Without storage the page starts with Tết until the server answers.
  }
  listeners.forEach((listener) => listener())
}

/**
 * Starts with the last known look and then asks the server. The free server
 * sleeps after a quiet quarter of an hour and then needs up to a minute, so
 * asking also starts it while the person is still typing, and keeps it awake
 * while the page is in view.
 */
export function startConcept() {
  let kept: string | null = null
  try {
    kept = window.localStorage.getItem(KEY)
  } catch {
    // Private windows may have no storage.
  }
  showConcept(known(kept) ?? 'TET')
  const ask = () =>
    void apiRequest<{ data?: { concept?: unknown } }>('site').then(
      (answer) => {
        const next = known(answer.data?.concept)
        if (next && next !== concept) showConcept(next)
      },
      () => undefined,
    )
  ask()
  setInterval(() => {
    if (document.visibilityState === 'visible') ask()
  }, everyTenMinutes)
}
