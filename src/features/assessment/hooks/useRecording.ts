import { useCallback, useEffect, useRef, useState } from 'react'

const minute = 60_000
const videoTypes = ['video/webm;codecs=vp9', 'video/webm', 'video/mp4']
const voiceTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']
const voiceBits = 24_000

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

/** Records a stream in pieces of a minute that each play on their own. */
export function useRecording(
  stream: MediaStream | null,
  bitsPerSecond: number,
  send: (piece: Blob) => Promise<void>,
) {
  useEffect(() => {
    if (!stream || typeof MediaRecorder !== 'function') return
    const isVideo = stream.getVideoTracks().length > 0
    const mimeType = (isVideo ? videoTypes : voiceTypes).find((name) =>
      MediaRecorder.isTypeSupported(name),
    )
    let recorder: MediaRecorder | undefined
    const next = () => {
      if (!stream.active) return
      try {
        recorder = new MediaRecorder(stream, {
          mimeType,
          ...(isVideo
            ? { videoBitsPerSecond: bitsPerSecond }
            : { audioBitsPerSecond: bitsPerSecond }),
        })
        recorder.ondataavailable = ({ data }) => {
          // A file with only a header cannot be played; a lost one is no matter.
          if (data.size > 1000) void send(data).catch(() => {})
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

/** Records the voice from `start` until `stop`, which waits for the last piece. */
export function useVoice(send: (piece: Blob) => Promise<void>) {
  const [stream, setStream] = useState<MediaStream | null>(null)
  // Every start and stop takes a new number, so a late answer to an old
  // request never leaves a microphone open.
  const turn = useRef(0)
  const isOn = useRef(false)
  const current = useRef<MediaStream | null>(null)
  const sending = useRef<Promise<void>>(Promise.resolve())
  const keep = useCallback(
    (piece: Blob) => (sending.current = send(piece).catch(() => {})),
    [send],
  )
  useRecording(stream, voiceBits, keep)
  const stop = useCallback(async () => {
    turn.current += 1
    isOn.current = false
    const old = current.current
    if (!old) return
    current.current = null
    // The recorder hands over its last piece as soon as the sound ends.
    for (const track of old.getTracks()) track.stop()
    await wait(300)
    setStream((now) => (now === old ? null : now))
    await Promise.race([sending.current, wait(5000)])
  }, [])
  const start = useCallback(() => {
    if (isOn.current) return
    isOn.current = true
    const mine = (turn.current += 1)
    navigator.mediaDevices.getUserMedia({ audio: true }).then(
      (next) => {
        if (mine !== turn.current) {
          for (const track of next.getTracks()) track.stop()
          return
        }
        // Pulled out: the next press opens it again.
        next.getAudioTracks()[0]?.addEventListener('ended', () => void stop())
        current.current = next
        setStream(next)
      },
      // The words are still written down; the next press tries again.
      () => {
        if (mine === turn.current) isOn.current = false
      },
    )
  }, [stop])
  useEffect(() => () => void stop(), [stop])
  return { start, stop }
}
