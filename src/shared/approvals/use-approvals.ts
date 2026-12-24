import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
} from 'react'
import type {
  ApprovalKind,
  ApprovalQueue,
  ApprovalState,
} from './approval-queue'

export const ApprovalContext = createContext<ApprovalQueue | null>(null)

export function useApprovalQueue(): ApprovalQueue {
  const queue = useContext(ApprovalContext)
  if (!queue) throw new Error('Approvals need an ApprovalProvider.')
  return queue
}

/** Approvals of one kind. They go on when the person opens another page. */
export function useApprovals(
  kind: ApprovalKind,
  onSettled?: (state: ApprovalState) => void,
) {
  const queue = useApprovalQueue()
  const state = useSyncExternalStore(queue.subscribe, () => queue.read(kind))
  const settled = useRef(onSettled)
  const wasRunning = useRef(false)
  useEffect(() => {
    settled.current = onSettled
  })
  useEffect(() => {
    if (wasRunning.current && !state.running) settled.current?.(state)
    wasRunning.current = state.running
  }, [state])
  return {
    ...state,
    approve: (
      ids: string[],
      send: (ids: string[], key: string) => Promise<unknown>,
      options: { size: number; quiet?: boolean },
    ) => queue.approve(kind, ids, send, options),
  }
}
