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

function AccountRow({
  account,
  busy,
  onStatus,
  c,
}: {
  account: Account
  busy: boolean
  onStatus: (account: Account, status: AccountStatus) => Promise<boolean>
  c: AccountsCopy
}) {
  const [asking, setAsking] = useState<'SUSPENDED' | 'DISABLED' | null>(null)
  const apply = async (status: AccountStatus) => {
    if (await onStatus(account, status)) setAsking(null)
  }
  const named = (action: string) => `${action}: ${account.display_name}`
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
      <div className="min-w-0">
        <p className="font-semibold break-words">{account.display_name}</p>
        <p className="text-sm break-all text-slate-600">{account.email}</p>
        <p className="text-sm text-slate-600">
          {c[account.role]} · {c[account.account_status]}
        </p>
      </div>
      {account.role !== 'ADMIN' && !asking && (
        <div className="flex flex-wrap gap-2">
          {account.account_status === 'ACTIVE' ? (
            <>
              <button
                type="button"
                className={secondary}
                disabled={busy}
                aria-label={named(c.pause)}
                onClick={() => setAsking('SUSPENDED')}
              >
                {c.pause}
              </button>
              <button
                type="button"
                className={secondary}
                disabled={busy}
                aria-label={named(c.close)}
                onClick={() => setAsking('DISABLED')}
              >
                {c.close}
              </button>
            </>
          ) : (
            <button
              type="button"
              className={secondary}
              disabled={busy}
              aria-label={named(c.reactivate)}
              onClick={() => void apply('ACTIVE')}
            >
              {c.reactivate}
            </button>
          )}
        </div>
      )}
      {asking && (
        <Confirmation
          c={c}
          busy={busy}
          question={`${asking === 'SUSPENDED' ? c.confirmPause : c.confirmClose}: ${account.display_name}?`}
          onConfirm={() => void apply(asking)}
          onCancel={() => setAsking(null)}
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
  const setStatus = async (account: Account, status: AccountStatus) => {
    const input = { profile_id: account.profile_id, account_status: status }
    const done = await command.run(
      'status',
      input,
      (key) => api.setStatus(input, key),
      `${c.statusChanged} ${account.display_name}.`,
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
              onStatus={setStatus}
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
