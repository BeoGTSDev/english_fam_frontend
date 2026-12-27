import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useCountdown } from '../../../shared/hooks/useCountdown'
import { createAssessmentApi } from '../api/assessment-api'
import { createTestApi, type Paper } from '../api/test-api'
import { useAnswers } from '../hooks/useAnswers'
import { enterFullscreen, useFullscreen } from '../hooks/useFullscreen'
import { useRecording, useVoice } from '../hooks/useRecording'
import type { useRoom } from '../hooks/useRoom'
import type { SharedDevices } from '../hooks/useSharing'
import { useTestEvents } from '../hooks/useTestEvents'
import type { TestCopy } from '../test.copy'
import { TestScreen, type Barrier } from './TestScreen'

// Together about 14 MB for 75 minutes, so 20 students fit into the storage.
const cameraBits = 50_000
const screenBits = 60_000

/** Runs one test: clock, answers, recording, and what keeps the questions hidden. */
export function RunningTest({
  request,
  paper,
  room,
  devices,
  onOver,
  c,
  locale,
}: {
  request: AuthorizedApiRequest
  paper: Paper
  room: ReturnType<typeof useRoom>
  devices: SharedDevices
  onOver: () => void
  c: TestCopy
  locale: string
}) {
  const api = useMemo(() => createTestApi(request), [request])
  const state = useAnswers(paper.answers, api.answer)
  const { flush } = state
  const note = useTestEvents(request, paper.session_id)
  const full = useFullscreen()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const sendCamera = useCallback(
    (piece: Blob) => api.record('CAMERA', piece),
    [api],
  )
  const sendScreen = useCallback(
    (piece: Blob) => api.record('SCREEN', piece),
    [api],
  )
  useRecording(devices.camera, cameraBits, sendCamera)
  useRecording(devices.screen, screenBits, sendScreen)
  const sendVoice = useCallback(
    (piece: Blob) => api.record('VOICE', piece),
    [api],
  )
  const { start: startVoice, stop: stopVoice } = useVoice(sendVoice)

  // An Admin may add time, so the end is told again and again.
  const { answer } = room
  const expiresAt = answer?.expires_at ?? paper.expires_at
  const serverTime = useRef(paper.server_time)
  if (answer?.server_time) serverTime.current = answer.server_time
  const [clock, setClock] = useState<{
    anchor: number
    duration: number
  } | null>(null)
  useEffect(
    () =>
      setClock({
        anchor: performance.now(),
        duration: Date.parse(expiresAt) - Date.parse(serverTime.current),
      }),
    [expiresAt],
  )
  const left = useCountdown(clock)

  const key = useRef(crypto.randomUUID())
  const working = useRef(false)
  const handIn = useCallback(
    async (inTime: boolean) => {
      if (working.current) return
      working.current = true
      setBusy(true)
      setError(null)
      try {
        // In time, every answer has to arrive first.
        if (!(await flush()) && inTime) throw new Error('Not saved')
        await stopVoice()
        await createAssessmentApi(request).finish(paper.session_id, key.current)
        onOver()
      } catch {
        setError(c.error)
      } finally {
        working.current = false
        setBusy(false)
      }
    },
    [c.error, flush, onOver, paper.session_id, request, stopVoice],
  )
  useEffect(() => {
    if (left === 0) void handIn(false)
  }, [handIn, left])
  // An Admin ended it, or the server did.
  const ended = answer?.state === 'OK' && answer.running === null
  useEffect(() => {
    if (ended) onOver()
  }, [ended, onOver])

  const { atQuestion } = room
  const onQuestion = useCallback(
    (number: number) => {
      atQuestion.current = number
      if (paper.questions[number - 1]?.domain !== 'SPEAKING') void stopVoice()
    },
    [atQuestion, paper.questions, stopVoice],
  )
  const barrier: Barrier | null =
    answer?.state === 'OTHER_COMPUTER'
      ? { icon: 'lock', title: c.other, text: c.otherText }
      : answer?.state === 'LOCKED_OUT'
        ? { icon: 'lock', title: c.locked, text: c.lockedText }
        : !devices.camera || !devices.screen
          ? {
              icon: devices.screen ? 'camera' : 'screen',
              title: c.sharingOff,
              text: devices.problem
                ? c.problem[devices.problem]
                : c.sharingText,
              action: devices.screen
                ? {
                    label: `${c.checks.camera[0]}: ${c.checks.camera[1]}`,
                    onClick: () => void devices.openCamera(),
                  }
                : {
                    label: `${c.checks.screen[0]}: ${c.checks.screen[1]}`,
                    onClick: () => void devices.shareScreen(),
                  },
            }
          : !full
            ? {
                icon: 'screen',
                title: c.fullOff,
                text: c.fullText,
                action: { label: c.fullButton, onClick: enterFullscreen },
              }
            : null
  const isHidden = barrier !== null
  useEffect(() => {
    if (isHidden) void stopVoice()
  }, [isHidden, stopVoice])
  return (
    <TestScreen
      paper={paper}
      state={state}
      left={left}
      busy={busy}
      error={error}
      barrier={barrier}
      onQuestion={onQuestion}
      onEvent={note}
      onRecord={startVoice}
      onHandIn={() => void handIn(true)}
      c={c}
      locale={locale}
    />
  )
}
