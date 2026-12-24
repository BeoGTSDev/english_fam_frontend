import { useState } from 'react'
import type { AppLanguage } from '../../../shared/i18n/language'
import { Dialog } from '../../../shared/ui/Dialog'
import { Segmented } from '../../../shared/ui/Segmented'
import { Alert, Button, Field, fieldClass } from '../../../shared/ui/ui'
import type { WritingCopy } from '../writing.copy'
import { checks, type Marks, type PieceToMark } from '../writing.types'
import { MarksList } from './MarksList'
import { EnglishText, More, TaskText } from './TaskText'

export function MarkDialog({
  piece,
  language,
  error,
  busy,
  onSend,
  onClose,
  c,
}: {
  piece: PieceToMark
  language: AppLanguage
  error: string
  busy: boolean
  onSend: (marks: Marks, comment: string) => void
  onClose: () => void
  c: WritingCopy
}) {
  const g = c.guardian
  const [marks, setMarks] = useState<Partial<Marks>>({})
  const [comment, setComment] = useState('')
  const left = checks.filter((check) => marks[check] === undefined).length
  return (
    <Dialog
      title={g.text(piece.studentName)}
      closeLabel={c.close}
      onClose={onClose}
      wide
      footer={
        !piece.marks && (
          <div className="space-y-2">
            {error && <Alert tone="danger">{error}</Alert>}
            <div className="flex items-center justify-end gap-4">
              {left > 0 && (
                <p role="status" className="text-ink-soft">
                  {g.rest(left)}
                </p>
              )}
              <Button
                disabled={busy || left > 0}
                onClick={() => onSend(marks as Marks, comment)}
              >
                {g.send}
              </Button>
            </div>
          </div>
        )
      }
    >
      <div className="grid gap-6 pt-3 lg:grid-cols-2 lg:gap-8">
        {/* On a wide screen the text stays beside the questions. */}
        <div className="space-y-4 lg:sticky lg:top-0 lg:self-start">
          <TaskText brief task={piece.task} language={language} c={c} />
          <div className="rounded-xl bg-canvas p-4">
            <EnglishText text={piece.body} />
          </div>
          <More title={c.sample}>
            <EnglishText text={piece.task.sampleAnswer} />
          </More>
        </div>
        {piece.marks ? (
          <div>
            <MarksList marks={piece.marks} c={c} />
            {piece.comment && (
              <p className="mt-3 rounded-xl bg-brand-subtle p-4 break-words whitespace-pre-line">
                {piece.comment}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="space-y-4">
              {checks.map((check) => (
                <Segmented
                  key={check}
                  label={c.check[check]}
                  options={c.mark.map((text, value) => ({
                    value: String(value),
                    text,
                  }))}
                  value={marks[check] === undefined ? '' : String(marks[check])}
                  onChange={(value) =>
                    setMarks((current) => ({
                      ...current,
                      [check]: Number(value),
                    }))
                  }
                />
              ))}
            </div>
            <Field label={g.comment}>
              <textarea
                rows={3}
                maxLength={1000}
                value={comment}
                onChange={({ target }) => setComment(target.value)}
                className={`${fieldClass} resize-none`}
              />
            </Field>
          </div>
        )}
      </div>
    </Dialog>
  )
}
