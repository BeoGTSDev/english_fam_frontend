import { useCallback, useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { plainText } from '../../../shared/i18n/plain-text'
import { Icon } from '../../../shared/ui/Icon'
import { List } from '../../../shared/ui/List'
import { MoreMenu, type MoreAction } from '../../../shared/ui/MoreMenu'
import { Select } from '../../../shared/ui/Select'
import {
  Avatar,
  Button,
  EmptyState,
  focusRing,
  givenName,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { accountsCopy, errorMessage, type AccountsCopy } from '../accounts.copy'
import type { Account, AccountRole, NewAccount } from '../accounts.types'
import { createAccountsApi } from '../api/accounts-api'
import { AccountReadyDialog } from '../components/AccountReadyDialog'
import { CreateAccountDialog } from '../components/CreateAccountDialog'
import { Notices } from '../components/Notices'
import { StatusBadge } from '../components/StatusBadge'
import { useAccountActions } from '../components/useAccountActions'

/** The whole line opens the account; the three dots are for quick actions. */
function AccountRow({
  account,
  withEmail,
  actions,
  locale,
  c,
}: {
  account: Account
  /** People of the same name are told apart by it. */
  withEmail: boolean
  actions: readonly MoreAction[]
  locale: string
  c: AccountsCopy
}) {
  const note =
    account.closed_at && account.account_status === 'DISABLED'
      ? `${c.deletedOn} ${new Date(account.closed_at).toLocaleDateString(locale, { dateStyle: 'medium' })}`
      : account.role === 'STUDENT' &&
        (account.school_grade ? c.gradeName(account.school_grade) : c.noGrade)
  return (
    <li className="relative flex min-h-16 items-center gap-3 py-2 pr-2 pl-4 hover:bg-hover has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-2 has-[a:focus-visible]:outline-focus">
      <Avatar name={account.display_name} />
      <div className="min-w-0 grow lg:grid lg:grid-cols-[1fr_12rem_1fr] lg:items-center lg:gap-4">
        {/* The link covers the whole line, below the menu. */}
        <a
          href={`#/account/${account.profile_id}`}
          className="block font-medium break-words outline-none after:absolute after:inset-0"
        >
          {account.display_name}
        </a>
        <p className="flex flex-wrap gap-x-3 text-sm text-ink-soft">
          {note}
          {account.account_status === 'SUSPENDED' && (
            <StatusBadge account={account} c={c} />
          )}
        </p>
        <p
          className={`truncate text-sm text-ink-soft ${withEmail || !note ? '' : 'max-lg:hidden'}`}
        >
          {account.email}
        </p>
      </div>
      {actions.length > 0 ? (
        <div className="relative z-1 has-aria-expanded:z-2">
          <MoreMenu
            label={`${c.actions}: ${account.display_name}`}
            actions={actions}
          />
        </div>
      ) : (
        <span className="size-11 max-lg:hidden" />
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
  const actions = useAccountActions({ api, onDone: accounts.reload, c })
  const command = useCommand((error) => errorMessage(error, c))
  const [creating, setCreating] = useState(false)
  const [ready, setReady] = useState<NewAccount | null>(null)
  const [search, setSearch] = useState('')
  const [role, setRole] = useState<AccountRole | 'ALL'>('ALL')
  const [showDeleted, setShowDeleted] = useState(false)
  const isDeleted = (item: Account) => item.account_status === 'DISABLED'
  const deletedCount = accounts.value?.filter(isDeleted).length ?? 0
  const views = [
    [false, c.inUse, (accounts.value?.length ?? 0) - deletedCount],
    [true, c.deleted, deletedCount],
  ] as const
  const shown = accounts.value
    ?.filter(
      (item) =>
        isDeleted(item) === showDeleted &&
        (role === 'ALL' || item.role === role) &&
        plainText(`${item.display_name} ${item.email ?? ''}`).includes(
          plainText(search.trim()),
        ),
    )
    // As in a Vietnamese class list: by the given name first.
    .sort(
      (a, b) =>
        givenName(a.display_name).localeCompare(
          givenName(b.display_name),
          'vi',
        ) || a.display_name.localeCompare(b.display_name, 'vi'),
    )
  const sameName = (account: Account) =>
    shown!.filter((item) => item.display_name === account.display_name).length >
    1

  const create = async (input: NewAccount) => {
    const done = await command.run(
      'create',
      input,
      (key) => api.create(input, key),
      '',
    )
    if (!done) return
    setCreating(false)
    setReady(input)
    accounts.reload()
  }
  return (
    <div className="space-y-4">
      <PageHeader
        title={c.accounts}
        action={
          <Button
            icon="plus"
            disabled={!accounts.value}
            onClick={() => {
              command.clear()
              actions.clear()
              setCreating(true)
            }}
          >
            {c.create}
          </Button>
        }
      />
      <Notices notice={actions.notice} error={actions.error} />
      {creating && (
        <CreateAccountDialog
          c={c}
          usedEmails={accounts.value?.map((item) => item.email) ?? []}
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
      {ready && (
        <AccountReadyDialog
          c={c}
          account={ready}
          onClose={() => setReady(null)}
        />
      )}
      {actions.dialog}
      {shown ? (
        <>
          <div className="grid grid-cols-[minmax(0,1fr)_9.5rem] gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <div className="relative">
              <Icon
                name="search"
                className="pointer-events-none absolute top-3 left-3 size-5 text-ink-soft"
              />
              <input
                type="search"
                aria-label={c.search}
                placeholder={c.searchShort}
                className={`min-h-11 w-full rounded-xl border border-line bg-surface py-2 pr-3 pl-10 ${focusRing}`}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <Select
              hideLabel
              label={c.show}
              options={[
                { value: 'ALL', text: c.all },
                { value: 'STUDENT', text: c.STUDENT },
                { value: 'GUARDIAN', text: c.GUARDIAN },
                { value: 'ADMIN', text: c.ADMIN },
              ]}
              value={role}
              onChange={setRole}
            />
          </div>
          <div
            role="group"
            aria-label={c.accounts}
            className="grid grid-cols-2 gap-1 rounded-xl bg-hover p-1 sm:max-w-md"
          >
            {views.map(([deleted, label, count]) => (
              <button
                key={label}
                type="button"
                aria-pressed={showDeleted === deleted}
                className="min-h-10 rounded-lg px-2 text-sm font-semibold text-ink-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-focus aria-pressed:bg-surface aria-pressed:text-action-hover aria-pressed:shadow-card"
                onClick={() => setShowDeleted(deleted)}
              >
                {label} ({count})
              </button>
            ))}
          </div>
          {shown.length ? (
            <section
              aria-label={showDeleted ? c.deleted : c.accounts}
              className="space-y-5"
            >
              {(['STUDENT', 'GUARDIAN', 'ADMIN'] as const).map((kind) => {
                const people = shown.filter((item) => item.role === kind)
                return (
                  people.length > 0 && (
                    <section key={kind} className="space-y-2">
                      <h3 className="font-semibold text-ink-soft">
                        {c[kind]} · {people.length}
                      </h3>
                      <List>
                        {people.map((account) => (
                          <AccountRow
                            key={account.profile_id}
                            account={account}
                            withEmail={sameName(account)}
                            actions={actions.menu(account)}
                            locale={locale}
                            c={c}
                          />
                        ))}
                      </List>
                    </section>
                  )
                )
              })}
            </section>
          ) : showDeleted && !deletedCount ? (
            <EmptyState icon="users" title={c.noDeleted} />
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
    </div>
  )
}
