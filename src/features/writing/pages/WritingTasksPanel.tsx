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
  Badge,
  Button,
  Card,
  EmptyState,
  LoadFailed,
  Loading,
} from '../../../shared/ui/ui'
import { createWritingApi } from '../api/writing-api'
import { EnglishText, TaskText } from '../components/TaskText'
import { writingCopy, writingError } from '../writing.copy'
import type { AdminTask } from '../writing.types'

/** The administrator reads the writing tasks and approves them. */
export function WritingTasksPanel({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = writingCopy(locale)
  const a = c.admin
  const language = languageOf(locale)
  const tasks = useLoad(
    'writing-tasks',
    useCallback(
      (signal: AbortSignal) => createWritingApi(request, signal).adminTasks(),
      [request],
    ),
  )
  const command = useCommand((error) => writingError(error, c))
  const [grade, setGrade] = useState(0)
  const [waitingOnly, setWaitingOnly] = useState(true)
  const [asking, setAsking] = useState(false)
  const [open, setOpen] = useState<AdminTask | null>(null)
  if (!tasks.value)
    return tasks.failed ? (
      <LoadFailed message={c.failed} retry={c.retry} onRetry={tasks.reload} />
    ) : (
      <Loading label={c.loading} />
    )
  const all = tasks.value.filter((task) => task.status !== 'RETIRED')
  const shown = all.filter(
    (task) =>
      (grade === 0 || task.grade === grade) &&
      (!waitingOnly || task.status === 'DRAFT'),
  )
  const drafts = shown.filter((task) => task.status === 'DRAFT')
  const approve = async (items: AdminTask[], success: string) => {
    const ids = items.map((task) => task.id)
    const done = await command.run(
      'approve',
      ids,
      () => createWritingApi(request).approve(ids),
      success,
    )
    setAsking(false)
    tasks.reload()
    return done
  }
  return (
    <section aria-label={a.tasks} className="space-y-4">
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
          <div className="space-y-6">
            {command.notice && <Alert tone="success">{command.notice}</Alert>}
            <div className="flex flex-wrap gap-2">
              <Badge tone="info">{c.grade(open.grade)}</Badge>
              <Badge>{open.skill[language]}</Badge>
            </div>
            <TaskText task={open} language={language} c={c} />
            <EnglishText title={c.sample} text={open.sampleAnswer} />
            {command.error && <Alert tone="danger">{command.error}</Alert>}
            {open.status === 'DRAFT' && (
              <Button
                icon="check"
                disabled={command.busy}
                onClick={() => {
                  const next = drafts[drafts.indexOf(open) + 1] ?? null
                  void approve(
                    [open],
                    `${a.approved} ${open.title[language]}.`,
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
          value={all.filter((task) => task.status === 'APPROVED').length}
          max={all.length}
        />
      </Card>
      <div className="grid grid-cols-2 gap-3">
        <Select
          hideLabel
          label={a.gradeLabel}
          options={Array.from({ length: 13 }, (_, index) => ({
            value: String(index),
            text: index ? c.grade(index) : a.allGrades,
          }))}
          value={String(grade)}
          onChange={(value) => {
            setGrade(Number(value))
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
      {shown.length ? (
        <List>
          {shown.map((task) => (
            <Row
              key={task.id}
              title={task.title[language]}
              note={`${c.grade(task.grade)} · ${task.skill[language]}`}
              end={
                !waitingOnly && (
                  <Badge
                    tone={task.status === 'APPROVED' ? 'success' : 'warning'}
                  >
                    {a.status[task.status]}
                  </Badge>
                )
              }
              label={`${a.read}: ${task.title[language]}`}
              onClick={() => {
                command.clear()
                setOpen(task)
              }}
            />
          ))}
        </List>
      ) : (
        <EmptyState icon="check" title={a.none}>
          {a.noneHint}
        </EmptyState>
      )}
      {drafts.length > 1 &&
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
            {a.all(drafts.length)}
          </Button>
        ))}
    </section>
  )
}
