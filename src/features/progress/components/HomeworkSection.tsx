import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { AppError } from '../../../shared/errors/app-error'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { dayOf, languageOf } from '../../../shared/i18n/language'
import { Dialog } from '../../../shared/ui/Dialog'
import { Icon } from '../../../shared/ui/Icon'
import { CheckRow, FirstFew, List, Row } from '../../../shared/ui/List'
import { Select } from '../../../shared/ui/Select'
import {
  Alert,
  Badge,
  Button,
  Card,
  givenName,
  LoadFailed,
  Loading,
} from '../../../shared/ui/ui'
import { createProgressApi } from '../api/progress-api'
import { dayAhead, dayName, dueText, lessonFacts } from '../homework'
import type { ProgressCopy } from '../progress.copy'
import type { Homework, Overview } from '../progress.types'

const longest = 28
/** Someone else changed it, so what is shown is old. Other failures keep the page. */
const orOld = async (send: () => Promise<unknown>, renew: () => void) => {
  try {
    await send()
  } catch (error) {
    if (
      error instanceof AppError &&
      ['conflict', 'not-found'].includes(error.kind)
    )
      renew()
    throw error
  }
}

function DueDay({
  value,
  onChange,
  disabled,
  locale,
  c,
}: {
  value: string
  onChange: (day: string) => void
  disabled: boolean
  locale: string
  c: ProgressCopy
}) {
  const days = Array.from({ length: longest + 1 }, (_, index) =>
    dayAhead(index),
  )
  return (
    <Select
      label={c.homework.dueDay}
      disabled={disabled}
      // A day that has passed can be seen, but not chosen again.
      options={(days.includes(value) ? days : [value, ...days]).map((day) => ({
        value: day,
        text: dayName(day, locale, c).replace(/^./, (first) =>
          first.toUpperCase(),
        ),
      }))}
      value={value}
      onChange={onChange}
    />
  )
}

/** What a parent wants the child to finish, and how it went. */
export function HomeworkSection({
  request,
  student,
  locale,
  c,
}: {
  request: AuthorizedApiRequest
  student: Overview
  locale: string
  c: ProgressCopy
}) {
  const h = c.homework
  const language = languageOf(locale)
  const base = `guardian/students/${encodeURIComponent(student.studentId)}`
  const homework = useLoad(
    base,
    useCallback(
      (signal: AbortSignal) =>
        createProgressApi(request, signal, base).homework(),
      [request, base],
    ),
  )
  const [choosing, setChoosing] = useState(false)
  const [opened, setOpened] = useState('')
  const command = useCommand(() => h.failed)
  const api = createProgressApi(request, undefined, base)
  const change = async (
    item: Homework,
    dueOn: string | null,
    send: () => Promise<unknown>,
  ) => {
    const sent = await command.run(
      'change',
      [item.id, dueOn],
      () => orOld(send, homework.reload),
      '',
    )
    if (!sent) return
    setOpened('')
    homework.reload()
  }
  const { open = [], finished = [] } = homework.value ?? {}
  const canSet = student.nextStep === 'LEARN'
  return (
    <section className="space-y-3">
      <div className="flex min-h-9 items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{h.title}</h3>
        {canSet && homework.value && (
          <Button kind="soft" icon="plus" onClick={() => setChoosing(true)}>
            {h.set}
          </Button>
        )}
      </div>
      {homework.failed ? (
        <LoadFailed
          message={c.failed}
          retry={c.retry}
          onRetry={homework.reload}
        />
      ) : !homework.value ? (
        <Loading label={c.loading} />
      ) : (
        <>
          {open.length === 0 && (
            <Card className="text-ink-soft">{canSet ? h.none : h.waiting}</Card>
          )}
          {open.length > 0 && (
            <List>
              {open.map((item) => (
                <Row
                  key={item.id}
                  title={item.title[language]}
                  note={
                    <>
                      {lessonFacts(item, c)}
                      <span className="block">
                        <Badge plain tone={item.late ? 'warning' : 'neutral'}>
                          {dueText(item, locale, c)}
                        </Badge>
                      </span>
                    </>
                  }
                  expanded={opened === item.id}
                  onClick={() => {
                    command.clear()
                    setOpened(opened === item.id ? '' : item.id)
                  }}
                >
                  {opened === item.id && (
                    <div className="space-y-4">
                      {item.locked ? (
                        <p className="text-sm text-ink-soft">{h.locked}</p>
                      ) : (
                        <DueDay
                          value={item.dueOn}
                          onChange={(day) =>
                            void change(item, day, () =>
                              api.setHomework([item.lessonId], day),
                            )
                          }
                          disabled={command.busy}
                          locale={locale}
                          c={c}
                        />
                      )}
                      {command.error && (
                        <Alert tone="danger">{command.error}</Alert>
                      )}
                      <Button
                        kind="softDanger"
                        disabled={command.busy}
                        onClick={() =>
                          void change(item, null, () =>
                            api.removeHomework(item.id),
                          )
                        }
                      >
                        {h.remove}
                      </Button>
                    </div>
                  )}
                </Row>
              ))}
            </List>
          )}
          {finished.length > 0 && (
            <FirstFew items={finished} few={3} more={c.more}>
              {(shown) => (
                <List>
                  {shown.map((item) => (
                    <Row
                      key={item.id}
                      lead={
                        <Icon name="check" className="size-5 text-success" />
                      }
                      title={item.title[language]}
                      note={[
                        h.finished(dayName(dayOf(item.finishedAt!), locale, c)),
                        item.late && h.late,
                        item.quiz
                          ? h.quiz(item.quiz.correct, item.quiz.total)
                          : h.noQuiz,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    />
                  ))}
                </List>
              )}
            </FirstFew>
          )}
        </>
      )}
      {choosing && (
        <ChooseLessons
          request={request}
          base={base}
          title={h.setFor(givenName(student.name))}
          onClose={(saved) => {
            setChoosing(false)
            if (saved) homework.reload()
          }}
          locale={locale}
          c={c}
        />
      )}
    </section>
  )
}

function ChooseLessons({
  request,
  base,
  title,
  onClose,
  locale,
  c,
}: {
  request: AuthorizedApiRequest
  base: string
  title: string
  onClose: (saved: boolean) => void
  locale: string
  c: ProgressCopy
}) {
  const h = c.homework
  const lessons = useLoad(
    base,
    useCallback(
      (signal: AbortSignal) =>
        createProgressApi(request, signal, base).homeworkLessons(),
      [request, base],
    ),
  )
  const [chosen, setChosen] = useState<string[]>([])
  const [dueOn, setDueOn] = useState(dayAhead(3))
  const command = useCommand((error) =>
    error instanceof AppError && error.kind === 'conflict'
      ? h.changed
      : h.failed,
  )
  const save = async () => {
    if (
      await command.run(
        'set',
        [chosen, dueOn],
        () =>
          orOld(
            () =>
              createProgressApi(request, undefined, base).setHomework(
                chosen,
                dueOn,
              ),
            () => {
              setChosen([])
              lessons.reload()
            },
          ),
        '',
      )
    )
      onClose(true)
  }
  // What can be chosen comes first; the path keeps its order otherwise.
  const items = [...(lessons.value ?? [])].sort(
    (a, b) => Number(a.locked) - Number(b.locked),
  )
  return (
    <Dialog
      title={title}
      closeLabel={h.close}
      onClose={() => onClose(false)}
      footer={
        <Button
          className="w-full"
          disabled={command.busy || chosen.length === 0}
          onClick={() => void save()}
        >
          {h.save(chosen.length)}
        </Button>
      }
    >
      {lessons.failed ? (
        <LoadFailed
          message={c.failed}
          retry={c.retry}
          onRetry={lessons.reload}
        />
      ) : !lessons.value ? (
        <Loading label={c.loading} />
      ) : items.length === 0 ? (
        <p>{h.allDone}</p>
      ) : (
        <div className="space-y-5">
          <DueDay
            value={dueOn}
            onChange={setDueOn}
            disabled={command.busy}
            locale={locale}
            c={c}
          />
          {command.error && <Alert tone="danger">{command.error}</Alert>}
          <fieldset disabled={command.busy}>
            <legend className="mb-1.5 text-sm font-semibold">
              {h.lessons}
            </legend>
            <FirstFew items={items} few={10} more={c.more}>
              {(shown) => (
                <List plain>
                  {shown.map((item) => {
                    const title = item.title[languageOf(locale)]
                    const due =
                      item.dueOn &&
                      ` · ${dueText({ dueOn: item.dueOn, late: item.dueOn < dayAhead(0) }, locale, c)}`
                    return item.locked ? (
                      <Row
                        key={item.lessonId}
                        lead={
                          <Icon
                            name="lock"
                            className="size-5 shrink-0 text-ink-soft"
                          />
                        }
                        title={
                          <span className="font-normal text-ink-soft">
                            {title}
                          </span>
                        }
                        note={
                          <>
                            {h.locked}
                            {due}
                          </>
                        }
                      />
                    ) : (
                      <CheckRow
                        key={item.lessonId}
                        title={title}
                        note={
                          <>
                            {lessonFacts(item, c)}
                            {due}
                          </>
                        }
                        checked={chosen.includes(item.lessonId)}
                        disabled={
                          chosen.length === 20 &&
                          !chosen.includes(item.lessonId)
                        }
                        onChange={(checked) =>
                          setChosen(
                            checked
                              ? [...chosen, item.lessonId]
                              : chosen.filter((id) => id !== item.lessonId),
                          )
                        }
                      />
                    )
                  })}
                </List>
              )}
            </FirstFew>
          </fieldset>
        </div>
      )}
    </Dialog>
  )
}
