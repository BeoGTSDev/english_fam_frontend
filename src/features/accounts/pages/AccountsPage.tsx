import { useCallback, useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { Icon } from '../../../shared/ui/Icon'
import {
  Alert,
  Avatar,
  Badge,
  Button,
  EmptyState,
  Field,
  fieldClass,
  LoadFailed,
  Loading,
  PageHeader,
  type Tone,
} from '../../../shared/ui/ui'
import { accountsCopy, errorMessage, type AccountsCopy } from '../accounts.copy'
import {
  schoolGrades,
  type Account,
  type AccountRole,
  type AccountStatus,
  type NewAccount,
  type SchoolGrade,
} from '../accounts.types'
import { createAccountsApi } from '../api/accounts-api'
import { Confirmation } from '../components/Confirmation'
import { CreateAccountDialog } from '../components/CreateAccountDialog'

function SkipPlacementForm({
  name,
  busy,
  onSkip,
  onCancel,
  c,
}: {
  name: string
  busy: boolean
  onSkip: (reason: string) => void
  onCancel: () => void
  c: AccountsCopy
}) {
  const [reason, setReason] = useState('')
  return (
    <form
      aria-label={`${c.skip}: ${name}`}
      className="w-full rounded-xl bg-amber-50 p-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (reason.trim()) onSkip(reason.trim())
      }}
    >
      <Field label={c.skipReason}>
        <textarea
          className={fieldClass}
          autoFocus
          required
          rows={2}
          maxLength={1000}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </Field>
      <p className="mt-1 mb-3 text-sm text-ink-soft">{c.skipHint}</p>
      <div className="flex flex-wrap gap-3">
        <Button kind="secondary" disabled={busy} onClick={onCancel}>
          {c.cancel}
        </Button>
        <Button type="submit" disabled={busy || !reason.trim()}>
          {c.skip}
        </Button>
      </div>
    </form>
  )
}

function GradeForm({
  account,
  busy,
  onSave,
  onCancel,
  c,
}: {
  account: Account
  busy: boolean
  onSave: (grade: SchoolGrade) => void
  onCancel: () => void
  c: AccountsCopy
}) {
  const [grade, setGrade] = useState<SchoolGrade>(
    account.school_grade ?? 'GRADE_1',
  )
  return (
    <form
      aria-label={`${c.grade}: ${account.display_name}`}
      className="w-full rounded-xl bg-brand-subtle p-4"
      onSubmit={(event) => {
        event.preventDefault()
        onSave(grade)
      }}
    >
      <Field label={c.gradeLabel}>
        <select
          className={fieldClass}
          autoFocus
          value={grade}
          onChange={(event) => setGrade(event.target.value as SchoolGrade)}
        >
          {schoolGrades.map((item) => (
            <option key={item} value={item}>
              {c.gradeName(item)}
            </option>
          ))}
        </select>
      </Field>
      <p className="mt-1 mb-3 text-sm text-ink-soft">{c.gradeHint}</p>
      <div className="flex flex-wrap gap-3">
        <Button kind="secondary" disabled={busy} onClick={onCancel}>
          {c.cancel}
        </Button>
        <Button type="submit" disabled={busy}>
          {c.gradeSave}
        </Button>
      </div>
    </form>
  )
}

type RowAction = 'grade' | 'pause' | 'close' | 'reactivate' | 'skip' | 'unskip'

const rowActions = (account: Account): RowAction[] => {
  if (account.role === 'ADMIN') return []
  if (account.account_status !== 'ACTIVE') return ['reactivate']
  const placement: RowAction[] =
    account.placement_state === 'REQUIRED'
      ? ['skip']
      : account.placement_state === 'OVERRIDDEN'
        ? ['unskip']
        : []
  return [
    ...(account.role === 'STUDENT' ? (['grade'] as const) : []),
    ...placement,
    'pause',
    'close',
  ]
}

const statusTone: Record<AccountStatus, Tone> = {
  ACTIVE: 'success',
  SUSPENDED: 'warning',
  DISABLED: 'danger',
}

function AccountRow({
  account,
  busy,
  onAction,
  c,
}: {
  account: Account
  busy: boolean
  onAction: (
    account: Account,
    action: RowAction,
    reason?: string,
  ) => Promise<boolean>
  c: AccountsCopy
}) {
  const [open, setOpen] = useState(false)
  const [asking, setAsking] = useState<RowAction | null>(null)
  const apply = async (action: RowAction, reason?: string) => {
    if (!(await onAction(account, action, reason))) return
    setAsking(null)
    setOpen(false)
  }
  const cancel = () => setAsking(null)
  const questions = {
    pause: c.confirmPause,
    close: c.confirmClose,
    unskip: c.confirmUnskip,
  }
  const actions = rowActions(account)
  return (
    <li className="rounded-2xl border border-line-soft bg-white p-4 shadow-card">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Avatar name={account.display_name} />
        <div className="min-w-0 grow basis-28">
          <p className="font-semibold break-words">{account.display_name}</p>
          <p className="text-sm break-all text-ink-soft">{account.email}</p>
        </div>
        <div className="order-1 flex w-full flex-wrap gap-2 sm:order-none sm:w-auto">
          <Badge tone="info">{c[account.role]}</Badge>
          <Badge tone={statusTone[account.account_status]}>
            {c[account.account_status]}
          </Badge>
          {account.role === 'STUDENT' && (
            <Badge tone={account.school_grade ? 'neutral' : 'warning'}>
              {account.school_grade
                ? c.gradeName(account.school_grade)
                : c.noGrade}
            </Badge>
          )}
          {account.placement_state && (
            <Badge>{c.placement[account.placement_state]}</Badge>
          )}
        </div>
        {actions.length > 0 && (
          <Button
            kind="ghost"
            aria-expanded={open}
            aria-label={`${c.manage}: ${account.display_name}`}
            onClick={() => {
              setOpen(!open)
              setAsking(null)
            }}
          >
            {c.manage}
            <Icon
              name="down"
              className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`}
            />
          </Button>
        )}
      </div>
      {open && (
        <div className="mt-4 border-t border-line-soft pt-4">
          {!asking && (
            <div className="flex flex-wrap gap-2">
              {actions.map((action) => (
                <Button
                  key={action}
                  kind={action === 'close' ? 'danger' : 'secondary'}
                  disabled={busy}
                  aria-label={`${c[action]}: ${account.display_name}`}
                  onClick={() =>
                    action === 'reactivate'
                      ? void apply(action)
                      : setAsking(action)
                  }
                >
                  {c[action]}
                </Button>
              ))}
            </div>
          )}
          {asking === 'grade' && (
            <GradeForm
              c={c}
              busy={busy}
              account={account}
              onSave={(grade) => void apply('grade', grade)}
              onCancel={cancel}
            />
          )}
          {asking === 'skip' && (
            <SkipPlacementForm
              c={c}
              busy={busy}
              name={account.display_name}
              onSkip={(reason) => void apply('skip', reason)}
              onCancel={cancel}
            />
          )}
          {(asking === 'pause' ||
            asking === 'close' ||
            asking === 'unskip') && (
            <Confirmation
              c={c}
              busy={busy}
              question={`${questions[asking]}: ${account.display_name}?`}
              onConfirm={() => void apply(asking)}
              onCancel={cancel}
            />
          )}
        </div>
      )}
    </li>
  )
}

const searchable = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase()

export function AccountsPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = accountsCopy(locale)
  const api = useMemo(() => createAccountsApi(request), [request])
  const load = useCallback((signal: AbortSignal) => api.list(signal), [api])
  const accounts = useLoad('accounts', load)
  const command = useCommand((error) => errorMessage(error, c))
  const [creating, setCreating] = useState(false)
  const [search, setSearch] = useState('')
  const [role, setRole] = useState<AccountRole | 'ALL'>('ALL')
  const shown = accounts.value?.filter(
    (item) =>
      (role === 'ALL' || item.role === role) &&
      searchable(`${item.display_name} ${item.email ?? ''}`).includes(
        searchable(search.trim()),
      ),
  )

  const create = async (input: NewAccount) => {
    const done = await command.run(
      'create',
      input,
      (key) => api.create(input, key),
      `${c.created} ${input.display_name}.`,
    )
    if (!done) return
    setCreating(false)
    accounts.reload()
  }
  const act = async (account: Account, action: RowAction, reason = '') => {
    const id = account.profile_id
    const status = (account_status: AccountStatus) => (key: string) =>
      api.setStatus({ profile_id: id, account_status }, key)
    const send = {
      grade: (key: string) => api.setGrade(id, reason as SchoolGrade, key),
      pause: status('SUSPENDED'),
      close: status('DISABLED'),
      reactivate: status('ACTIVE'),
      skip: (key: string) => api.skipPlacement(id, reason, key),
      unskip: (key: string) => api.requirePlacement(id, key),
    }[action]
    const saved =
      action === 'grade'
        ? c.gradeSaved
        : action === 'skip'
          ? c.skipSaved
          : action === 'unskip'
            ? c.unskipSaved
            : c.statusChanged
    const done = await command.run(
      action,
      { id, reason },
      send,
      `${saved} ${account.display_name}.`,
    )
    if (done) accounts.reload()
    return done
  }
  return (
    <section aria-label={c.accounts} className="space-y-6">
      <PageHeader
        title={c.accounts}
        intro={c.accountsIntro}
        action={
          <Button
            icon="plus"
            onClick={() => {
              command.clear()
              setCreating(true)
            }}
          >
            {c.create}
          </Button>
        }
      />
      <div className="sticky top-16 z-10 lg:top-4">
        {command.notice && <Alert tone="success">{command.notice}</Alert>}
        {command.error && !creating && (
          <Alert tone="danger">{command.error}</Alert>
        )}
      </div>
      {creating && (
        <CreateAccountDialog
          c={c}
          busy={command.busy}
          error={command.error}
          onCreate={(input) => void create(input)}
          onClose={() => {
            if (command.busy) return
            command.clear()
            setCreating(false)
          }}
        />
      )}
      {shown ? (
        <>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
            <Field label={c.search}>
              <input
                type="search"
                className={fieldClass}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </Field>
            <Field label={c.show}>
              <select
                className={fieldClass}
                value={role}
                onChange={(event) =>
                  setRole(event.target.value as AccountRole | 'ALL')
                }
              >
                <option value="ALL">{c.all}</option>
                <option value="STUDENT">{c.STUDENT}</option>
                <option value="GUARDIAN">{c.GUARDIAN}</option>
                <option value="ADMIN">{c.ADMIN}</option>
              </select>
            </Field>
          </div>
          {shown.length ? (
            <ul aria-label={c.accounts} className="space-y-3">
              {shown.map((account) => (
                <AccountRow
                  key={account.profile_id}
                  account={account}
                  busy={command.busy}
                  onAction={act}
                  c={c}
                />
              ))}
            </ul>
          ) : (
            <EmptyState icon="search" title={c.noMatch}>
              {c.noMatchHint}
            </EmptyState>
          )}
        </>
      ) : accounts.failed ? (
        <LoadFailed
          message={c.errors.load}
          retry={c.retry}
          onRetry={accounts.reload}
        />
      ) : (
        <Loading label={c.loading} />
      )}
    </section>
  )
}
