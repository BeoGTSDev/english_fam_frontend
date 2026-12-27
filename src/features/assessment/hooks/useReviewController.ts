import { useCallback, useEffect, useRef, useState } from 'react'
import { AppError } from '../../../shared/errors/app-error'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { createAssessmentApi } from '../api/assessment-api'
import type {
  AssessmentResult,
  AssessmentReview,
  ReviewQueueItem,
} from '../assessment.types'
type Api = ReturnType<typeof createAssessmentApi>
type Commit = (update: () => void) => void

export function useAssessmentReviewController(request: AuthorizedApiRequest) {
  const [items, setItems] = useState<ReviewQueueItem[]>([]),
    [cursor, setCursor] = useState<string | null>(null)
  const [detail, setDetail] = useState<AssessmentReview | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  const [pending, setPending] = useState<{
    id: string
    action: 'verify' | 'invalidate' | 'authorize-retest'
    reason: string
    key: string
  } | null>(null)
  const controller = useRef<AbortController | null>(null),
    generation = useRef(0),
    working = useRef(false)
  const pendingRef = useRef<typeof pending>(null)
  const run = useCallback(
    async (work: (api: Api, commit: Commit) => Promise<void>) => {
      const abort = controller.current
      if (!abort || abort.signal.aborted || working.current) return
      working.current = true
      setBusy(true)
      setError('')
      const revision = generation.current
      const commit: Commit = (update) => {
        if (revision === generation.current && !abort.signal.aborted) update()
      }
      try {
        await work(createAssessmentApi(request, abort.signal), commit)
      } catch (cause) {
        commit(() =>
          setError(cause instanceof AppError ? cause.kind : 'unknown'),
        )
      } finally {
        commit(() => {
          working.current = false
          setBusy(false)
        })
      }
    },
    [request],
  )
  const refresh = useCallback(
    () =>
      run(async (api, commit) => {
        const queue = await api.queue()
        commit(() => {
          setItems(queue.items)
          setCursor(queue.next_cursor)
        })
      }),
    [run],
  )
  useEffect(() => {
    const abort = new AbortController()
    controller.current = abort
    generation.current++
    working.current = false
    void refresh()
    return () => {
      generation.current++
      abort.abort()
      working.current = false
    }
  }, [refresh])
  const more = () =>
    run(async (api, commit) => {
      if (!cursor) return
      const queue = await api.queue(cursor)
      commit(() => {
        setItems((previous) => [
          ...previous,
          ...queue.items.filter(
            (i) => !previous.some((p) => p.session_id === i.session_id),
          ),
        ])
        setCursor(queue.next_cursor)
      })
    })
  const open = (id: string) =>
    run(async (api, commit) => {
      const value = await api.detail(id)
      commit(() => {
        setDetail(value)
        pendingRef.current = null
        setPending(null)
      })
    })
  const review = (
    action: 'verify' | 'invalidate' | 'authorize-retest',
    reason: string,
  ) =>
    run(async (api, commit) => {
      if (!detail) return
      const command = pendingRef.current ?? {
        id: detail.session_id,
        action,
        reason,
        key: crypto.randomUUID(),
      }
      pendingRef.current = command
      commit(() => setPending(command))
      let response: AssessmentResult
      try {
        response = await api.review(
          command.id,
          command.action,
          command.reason,
          command.key,
        )
      } catch (cause) {
        if (
          cause instanceof AppError &&
          ['conflict', 'validation', 'forbidden', 'not-found'].includes(
            cause.kind,
          )
        )
          commit(() => {
            pendingRef.current = null
            setPending(null)
          })
        throw cause
      }
      commit(() => {
        setDetail((previous) =>
          previous ? { ...previous, ...response } : null,
        )
        setItems((previous) =>
          previous.filter((i) => i.session_id !== command.id),
        )
        pendingRef.current = null
        setPending(null)
      })
      const reviewed = await api.detail(command.id)
      commit(() => setDetail(reviewed))
    })
  return {
    items,
    cursor,
    detail,
    busy,
    error,
    pending,
    refresh,
    more,
    open,
    close: () => setDetail(null),
    review,
  }
}
