import { useCallback, useMemo, useState, type FormEvent } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { accountsCopy, type AccountsCopy } from '../accounts.copy'
import type { Account, AccountStatus, NewAccount } from '../accounts.types'
import { createAccountsApi } from '../api/accounts-api'
import {
  card,
  Confirmation,
  field,
  LoadState,
  Messages,
  primary,
  secondary,
} from '../components/ui'
import { useCommand } from '../hooks/useCommand'
import { useLoad } from '../hooks/useLoad'

const emptyAccount: NewAccount = {
  role: 'STUDENT',
  display_name: '',
  email: '',
  initial_password: '',
  locale: 'vi-VN',
}

function CreateAccountForm({
  busy,
  onCreate,
  c,
}: {
  busy: boolean
  onCreate: (input: NewAccount) => Promise<boolean>
  c: AccountsCopy
}) {
  const [values, setValues] = useState(emptyAccount)
  const [visible, setVisible] = useState(false)
  const change = (next: Partial<NewAccount>) =>
    setValues((current) => ({ ...current, ...next }))
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const created = await onCreate({
      ...values,
      display_name: values.display_name.trim(),
      email: values.email.trim().toLowerCase(),
    })
    if (!created) return
    setValues({ ...emptyAccount, role: values.role, locale: values.locale })
    setVisible(false)
  }
  return (
    <form className={card} onSubmit={(event) => void submit(event)}>
      <h3 className="mb-4 text-lg font-semibold">{c.create}</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          {c.role}
          <select
            className={field}
            value={values.role}
            onChange={(event) =>
              change({ role: event.target.value as NewAccount['role'] })
            }
          >
            <option value="STUDENT">{c.STUDENT}</option>
            <option value="GUARDIAN">{c.GUARDIAN}</option>
          </select>
        </label>
        <label>
          {c.name}
          <input
            className={field}
            required
            pattern=".*\S.*"
            maxLength={200}
            autoComplete="off"
            value={values.display_name}
            onChange={(event) => change({ display_name: event.target.value })}
          />
        </label>
        <label>
          {c.email}
          <input
            className={field}
            required
            type="email"
            maxLength={320}
            autoComplete="off"
            value={values.email}
            onChange={(event) => change({ email: event.target.value })}
          />
        </label>
        <label>
          {c.language}
          <select
            className={field}
            value={values.locale}
            onChange={(event) =>
              change({ locale: event.target.value as NewAccount['locale'] })
            }
          >
            <option value="vi-VN">Tiếng Việt</option>
            <option value="en-US">English</option>
          </select>
        </label>
        <div className="sm:col-span-2">
          <label>
            {c.password}
            <input
              className={field}
              required
              type={visible ? 'text' : 'password'}
              minLength={12}
              maxLength={256}
              autoComplete="new-password"
              aria-describedby="password-hint"
              value={values.initial_password}
              onChange={(event) =>
                change({ initial_password: event.target.value })
              }
            />
          </label>
          <p id="password-hint" className="mt-1 text-sm text-slate-600">
            {c.passwordHint}
          </p>
          <label className="mt-2 inline-flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              checked={visible}
              onChange={(event) => setVisible(event.target.checked)}
            />
            {c.showPassword}
          </label>
        </div>
      </div>
      <button className={`${primary} mt-4`} disabled={busy}>
        {busy ? c.working : c.submitCreate}
      </button>
    </form>
  )
}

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
      className="mt-3 w-full rounded-xl border border-[#B45309] p-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (reason.trim()) onSkip(reason.trim())
      }}
    >
      <label>
        {c.skipReason}
        <textarea
          className={field}
          autoFocus
          required
          rows={2}
          maxLength={1000}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </label>
      <p className="mt-1 mb-3 text-sm text-slate-600">{c.skipHint}</p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className={secondary}
          disabled={busy}
          onClick={onCancel}
        >
          {c.cancel}
        </button>
        <button className={primary} disabled={busy || !reason.trim()}>
          {c.skip}
        </button>
      </div>
    </form>
  )
}

type RowAction = 'pause' | 'close' | 'reactivate' | 'skip' | 'unskip'

const rowActions = (account: Account): RowAction[] => {
  if (account.role === 'ADMIN') return []
  if (account.account_status !== 'ACTIVE') return ['reactivate']
  const placement: RowAction[] =
    account.placement_state === 'REQUIRED'
      ? ['skip']
      : account.placement_state === 'OVERRIDDEN'
        ? ['unskip']
        : []
  return [...placement, 'pause', 'close']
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
  const [asking, setAsking] = useState<RowAction | null>(null)
  const apply = async (action: RowAction, reason?: string) => {
    if (await onAction(account, action, reason)) setAsking(null)
  }
  const cancel = () => setAsking(null)
  const questions = {
    pause: c.confirmPause,
    close: c.confirmClose,
    unskip: c.confirmUnskip,
  }
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
      <div className="min-w-0">
        <p className="font-semibold break-words">{account.display_name}</p>
        <p className="text-sm break-all text-slate-600">{account.email}</p>
        <p className="text-sm text-slate-600">
          {c[account.role]} · {c[account.account_status]}
        </p>
        {account.placement_state && (
          <p className="text-sm text-slate-600">
            {c.placement[account.placement_state]}
          </p>
        )}
      </div>
      {!asking && (
        <div className="flex flex-wrap gap-2">
          {rowActions(account).map((action) => (
            <button
              key={action}
              type="button"
              className={secondary}
              disabled={busy}
              aria-label={`${c[action]}: ${account.display_name}`}
              onClick={() =>
                action === 'reactivate' ? void apply(action) : setAsking(action)
              }
            >
              {c[action]}
            </button>
          ))}
        </div>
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
      {(asking === 'pause' || asking === 'close' || asking === 'unskip') && (
        <Confirmation
          c={c}
          busy={busy}
          question={`${questions[asking]}: ${account.display_name}?`}
          onConfirm={() => void apply(asking)}
          onCancel={cancel}
        />
      )}
    </li>
  )
}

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
  const command = useCommand(c)

  const create = async (input: NewAccount) => {
    const done = await command.run(
      'create',
      input,
      (key) => api.create(input, key),
      `${c.created} ${input.display_name}.`,
    )
    if (done) accounts.reload()
    return done
  }
  const act = async (account: Account, action: RowAction, reason = '') => {
    const id = account.profile_id
    const status = (account_status: AccountStatus) => (key: string) =>
      api.setStatus({ profile_id: id, account_status }, key)
    const send = {
      pause: status('SUSPENDED'),
      close: status('DISABLED'),
      reactivate: status('ACTIVE'),
      skip: (key: string) => api.skipPlacement(id, reason, key),
      unskip: (key: string) => api.requirePlacement(id, key),
    }[action]
    const saved =
      action === 'skip'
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
    <section aria-label={c.accounts} className="space-y-5">
      <h2 className="text-2xl font-semibold">{c.accounts}</h2>
      <p>{c.accountsIntro}</p>
      <Messages error={command.error} notice={command.notice} />
      <CreateAccountForm busy={command.busy} onCreate={create} c={c} />
      {accounts.value ? (
        <ul aria-label={c.accounts} className="space-y-3">
          {accounts.value.map((account) => (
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
        <LoadState failed={accounts.failed} onRetry={accounts.reload} c={c} />
      )}
    </section>
  )
}
