import { useCallback, useEffect, useRef, useState } from 'react'

/** Phones and tablets cannot share their screen, so the test needs a computer. */
export const onComputer = () =>
  typeof navigator.mediaDevices?.getDisplayMedia === 'function'

const stopStream = (stream: MediaStream | null) =>
  stream?.getTracks().forEach((track) => track.stop())

/** The camera and the whole screen of the student, each switched on by a click. */
export function useSharing() {
  const [camera, setCamera] = useState<MediaStream | null>(null)
  const [screen, setScreen] = useState<MediaStream | null>(null)
  const [problem, setProblem] = useState<'camera' | 'screen' | 'part' | null>(
    null,
  )
  const streams = useRef<MediaStream[]>([])
  const keep = (
    stream: MediaStream,
    set: (stream: MediaStream | null) => void,
  ) => {
    streams.current.push(stream)
    stream
      .getTracks()
      .forEach((track) => track.addEventListener('ended', () => set(null)))
    set(stream)
  }
  const stop = useCallback(() => {
    streams.current.splice(0).forEach(stopStream)
    setCamera(null)
    setScreen(null)
  }, [])
  useEffect(() => stop, [stop])

  const openCamera = async () => {
    setProblem(null)
    try {
      keep(
        await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, frameRate: 10 },
        }),
        setCamera,
      )
    } catch {
      setProblem('camera')
    }
  }
  const shareScreen = async () => {
    setProblem(null)
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          displaySurface: 'monitor',
          width: { max: 1280 },
          frameRate: { max: 5 },
        },
      })
      const [track] = stream.getVideoTracks()
      if ((track?.getSettings().displaySurface ?? 'monitor') !== 'monitor') {
        stopStream(stream)
        return setProblem('part')
      }
      keep(stream, setScreen)
    } catch {
      setProblem('screen')
    }
  }
  return { camera, screen, problem, openCamera, shareScreen, stop }
}
export type SharedDevices = ReturnType<typeof useSharing>
