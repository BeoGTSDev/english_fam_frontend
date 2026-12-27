import { useCallback, useRef, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useRepeat } from '../../../shared/hooks/useRepeat'
import { createTestApi, type SharingAnswer } from '../api/test-api'
import { useBroadcast } from './useBroadcast'
import type { SharedDevices } from './useSharing'

const pause = 3000
export const hasSecondScreen = () =>
  (window.screen as Screen & { isExtended?: boolean }).isExtended === true

/** Tells the server every few seconds what is shared, and learns who watches. */
export function useRoom(
  request: AuthorizedApiRequest,
  { camera, screen }: Pick<SharedDevices, 'camera' | 'screen'>,
  present: boolean,
) {
  const { outgoing, receive } = useBroadcast({ camera, screen })
  const [answer, setAnswer] = useState<SharingAnswer | null>(null)
  const atQuestion = useRef<number | null>(null)
  const tell = useCallback(
    async (signal?: AbortSignal) => {
      const share = async () =>
        createTestApi(request, signal).share({
          camera_on: camera !== null,
          screen_on: screen !== null,
          second_screen: hasSecondScreen(),
          at_question: atQuestion.current,
          ...(await outgoing()),
        })
      let next = await share()
      // A new viewer gets the offer at once, not some seconds later.
      if (receive(next.viewers)) {
        next = await share()
        receive(next.viewers)
      }
      setAnswer(next)
      return next
    },
    [camera, outgoing, receive, request, screen],
  )
  useRepeat(present ? tell : null, pause)
  return { answer, tell, atQuestion, forget: () => setAnswer(null) }
}
