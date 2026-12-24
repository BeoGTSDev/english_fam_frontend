import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import {
  ApprovalProblem,
  ApproveAll,
  NothingWaiting,
  useApprovals,
} from '../../../shared/approvals'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { Dialog } from '../../../shared/ui/Dialog'
import { Groups, Row } from '../../../shared/ui/List'
import { Meter } from '../../../shared/ui/Meter'
import { Select } from '../../../shared/ui/Select'
import {
  Alert,
  Badge,
  Button,
  LoadFailed,
  Loading,
} from '../../../shared/ui/ui'
import { createWritingApi } from '../api/writing-api'
import { EnglishText, TaskText } from '../components/TaskText'
import { writingCopy } from '../writing.copy'
import type { AdminTask } from '../writing.types'

const groupSize = 6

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
  const approvals = useApprovals('task', (state) => {
    if (state.failed) tasks.reload()
  })
  const [notice, setNotice] = useState('')
  const [grade, setGrade] = useState(0)
  const [waitingOnly, setWaitingOnly] = useState(true)
  const [open, setOpen] = useState<AdminTask | null>(null)
  if (!tasks.value)
    return tasks.failed ? (
      <LoadFailed message={c.failed} retry={c.retry} onRetry={tasks.reload} />
    ) : (
      <Loading label={c.loading} />
    )
  const isWaiting = (task: AdminTask) =>
    task.status === 'DRAFT' && !approvals.sent.has(task.id)
  const isApproved = (task: AdminTask) =>
    task.status === 'APPROVED' || approvals.done.has(task.id)
  const all = tasks.value.filter((task) => task.status !== 'RETIRED')
  const shown = all.filter(
    (task) =>
      (grade === 0 || task.grade === grade) &&
      (!waitingOnly || isWaiting(task)),
  )
  const drafts = shown.filter(isWaiting)
  const approve = (items: AdminTask[], quiet: boolean) =>
    approvals.approve(
      items.map((task) => task.id),
      createWritingApi(request).approve,
      { size: groupSize, quiet },
    )
  return (
    <section aria-label={a.tasks} className="space-y-4">
      {open && (
        <Dialog
          key={open.id}
          title={open.title[language]}
          closeLabel={c.close}
          onClose={() => setOpen(null)}
          footer={
            isWaiting(open) && (
              <Button
                className="w-full"
                onClick={() => {
                  const next = drafts[drafts.indexOf(open) + 1] ?? null
                  approve([open], true)
                  setNotice(`${a.approved} ${open.title[language]}.`)
                  setOpen(next)
                }}
              >
                {a.approve}
              </Button>
            )
          }
        >
          <div className="space-y-6">
            {notice && <Alert tone="success">{notice}</Alert>}
            <ApprovalProblem kind="task" locale={locale} />
            <p className="text-sm text-ink-soft">
              {[
                c.grade(open.grade),
                open.skill[language],
                c.words(open.minWords, open.maxWords),
              ].join(' · ')}
            </p>
            <TaskText task={open} language={language} c={c} />
            <EnglishText title={c.sample} text={open.sampleAnswer} />
          </div>
        </Dialog>
      )}
      <Meter
        label={a.done}
        value={all.filter(isApproved).length}
        max={all.length}
      />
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
      {drafts.length > 1 && (
        <ApproveAll
          label={a.all(drafts.length)}
          question={a.confirm(drafts.length)}
          yes={a.yes}
          no={c.cancel}
          onApprove={() => approve(drafts, false)}
        />
      )}
      {shown.length ? (
        <Groups items={shown} by={(task) => c.grade(task.grade)}>
          {(task) => (
            <Row
              key={task.id}
              title={task.title[language]}
              note={task.skill[language]}
              end={
                !waitingOnly && (
                  <Badge tone={isApproved(task) ? 'success' : 'warning'}>
                    {a.status[isApproved(task) ? 'APPROVED' : task.status]}
                  </Badge>
                )
              }
              label={`${a.read}: ${task.title[language]}`}
              onClick={() => {
                setNotice('')
                setOpen(task)
              }}
            />
          )}
        </Groups>
      ) : (
        <NothingWaiting
          title={a.none}
          seeAll={a.seeAll}
          onSeeAll={waitingOnly ? () => setWaitingOnly(false) : undefined}
        />
      )}
    </section>
  )
}
