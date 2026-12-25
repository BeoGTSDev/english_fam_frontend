import { useState, type ReactNode } from 'react'
import type { useLoad } from '../hooks/useLoad'
import type { AppLanguage } from '../i18n/language'
import { Dialog } from '../ui/Dialog'
import { Groups, List, Row } from '../ui/List'
import { Meter } from '../ui/Meter'
import { Select } from '../ui/Select'
import { Alert, Badge, Button, LoadFailed, Loading } from '../ui/ui'
import type { ApprovalKind } from './approval-queue'
import { ApprovalProblem } from './ApprovalProvider'
import { ApproveAll, NothingWaiting } from './ApproveAll'
import { useApprovals } from './use-approvals'

export type ApprovalStatus = 'DRAFT' | 'APPROVED' | 'RETIRED'
interface Item {
  id: string
  title: Record<AppLanguage, string>
  status: ApprovalStatus
}
export interface ApprovalListCopy {
  loading: string
  failed: string
  retry: string
  close: string
  cancel: string
  /** A school grade or a level. */
  level: (level: number) => string
  allLevels: string
  levelLabel: string
  done: string
  filter: string
  waiting: string
  everything: string
  status: Record<ApprovalStatus, string>
  read: string
  approve: string
  approved: string
  all: (count: number) => string
  confirm: (count: number) => string
  yes: string
  none: string
  seeAll: string
}

/** The administrator reads one after the other and approves them. */
export function ApprovalList<T extends Item>({
  kind,
  label,
  load,
  levelOf,
  note,
  send,
  groupSize,
  locale,
  language,
  c,
  children,
}: {
  kind: ApprovalKind
  label: string
  load: ReturnType<typeof useLoad<T[]>>
  levelOf: (item: T) => number
  note: (item: T) => ReactNode
  send: (ids: string[]) => Promise<unknown>
  /** How many the server approves in one request. */
  groupSize: number
  locale: string
  language: AppLanguage
  c: ApprovalListCopy
  /** What there is to read before approving. */
  children: (item: T) => ReactNode
}) {
  const approvals = useApprovals(kind, (state) => {
    if (state.failed) load.reload()
  })
  const [notice, setNotice] = useState('')
  const [level, setLevel] = useState(0)
  const [waitingOnly, setWaitingOnly] = useState(true)
  const [open, setOpen] = useState<T | null>(null)
  if (!load.value)
    return load.failed ? (
      <LoadFailed message={c.failed} retry={c.retry} onRetry={load.reload} />
    ) : (
      <Loading label={c.loading} />
    )
  const isWaiting = (item: T) =>
    item.status === 'DRAFT' && !approvals.sent.has(item.id)
  const isApproved = (item: T) =>
    item.status === 'APPROVED' || approvals.done.has(item.id)
  const all = load.value.filter((item) => item.status !== 'RETIRED')
  const shown = all.filter(
    (item) =>
      (level === 0 || levelOf(item) === level) &&
      (!waitingOnly || isWaiting(item)),
  )
  const drafts = shown.filter(isWaiting)
  const levels = new Set(shown.map(levelOf)).size
  /** A heading for each single line would only repeat itself. */
  const flat = levels > 1 && levels === shown.length
  const approve = (items: T[], quiet: boolean) =>
    approvals.approve(
      items.map((item) => item.id),
      send,
      { size: groupSize, quiet },
    )
  const row = (item: T) => (
    <Row
      key={item.id}
      title={item.title[language]}
      note={
        <>
          {flat && `${c.level(levelOf(item))} · `}
          {note(item)}
        </>
      }
      end={
        !waitingOnly && (
          <Badge tone={isApproved(item) ? 'success' : 'warning'}>
            {c.status[isApproved(item) ? 'APPROVED' : item.status]}
          </Badge>
        )
      }
      label={`${c.read}: ${item.title[language]}`}
      onClick={() => {
        setNotice('')
        setOpen(item)
      }}
    />
  )
  return (
    <section aria-label={label} className="space-y-4">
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
                  setNotice(`${c.approved} ${open.title[language]}.`)
                  setOpen(next)
                }}
              >
                {c.approve}
              </Button>
            )
          }
        >
          <div className="space-y-6">
            {notice && <Alert tone="success">{notice}</Alert>}
            <ApprovalProblem kind={kind} locale={locale} />
            {children(open)}
          </div>
        </Dialog>
      )}
      <Meter
        label={c.done}
        value={all.filter(isApproved).length}
        max={all.length}
      />
      <div className="grid grid-cols-2 gap-3">
        <Select
          hideLabel
          label={c.levelLabel}
          options={Array.from({ length: 13 }, (_, index) => ({
            value: String(index),
            text: index ? c.level(index) : c.allLevels,
          }))}
          value={String(level)}
          onChange={(value) => {
            setLevel(Number(value))
          }}
        />
        <Select
          hideLabel
          label={c.filter}
          options={[
            { value: 'waiting', text: c.waiting },
            { value: 'all', text: c.everything },
          ]}
          value={waitingOnly ? 'waiting' : 'all'}
          onChange={(value) => {
            setWaitingOnly(value === 'waiting')
          }}
        />
      </div>
      {drafts.length > 1 && (
        <ApproveAll
          label={c.all(drafts.length)}
          question={c.confirm(drafts.length)}
          yes={c.yes}
          no={c.cancel}
          onApprove={() => approve(drafts, false)}
        />
      )}
      {shown.length ? (
        flat ? (
          <List>{shown.map(row)}</List>
        ) : (
          <Groups items={shown} by={(item) => c.level(levelOf(item))}>
            {row}
          </Groups>
        )
      ) : (
        <NothingWaiting
          title={c.none}
          seeAll={c.seeAll}
          onSeeAll={waitingOnly ? () => setWaitingOnly(false) : undefined}
        />
      )}
    </section>
  )
}
