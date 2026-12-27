import { useState } from 'react'
import type { AppLanguage } from '../../../shared/i18n/language'
import type { LongTask, Marks } from '../../../shared/question/answer'
import { List, Row } from '../../../shared/ui/List'
import { Segmented } from '../../../shared/ui/Segmented'
import { Button, Field, fieldClass } from '../../../shared/ui/ui'

const copy = {
  en: {
    title: 'Longer tasks',
    comment: 'Comment for the student',
    sample: 'Sample answer',
    save: 'Save the marks',
    change: 'Change the marks',
    answer: 'Your answer',
  },
  vi: {
    title: 'Bài viết và bài nói dài',
    comment: 'Nhận xét cho học sinh',
    sample: 'Bài mẫu',
    save: 'Lưu điểm',
    change: 'Sửa điểm',
    answer: 'Bài làm của bạn',
  },
}
type Guide = LongTask['guide']
const total = (guide: Guide, points: readonly number[]) =>
  `${points.reduce((sum, point) => sum + point, 0)}/${guide.reduce((sum, part) => sum + part.max, 0)}`

function Points({
  guide,
  marks,
  language,
}: {
  guide: Guide
  marks: Marks
  language: AppLanguage
}) {
  return (
    <div className="space-y-2">
      <dl className="space-y-1">
        {guide.map((part, at) => (
          <div key={part.name.en} className="flex justify-between gap-4">
            <dt>{part.name[language]}</dt>
            <dd className="shrink-0 font-semibold">
              {marks.points[at]}/{part.max}
            </dd>
          </div>
        ))}
      </dl>
      {marks.comment && (
        <p className="whitespace-pre-line text-ink-soft">“{marks.comment}”</p>
      )}
    </div>
  )
}

/** Where an Admin gives a mark for each part of the guide. */
export function MarkTask({
  task,
  marks,
  busy,
  language,
  onSave,
}: {
  task: LongTask
  marks: Marks | null
  busy: boolean
  language: AppLanguage
  /** Null when the session can no longer change. */
  onSave: ((marks: Marks) => void) | null
}) {
  const c = copy[language]
  const [points, setPoints] = useState<(number | null)[]>(
    () => marks?.points ?? task.guide.map(() => null),
  )
  const [comment, setComment] = useState(marks?.comment ?? '')
  const given = points.filter((point) => point !== null)
  if (!onSave)
    return marks && <Points {...{ marks, language }} guide={task.guide} />
  return (
    <form
      className="space-y-4 rounded-xl border border-line p-4"
      onSubmit={(event) => {
        event.preventDefault()
        onSave({ points: given, comment: comment.trim() })
      }}
    >
      {task.guide.map((part, at) => {
        const point = points[at] ?? null
        const meaning = part.marks.find((mark) => (point ?? -1) >= mark.from)
        return (
          <div key={part.name.en} className="space-y-1">
            <Segmented
              label={part.name[language]}
              value={point === null ? '' : String(point)}
              options={Array.from({ length: part.max + 1 }, (_, value) => ({
                value: String(value),
                text: String(value),
              }))}
              onChange={(value) =>
                setPoints(points.map((old, i) => (i === at ? +value : old)))
              }
            />
            {meaning && (
              <p className="text-sm text-ink-soft">{meaning.text[language]}</p>
            )}
          </div>
        )
      })}
      <details>
        <summary className="min-h-11 cursor-pointer py-2 font-medium">
          {c.sample}
        </summary>
        <p lang="en" className="whitespace-pre-line text-ink-soft">
          {task.sample}
        </p>
      </details>
      <Field label={c.comment}>
        <textarea
          className={fieldClass}
          rows={3}
          maxLength={1000}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
        />
      </Field>
      <Button
        type="submit"
        kind="secondary"
        disabled={busy || given.length < task.guide.length}
      >
        {marks ? c.change : c.save} · {total(task.guide, given)}
      </Button>
    </form>
  )
}

export type MarkedTask = Marks & { text: string; answer: string; guide: Guide }

/** What the student sees after the results are published. */
export function MarkedTasks({
  tasks,
  language,
}: {
  tasks: MarkedTask[]
  language: AppLanguage
}) {
  const c = copy[language]
  const [open, setOpen] = useState(-1)
  return tasks.length ? (
    <section aria-label={c.title} className="space-y-2">
      <h3 className="font-semibold">{c.title}</h3>
      <List>
        {tasks.map((task, at) => (
          <Row
            key={task.text}
            title={<span className="line-clamp-1">{task.text}</span>}
            end={
              <span className="shrink-0 font-semibold">
                {total(task.guide, task.points)}
              </span>
            }
            expanded={open === at}
            onClick={() => setOpen(open === at ? -1 : at)}
          >
            {open === at && (
              <div className="space-y-3">
                <p className="whitespace-pre-line">{task.text}</p>
                <Points marks={task} guide={task.guide} language={language} />
                <p className="font-medium">{c.answer}</p>
                <p lang="en" className="whitespace-pre-line text-ink-soft">
                  {task.answer}
                </p>
              </div>
            )}
          </Row>
        ))}
      </List>
    </section>
  ) : null
}
