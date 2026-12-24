import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { Confirm } from '../../../shared/ui/Confirm'
import { Dialog } from '../../../shared/ui/Dialog'
import { List, Row } from '../../../shared/ui/List'
import { Meter } from '../../../shared/ui/Meter'
import { Select } from '../../../shared/ui/Select'
import {
  Alert,
  Button,
  Card,
  EmptyState,
  LoadFailed,
  Loading,
} from '../../../shared/ui/ui'
import type { Both } from '../../learning'
import { createWordsApi } from '../api/words-api'
import { wordsCopy, wordsError } from '../words.copy'
import type { AdminWord } from '../words.types'
import { WordLine } from './WordLine'

type LessonWords = {
  id: string
  title: Both
  level: number | null
  words: AdminWord[]
}
const draftsOf = (lessons: LessonWords[]) =>
  lessons.flatMap((lesson) =>
    lesson.words.filter((word) => word.status === 'DRAFT'),
  )

/** The administrator reads the words of each lesson and approves them. */
export function WordsPanel({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = wordsCopy(locale)
  const a = c.admin
  const language = languageOf(locale)
  const load = useLoad(
    'admin-words',
    useCallback(
      (signal: AbortSignal) => createWordsApi(request, signal).adminWords(),
      [request],
    ),
  )
  const command = useCommand((error) => wordsError(error, c))
  const [level, setLevel] = useState(0)
  const [waitingOnly, setWaitingOnly] = useState(true)
  const [asking, setAsking] = useState(false)
  const [open, setOpen] = useState<LessonWords | null>(null)
  if (!load.value)
    return load.failed ? (
      <LoadFailed message={c.failed} retry={c.retry} onRetry={load.reload} />
    ) : (
      <Loading label={c.loading} />
    )
  const all = load.value.filter((word) => word.status !== 'RETIRED')
  const lessons: LessonWords[] = []
  for (const word of all) {
    const last = lessons.at(-1)
    if (last?.id === word.lessonId) last.words.push(word)
    else
      lessons.push({
        id: word.lessonId,
        title: word.lesson,
        level: word.level,
        words: [word],
      })
  }
  const shown = lessons.filter(
    (lesson) =>
      (level === 0 || lesson.level === level) &&
      (!waitingOnly || draftsOf([lesson]).length > 0),
  )
  const waiting = shown.filter((lesson) => draftsOf([lesson]).length > 0)
  const drafts = draftsOf(waiting)
  const levels = [
    ...new Set(lessons.flatMap((lesson) => lesson.level ?? [])),
  ].sort((first, second) => first - second)
  const approve = async (words: AdminWord[], success: string) => {
    const ids = words.map((word) => word.id)
    const done = await command.run(
      'approve',
      ids,
      () => createWordsApi(request).approve(ids),
      success,
    )
    setAsking(false)
    load.reload()
    return done
  }
  return (
    <section aria-label={c.title} className="space-y-4">
      {!open && command.notice && (
        <Alert tone="success">{command.notice}</Alert>
      )}
      {!open && command.error && <Alert tone="danger">{command.error}</Alert>}
      {open && (
        <Dialog
          key={open.id}
          title={open.title[language]}
          closeLabel={c.close}
          onClose={() => {
            if (command.busy) return
            command.clear()
            setOpen(null)
          }}
        >
          <div className="space-y-4">
            {command.notice && <Alert tone="success">{command.notice}</Alert>}
            <List>
              {open.words.map((word) => (
                <WordLine key={word.id} word={word} example c={c} />
              ))}
            </List>
            {command.error && <Alert tone="danger">{command.error}</Alert>}
            {draftsOf([open]).length > 0 && (
              <Button
                icon="check"
                disabled={command.busy}
                onClick={() => {
                  const place = waiting.findIndex(({ id }) => id === open.id)
                  const next = waiting[place + 1] ?? null
                  void approve(
                    draftsOf([open]),
                    `${a.approvedOf} ${open.title[language]}.`,
                  ).then((done) => {
                    if (done) setOpen(next)
                  })
                }}
              >
                {a.approve}
              </Button>
            )}
          </div>
        </Dialog>
      )}
      <Card className="p-4">
        <Meter
          label={a.done}
          value={all.filter((word) => word.status === 'APPROVED').length}
          max={all.length}
        />
      </Card>
      <div className="grid grid-cols-2 gap-3">
        <Select
          hideLabel
          label={a.levelLabel}
          options={[0, ...levels].map((value) => ({
            value: String(value),
            text: value ? a.level(value) : a.allLevels,
          }))}
          value={String(level)}
          onChange={(value) => {
            setLevel(Number(value))
            setAsking(false)
          }}
        />
        <Select
          hideLabel
          label={a.filter}
          options={[
            { value: 'waiting', text: a.waiting },
            { value: 'all', text: a.everything },
          ]}
          value={waitingOnly ? 'waiting' : 'all'}
          onChange={(value) => {
            setWaitingOnly(value === 'waiting')
            setAsking(false)
          }}
        />
      </div>
      {waiting.length > 1 &&
        (asking ? (
          <Confirm
            question={a.confirm(drafts.length)}
            yes={a.yes}
            no={c.cancel}
            busy={command.busy}
            onCancel={() => setAsking(false)}
            onConfirm={() => void approve(drafts, a.allDone(drafts.length))}
          />
        ) : (
          <Button
            kind="secondary"
            disabled={command.busy}
            onClick={() => setAsking(true)}
          >
            {a.all(drafts.length, waiting.length)}
          </Button>
        ))}
      {shown.length ? (
        <List>
          {shown.map((lesson) => (
            <Row
              key={lesson.id}
              title={lesson.title[language]}
              note={[
                ...(lesson.level ? [a.level(lesson.level)] : []),
                a.words(lesson.words.length),
                ...(draftsOf([lesson]).length ? [] : [a.approved]),
              ].join(' · ')}
              label={`${a.read}: ${lesson.title[language]}`}
              onClick={() => {
                command.clear()
                setOpen(lesson)
              }}
            />
          ))}
        </List>
      ) : (
        <EmptyState icon="check" title={a.none}>
          {a.noneHint}
        </EmptyState>
      )}
    </section>
  )
}
