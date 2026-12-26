import { useCallback, useEffect, useRef, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useRepeat } from '../../../shared/hooks/useRepeat'
import { createAssessmentApi } from '../api/assessment-api'

/** Phones and tablets cannot share their screen, so the test needs a computer. */
export const onComputer = () =>
  typeof navigator.mediaDevices?.getDisplayMedia === 'function'

const pause = 3000
type Shared = { camera: HTMLVideoElement | null; screen: HTMLVideoElement }

const stopStream = (stream: MediaStream) =>
  stream.getTracks().forEach((track) => track.stop())
const stopShared = (shared: Shared | null) => {
  for (const video of [shared?.camera, shared?.screen])
    if (video) stopStream(video.srcObject as MediaStream)
}
const play = async (stream: MediaStream) => {
  const video = document.createElement('video')
  video.muted = true
  video.srcObject = stream
  await video.play()
  return video
}
/** One still picture, small enough to send every few seconds. */
const picture = (video: HTMLVideoElement | null, width: number) => {
  if (!video?.videoWidth) return null
  const canvas = document.createElement('canvas')
  canvas.width = Math.min(width, video.videoWidth)
  canvas.height = (canvas.width * video.videoHeight) / video.videoWidth
  canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.45)
}

/** Shares camera and whole screen during the test. Pictures leave only while an Admin watches. */
export function useSharing(
  request: AuthorizedApiRequest,
  /** The running test, or null before and after it. */
  sessionId: string | null,
) {
  const [shared, setShared] = useState<Shared | null>(null)
  const [problem, setProblem] = useState<'blocked' | 'part' | null>(null)
  const current = useRef<Shared | null>(null)
  const watched = useRef(false)
  const stop = useCallback(() => {
    stopShared(current.current)
    current.current = null
    setShared(null)
  }, [])
  useEffect(() => stop, [stop])

  const begin = async () => {
    setProblem(null)
    let screen: MediaStream | null = null
    let camera: MediaStream | null = null
    try {
      // The screen comes first: the browser only allows it right after a click.
      screen = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: 'monitor' },
      })
      const [track] = screen.getVideoTracks()
      if ((track?.getSettings().displaySurface ?? 'monitor') !== 'monitor') {
        stopStream(screen)
        return setProblem('part')
      }
      camera = await navigator.mediaDevices
        .getUserMedia({ video: { width: 320 } })
        .catch((error: DOMException) => {
          // A computer without a camera shares its screen only.
          if (error.name === 'NotFoundError') return null
          throw error
        })
      const value = {
        camera: camera && (await play(camera)),
        screen: await play(screen),
      }
      for (const stream of [camera, screen])
        stream
          ?.getTracks()
          .forEach((item) => item.addEventListener('ended', stop))
      current.current = value
      setShared(value)
    } catch {
      if (screen) stopStream(screen)
      if (camera) stopStream(camera)
      setProblem('blocked')
    }
  }

  const send = useCallback(
    async (signal: AbortSignal) => {
      if (!sessionId) return
      watched.current = await createAssessmentApi(request, signal).share({
        session_id: sessionId,
        camera_on: Boolean(shared?.camera),
        screen_on: Boolean(shared),
        camera: watched.current ? picture(shared?.camera ?? null, 320) : null,
        screen: watched.current ? picture(shared?.screen ?? null, 960) : null,
      })
    },
    [request, sessionId, shared],
  )
  useRepeat(sessionId ? send : null, pause)
  return {
    on: shared !== null,
    camera: Boolean(shared?.camera),
    problem,
    begin,
    stop,
  }
}
