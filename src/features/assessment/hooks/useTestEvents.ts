import { useCallback, useEffect, useRef } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { AppError } from '../../../shared/errors/app-error'
import { createAssessmentApi } from '../api/assessment-api'
import type { BrowserEventType } from '../assessment.types'

/** Notes when the student leaves the page, or copies and pastes. */
export function useTestEvents(request: AuthorizedApiRequest, id: string) {
  const lastDeparture = useRef(-2000)
  const note = useCallback(
    (type: BrowserEventType) => {
      if (type === 'WINDOW_DEPARTURE') {
        if (performance.now() - lastDeparture.current < 2000) return
        lastDeparture.current = performance.now()
      }
      const key = crypto.randomUUID()
      const time = new Date().toISOString()
      const send = () =>
        createAssessmentApi(request).event(
          id,
          type,
          key,
          type === 'FULLSCREEN_EXIT' ? document.fullscreenEnabled : undefined,
          time,
        )
      void send()
        .catch(async (cause) => {
          if (
            cause instanceof AppError &&
            cause.kind === 'retryable-dependency'
          )
            await send()
        })
        .catch(() => {})
    },
    [id, request],
  )
  useEffect(() => {
    const hidden = () => {
      if (document.visibilityState === 'hidden') note('WINDOW_DEPARTURE')
    }
    const blur = () => note('WINDOW_DEPARTURE')
    const fullscreen = () => {
      if (document.fullscreenEnabled && !document.fullscreenElement)
        note('FULLSCREEN_EXIT')
    }
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('blur', blur)
    document.addEventListener('fullscreenchange', fullscreen)
    return () => {
      document.removeEventListener('visibilitychange', hidden)
      window.removeEventListener('blur', blur)
      document.removeEventListener('fullscreenchange', fullscreen)
    }
  }, [note])
  return note
}
