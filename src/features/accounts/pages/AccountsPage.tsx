import { useCallback, useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { plainText } from '../../../shared/i18n/plain-text'
import { Icon } from '../../../shared/ui/Icon'
import { MoreMenu } from '../../../shared/ui/MoreMenu'
import { Select } from '../../../shared/ui/Select'
import {
  Button,
  EmptyState,
  focusRing,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { accountsCopy, errorMessage } from '../accounts.copy'
import type { Account, AccountRole, NewAccount } from '../accounts.types'
import { createAccountsApi } from '../api/accounts-api'
import { AccountReadyDialog } from '../components/AccountReadyDialog'
import { CreateAccountDialog } from '../components/CreateAccountDialog'
import { Notices } from '../components/Notices'
import { AvatarWithStatus, roleAndGrade } from '../components/StatusBadge'
import { useAccountActions } from '../components/useAccountActions'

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
  const shown = accounts.value?.filter(
    (item) =>
      isDeleted(item) === showDeleted &&
      (role === 'ALL' || item.role === role) &&
      plainText(`${item.display_name} ${item.email ?? ''}`).includes(
        plainText(search.trim()),
      ),
  )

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
    <section aria-label={c.accounts} className="space-y-4">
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
            <ul
              aria-label={showDeleted ? c.deleted : c.accounts}
              className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 xl:grid-cols-3"
            >
              {shown.map((account) => {
                const menu = actions.menu(account)
                return (
                  <li
                    key={account.profile_id}
                    className="relative flex items-center gap-3 rounded-2xl border border-line-soft bg-surface p-3 shadow-card hover:border-action has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-focus"
                  >
                    <AvatarWithStatus account={account} c={c} />
                    <div className="min-w-0 grow">
                      {/* The link covers the whole card, below the menu. */}
                      <a
                        href={`#/account/${account.profile_id}`}
                        className="block truncate font-semibold outline-none after:absolute after:inset-0"
                      >
                        {account.display_name}
                      </a>
                      <p className="text-sm break-words text-ink-soft">
                        {account.closed_at && showDeleted
                          ? `${c.deletedOn} ${new Date(account.closed_at).toLocaleDateString(locale, { dateStyle: 'medium' })}`
                          : roleAndGrade(account, c, true)}
                      </p>
                    </div>
                    {menu.length > 0 && (
                      <div className="relative z-1 has-aria-expanded:z-2">
                        <MoreMenu
                          label={`${c.actions}: ${account.display_name}`}
                          actions={menu}
                        />
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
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
    </section>
  )
}
