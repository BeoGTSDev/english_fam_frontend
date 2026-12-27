import { useEffect, useState } from 'react'

export const enterFullscreen = () => {
  if (document.fullscreenEnabled)
    void document.documentElement.requestFullscreen().catch(() => {})
}
export const leaveFullscreen = () => {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
}
const isFull = () =>
  !document.fullscreenEnabled || document.fullscreenElement !== null

/** True as well where a browser has no full screen at all. */
export function useFullscreen() {
  const [full, setFull] = useState(isFull)
  useEffect(() => {
    const update = () => setFull(isFull())
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])
  return full
}
