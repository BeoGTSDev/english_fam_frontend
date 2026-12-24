import { useState } from 'react'
import type { AppLanguage } from '../../../shared/i18n/language'
import { Dialog } from '../../../shared/ui/Dialog'
import { Segmented } from '../../../shared/ui/Segmented'
import { Alert, Button, Field, fieldClass } from '../../../shared/ui/ui'
import type { WritingCopy } from '../writing.copy'
import { checks, type Marks, type PieceToMark } from '../writing.types'
import { MarksList } from './MarksList'
import { EnglishText, TaskText } from './TaskText'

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
  const complete = checks.every((check) => marks[check] !== undefined)
  return (
    <Dialog
      title={piece.task.title[language]}
      closeLabel={c.close}
      onClose={onClose}
    >
      <div className="space-y-6">
        <TaskText task={piece.task} language={language} c={c} />
        <EnglishText title={g.text(piece.studentName)} text={piece.body} />
        <EnglishText title={c.sample} text={piece.task.sampleAnswer} />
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
          <>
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
                className={fieldClass}
              />
            </Field>
            {error && <Alert tone="danger">{error}</Alert>}
            <div className="space-y-2">
              <Button
                className="w-full sm:w-auto"
                disabled={busy || !complete}
                onClick={() => onSend(marks as Marks, comment)}
              >
                {g.send}
              </Button>
              {!complete && <p className="text-sm text-ink-soft">{g.rest}</p>}
            </div>
          </>
        )}
      </div>
    </Dialog>
  )
}
