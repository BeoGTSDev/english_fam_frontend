import { useEffect } from 'react'

const minute = 60_000
const type = ['video/webm;codecs=vp9', 'video/webm', 'video/mp4']

/** Records a stream in pieces of a minute that each play on their own. */
export function useRecording(
  stream: MediaStream | null,
  bitsPerSecond: number,
  send: (piece: Blob) => Promise<void>,
) {
  useEffect(() => {
    if (!stream || typeof MediaRecorder !== 'function') return
    const mimeType = type.find((name) => MediaRecorder.isTypeSupported(name))
    let recorder: MediaRecorder | undefined
    const next = () => {
      if (!stream.active) return
      try {
        recorder = new MediaRecorder(stream, {
          mimeType,
          videoBitsPerSecond: bitsPerSecond,
        })
        recorder.ondataavailable = ({ data }) => {
          // A lost piece must never disturb the test.
          if (data.size) void send(data).catch(() => {})
        }
        recorder.start()
      } catch {
        recorder = undefined
      }
    }
    const finish = () => {
      if (recorder?.state === 'recording') recorder.stop()
    }
    next()
    const timer = window.setInterval(() => {
      finish()
      next()
    }, minute)
    return () => {
      window.clearInterval(timer)
      finish()
    }
  }, [bitsPerSecond, send, stream])
}
