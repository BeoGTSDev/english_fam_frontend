import { useState } from 'react'
import { List, Row } from '../../../shared/ui/List'
import { Button, EmptyState } from '../../../shared/ui/ui'
import type { FormQuestion, SessionDetail } from '../api/test-admin-api'
import type { TestAdminCopy } from '../test-admin.copy'

/** What a question asks, what is heard, and its right answer. */
export function QuestionText({
  question,
  answered = false,
  hideSample = false,
  c,
}: {
  question: FormQuestion
  /** The right answer was given, so it is not said twice. */
  answered?: boolean
  /** The sample stands beside the marks. */
  hideSample?: boolean
  c: TestAdminCopy
}) {
  const right = question.task
    ? [question.task.sample]
    : question.options.length
      ? question.options
          .filter((option) => question.right.includes(option.key))
          .map((option) => option.text)
      : question.right
  return (
    <div className="space-y-1">
      <p className="whitespace-pre-line">{question.text}</p>
      {question.script && (
        <p className="whitespace-pre-line text-ink-soft">“{question.script}”</p>
      )}
      {question.options.length > 0 && (
        <p className="text-ink-soft">
          {question.options.map((option) => option.text).join(' / ')}
        </p>
      )}
      {!answered && !hideSample && (
        <p className="font-medium text-success">
          {question.task ? c.form.sample : c.form.right}: {right.join(' / ')}
        </p>
      )}
    </div>
  )
}

/** The questions of the session. A draft can swap some, or be made again. */
export function TestFormReview({
  session,
  editable,
  busy,
  c,
  skills,
  onStep,
}: {
  session: SessionDetail
  editable: boolean
  busy: boolean
  c: TestAdminCopy
  skills: Record<string, string>
  onStep: (step: 'forms' | 'swap', body: unknown, done: string) => void
}) {
  const f = c.form
  const [open, setOpen] = useState('')
  const [kept, setKept] = useState<ReadonlySet<string>>(new Set())
  const make = () => onStep('forms', { kept: [...kept] }, f.made)
  if (!session.forms.length)
    return (
      <EmptyState icon="clipboard" title={f.none}>
        <p>{f.noneText}</p>
        {editable && (
          <Button className="mt-4" disabled={busy} onClick={make}>
            {f.make}
          </Button>
        )}
      </EmptyState>
    )
  return (
    <div className="space-y-5">
      {session.forms.map((form) => (
        <section key={form.id} className="space-y-3">
          <div>
            <h4 className="font-bold">{f.level(form.base_level)}</h4>
            <p className="text-ink-soft">
              {f.facts(form.questions.length, form.minutes)}
            </p>
          </div>
          {editable && form.shortages.length > 0 && (
            <p className="rounded-xl bg-warning-soft p-4 text-warning">
              {f.near}{' '}
              {[...new Set(form.shortages.map((s) => s.domain))]
                .map((domain) => {
                  const missing = form.shortages
                    .filter((s) => s.domain === domain)
                    .reduce((sum, s) => sum + s.missing, 0)
                  return `${skills[domain] ?? domain} ${missing}`
                })
                .join(', ')}
            </p>
          )}
          <List>
            {form.questions.map((question, index) => {
              const key = `${form.id}:${question.version_id}`
              const isOpen = open === key
              return (
                <Row
                  key={key}
                  title={
                    <span className="line-clamp-1">
                      {index + 1}. {question.text}
                    </span>
                  }
                  note={`${skills[question.domain] ?? question.domain} · ${f.at(question.level)}`}
                  expanded={isOpen}
                  onClick={() => setOpen(isOpen ? '' : key)}
                >
                  {isOpen && (
                    <div className="space-y-3">
                      <QuestionText question={question} c={c} />
                      {editable && (
                        <div className="flex flex-wrap items-center gap-4">
                          <Button
                            kind="soft"
                            icon="repeat"
                            disabled={busy}
                            onClick={() =>
                              onStep(
                                'swap',
                                {
                                  form_id: form.id,
                                  version_id: question.version_id,
                                },
                                f.made,
                              )
                            }
                          >
                            {f.swap}
                          </Button>
                          <label className="flex min-h-11 cursor-pointer items-center gap-2">
                            <input
                              type="checkbox"
                              className="tick"
                              checked={kept.has(question.version_id)}
                              onChange={(event) => {
                                const next = new Set(kept)
                                if (event.target.checked)
                                  next.add(question.version_id)
                                else next.delete(question.version_id)
                                setKept(next)
                              }}
                            />
                            {f.keep}
                          </label>
                        </div>
                      )}
                    </div>
                  )}
                </Row>
              )
            })}
          </List>
        </section>
      ))}
      {editable && (
        <div className="flex flex-wrap items-center gap-3">
          <Button kind="secondary" disabled={busy} onClick={make}>
            {f.again}
          </Button>
          {kept.size > 0 && (
            <p className="text-ink-soft">{f.kept(kept.size)}</p>
          )}
        </div>
      )}
    </div>
  )
}
