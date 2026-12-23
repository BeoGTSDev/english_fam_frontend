import { useSyncExternalStore } from 'react'

const subscribe = (notify: () => void) => {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}
const read = () => window.location.hash.slice(1)

/** Hash links keep the memory-only session, because the page never reloads. */
export const useHashPath = () => useSyncExternalStore(subscribe, read, () => '')
