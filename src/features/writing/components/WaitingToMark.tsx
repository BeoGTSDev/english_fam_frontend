import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { Icon } from '../../../shared/ui/Icon'
import { List, Row } from '../../../shared/ui/List'
import { createWritingApi } from '../api/writing-api'
import { writingCopy } from '../writing.copy'

/** One line on the parent's home page, only while a text is waiting. */
export function WaitingToMark({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const waiting = useLoad(
    'children-writing',
    useCallback(
      (signal: AbortSignal) =>
        createWritingApi(request, signal).childrenPieces(),
      [request],
    ),
  )
  const count = waiting.value?.filter(
    (piece) => piece.status === 'SUBMITTED',
  ).length
  if (!count) return null
  return (
    <List>
      <Row
        lead={
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-subtle text-action">
            <Icon name="pencil" />
          </span>
        }
        title={writingCopy(locale).guardian.waiting(count)}
        href="#/marking"
      />
    </List>
  )
}
