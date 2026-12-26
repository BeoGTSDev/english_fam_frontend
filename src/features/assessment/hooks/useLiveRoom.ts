import { useCallback, useEffect, useRef, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useRepeat } from '../../../shared/hooks/useRepeat'
import { AppError } from '../../../shared/errors/app-error'
import { createTestAdminApi, type WatchedStudent } from '../api/test-admin-api'
import { connection, described } from './useBroadcast'

type Link = {
  offer: string
  peer: RTCPeerConnection
  since: number
  /** The camera first, then the screen, as the student's browser adds them. */
  streams: MediaStream[]
}
/** This long is given to a direct connection before still pictures are asked for. */
const patience = 10_000

/** Everybody in the session, with direct video or still pictures. */
export function useLiveRoom(request: AuthorizedApiRequest, id: string) {
  const [viewer] = useState(() => crypto.randomUUID())
  const [students, setStudents] = useState<WatchedStudent[] | null>(null)
  const [codeNeeded, setCodeNeeded] = useState(false)
  const links = useRef(new Map<string, Link>())
  const answers = useRef(new Map<string, string>())
  useEffect(() => {
    const open = links.current
    return () => {
      open.forEach((link) => link.peer.close())
      open.clear()
    }
  }, [])

  const connect = async (student: string, offer: string) => {
    links.current.get(student)?.peer.close()
    const peer = connection()
    const link: Link = { offer, peer, since: Date.now(), streams: [] }
    links.current.set(student, link)
    await peer.setRemoteDescription({ type: 'offer', sdp: offer })
    link.streams = peer
      .getTransceivers()
      .map((item) => new MediaStream([item.receiver.track]))
    await peer.setLocalDescription(await peer.createAnswer())
    answers.current.set(student, await described(peer))
  }
  const direct = (student: string) => {
    const link = links.current.get(student)
    return link?.peer.connectionState === 'connected' ? link.streams : null
  }

  const look = useCallback(
    async (signal: AbortSignal) => {
      const sent = [...answers.current]
      const now = Date.now()
      try {
        const next = await createTestAdminApi(request, signal).live(id, {
          viewer,
          answers: sent.map(([student, sdp]) => ({ viewer: student, sdp })),
          pictures: [...links.current]
            .filter(
              ([, link]) =>
                link.peer.connectionState !== 'connected' &&
                now - link.since > patience,
            )
            .map(([student]) => student),
        })
        if (signal.aborted) return
        sent.forEach(([student]) => answers.current.delete(student))
        setCodeNeeded(false)
        setStudents(next)
        await Promise.all(
          next.map(({ student_id, offer }) =>
            offer && links.current.get(student_id)?.offer !== offer
              ? connect(student_id, offer).catch(() => {})
              : undefined,
          ),
        )
      } catch (error) {
        if (error instanceof AppError && error.code === 'LIVE_CODE_NEEDED')
          setCodeNeeded(true)
      }
    },
    [id, request, viewer],
  )
  const lookTwice = useCallback(
    async (signal: AbortSignal) => {
      await look(signal)
      // An answer that is ready does not wait for the next turn.
      if (answers.current.size && !signal.aborted) await look(signal)
    },
    [look],
  )
  // Without the code there is nothing to ask for until it is given.
  useRepeat(codeNeeded ? null : lookTwice, 3000)
  return { students, codeNeeded, direct, retry: () => setCodeNeeded(false) }
}
