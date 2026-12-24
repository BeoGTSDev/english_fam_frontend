import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import {
  ApprovalProblem,
  ApproveAll,
  useApprovals,
} from '../../../shared/approvals'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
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
import { wordsCopy } from '../words.copy'
import type { AdminWord } from '../words.types'
import { WordLine } from './WordLine'

type LessonWords = {
  id: string
  title: Both
  level: number | null
  words: AdminWord[]
}
// Twelve lessons.
const groupSize = 72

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
  const approvals = useApprovals('word', (state) => {
    if (state.failed) load.reload()
  })
  const draftsOf = (lessons: LessonWords[]) =>
    lessons.flatMap((lesson) =>
      lesson.words.filter(
        (word) => word.status === 'DRAFT' && !approvals.sent.has(word.id),
      ),
    )
  const [notice, setNotice] = useState('')
  const [level, setLevel] = useState(0)
  const [waitingOnly, setWaitingOnly] = useState(true)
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
  const approve = (words: AdminWord[], quiet: boolean) =>
    approvals.approve(
      words.map((word) => word.id),
      createWordsApi(request).approve,
      { size: groupSize, quiet },
    )
  return (
    <section aria-label={c.title} className="space-y-4">
      {open && (
        <Dialog
          key={open.id}
          title={open.title[language]}
          closeLabel={c.close}
          onClose={() => setOpen(null)}
        >
          <div className="space-y-4">
            {notice && <Alert tone="success">{notice}</Alert>}
            <ApprovalProblem kind="word" locale={locale} />
            <List>
              {open.words.map((word) => (
                <WordLine key={word.id} word={word} example c={c} />
              ))}
            </List>
            {draftsOf([open]).length > 0 && (
              <Button
                icon="check"
                onClick={() => {
                  const place = waiting.findIndex(({ id }) => id === open.id)
                  const next = waiting[place + 1] ?? null
                  approve(draftsOf([open]), true)
                  setNotice(`${a.approvedOf} ${open.title[language]}.`)
                  setOpen(next)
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
          value={
            all.filter(
              (word) =>
                word.status === 'APPROVED' || approvals.done.has(word.id),
            ).length
          }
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
          }}
        />
      </div>
      {waiting.length > 1 && (
        <ApproveAll
          label={a.all(drafts.length, waiting.length)}
          question={a.confirm(drafts.length)}
          yes={a.yes}
          no={c.cancel}
          onApprove={() => approve(drafts, false)}
        />
      )}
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
                setNotice('')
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
