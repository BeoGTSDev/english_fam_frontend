import { useRef, useState } from 'react'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import { createLearningApi } from './api/learning-api'
import { learningCopy, learningError } from './learning.copy'

/** Opens a lesson; the server keeps one session for each lesson. */
export function useOpenLesson(request: AuthorizedApiRequest, locale: string) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const running = useRef(false)
  const open = async (item: {
    sessionId: string | null
    roadmapItemId: string | null
    part?: 'practice' | 'quiz'
  }) => {
    const show = (id: string) => {
      window.location.hash = `/lesson/${id}${item.part ? `/${item.part}` : ''}`
    }
    if (item.sessionId) return show(item.sessionId)
    if (!item.roadmapItemId || running.current) return
    running.current = true
    setBusy(true)
    setError('')
    try {
      show((await createLearningApi(request).start(item.roadmapItemId)).id)
    } catch (failure) {
      setError(learningError(failure, learningCopy(locale)))
    } finally {
      running.current = false
      setBusy(false)
    }
  }
  return { open, busy, error }
}
