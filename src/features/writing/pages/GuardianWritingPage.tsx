import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { dayFormat, languageOf } from '../../../shared/i18n/language'
import { List, Row } from '../../../shared/ui/List'
import {
  Alert,
  Avatar,
  EmptyState,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { createWritingApi } from '../api/writing-api'
import { MarkDialog } from '../components/MarkDialog'
import { writingCopy, writingError } from '../writing.copy'
import { checks, type PieceToMark } from '../writing.types'

export function GuardianWritingPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = writingCopy(locale)
  const g = c.guardian
  const language = languageOf(locale)
  const day = dayFormat(locale)
  const pieces = useLoad(
    'children-writing',
    useCallback(
      (signal: AbortSignal) =>
        createWritingApi(request, signal).childrenPieces(),
      [request],
    ),
  )
  const command = useCommand((error) => writingError(error, c))
  const [open, setOpen] = useState<PieceToMark | null>(null)
  const waiting = (pieces.value ?? []).filter(
    (piece) => piece.status === 'SUBMITTED',
  )
  const marked = (pieces.value ?? []).filter((piece) => piece.marks)
  const rows = (items: PieceToMark[], action: string) => (
    <List>
      {items.map((piece) => (
        <Row
          key={piece.id}
          lead={<Avatar name={piece.studentName} />}
          title={piece.studentName}
          note={[
            piece.task.title[language],
            day(piece.submittedAt),
            ...(piece.marks
              ? [
                  // In one piece, so that no word stands alone.
                  g
                    .good(
                      checks.filter((check) => piece.marks![check] === 2)
                        .length,
                      checks.length,
                    )
                    .replaceAll(' ', '\u00a0'),
                ]
              : []),
          ].join(' · ')}
          label={`${action}: ${piece.studentName}, ${piece.task.title[language]}`}
          onClick={() => {
            command.clear()
            setOpen(piece)
          }}
        />
      ))}
    </List>
  )
  return (
    <div className="space-y-5">
      <PageHeader title={g.title} />
      {!open && command.notice && (
        <Alert tone="success">{command.notice}</Alert>
      )}
      {open && (
        <MarkDialog
          key={open.id}
          piece={open}
          language={language}
          error={command.error}
          busy={command.busy}
          onClose={() => {
            if (!command.busy) setOpen(null)
          }}
          onSend={(marks, comment) =>
            void command
              .run(
                'mark',
                [open.id, marks, comment],
                () => createWritingApi(request).mark(open.id, marks, comment),
                g.done(open.studentName),
              )
              .then((done) => {
                if (done) setOpen(null)
                pieces.reload()
              })
          }
          c={c}
        />
      )}
      {pieces.value ? (
        <>
          {waiting.length ? (
            <section className="space-y-3">
              <h3 className="text-lg font-semibold">{g.toMark}</h3>
              {rows(waiting, g.open)}
            </section>
          ) : (
            <EmptyState icon="pencil" title={g.none} />
          )}
          {marked.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-lg font-semibold">{g.marked}</h3>
              {rows(marked, g.view)}
            </section>
          )}
        </>
      ) : pieces.failed ? (
        <LoadFailed
          message={c.failed}
          retry={c.retry}
          onRetry={pieces.reload}
        />
      ) : (
        <Loading label={c.loading} shape="people" />
      )}
    </div>
  )
}
