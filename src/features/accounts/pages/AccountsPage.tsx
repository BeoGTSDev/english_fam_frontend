import { useCallback, useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { plainText } from '../../../shared/i18n/plain-text'
import { Icon } from '../../../shared/ui/Icon'
import { Groups } from '../../../shared/ui/List'
import { MoreMenu, type MoreAction } from '../../../shared/ui/MoreMenu'
import { Segmented } from '../../../shared/ui/Segmented'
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
import { HouseholdDialog } from '../components/HouseholdDialog'
import { Notices } from '../components/Notices'
import { StatusBadge } from '../components/StatusBadge'
import { useAccountActions } from '../components/useAccountActions'

const roles = ['STUDENT', 'GUARDIAN', 'ADMIN'] as const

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
  const [view, setView] = useState<'inUse' | 'households' | 'deleted'>('inUse')
  const showDeleted = view === 'deleted'
  /** The household that is open, or null for a new one. */
  const [household, setHousehold] = useState<Account['household']>()
  const isDeleted = (item: Account) => item.account_status === 'DISABLED'
  const deletedCount = accounts.value?.filter(isDeleted).length ?? 0
  const shown = accounts.value
    ?.filter(
      (item) =>
        isDeleted(item) === showDeleted &&
        (view !== 'households' || item.role !== 'ADMIN') &&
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
  const ordered = roles.flatMap(
    (kind) => shown?.filter((item) => item.role === kind) ?? [],
  )
  const homes = [
    ...new Set(
      accounts.value?.flatMap((item) =>
        isDeleted(item) ? [] : (item.household?.name ?? []),
      ),
    ),
  ].sort((a, b) => a.localeCompare(b, 'vi'))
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
              if (view === 'households') setHousehold(null)
              else setCreating(true)
            }}
          >
            {view === 'households' ? c.createHousehold : c.create}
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
      {household !== undefined && (
        <HouseholdDialog
          api={api}
          accounts={accounts.value ?? []}
          household={household}
          onDone={() => {
            setHousehold(undefined)
            accounts.reload()
          }}
          onClose={() => setHousehold(undefined)}
          c={c}
        />
      )}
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
              label={c.role}
              options={[
                { value: 'ALL', text: c.anyRole },
                ...roles.map((value) => ({ value, text: c[value] })),
              ]}
              value={role}
              onChange={setRole}
            />
          </div>
          <div className="sm:max-w-lg">
            <Segmented
              hideLabel
              label={c.show}
              options={[
                {
                  value: 'inUse',
                  text: `${c.inUse} · ${accounts.value!.length - deletedCount}`,
                },
                {
                  value: 'households',
                  text: `${c.households} · ${homes.length}`,
                },
                { value: 'deleted', text: `${c.deleted} · ${deletedCount}` },
              ]}
              value={view}
              onChange={setView}
            />
          </div>
          {shown.length ? (
            <section
              aria-label={showDeleted ? c.deleted : c.accounts}
              className="space-y-5"
            >
              <Groups
                {...(view === 'households'
                  ? {
                      items: [...homes, undefined].flatMap((home) =>
                        ordered.filter((item) => item.household?.name === home),
                      ),
                      by: (account: Account) =>
                        account.household?.name ?? c.noHousehold,
                      action: (account: Account) =>
                        account.household && (
                          <Button
                            kind="soft"
                            aria-label={`${c.edit}: ${account.household.name}`}
                            onClick={() => setHousehold(account.household)}
                          >
                            {c.edit}
                          </Button>
                        ),
                    }
                  : {
                      items: ordered,
                      by: (account: Account) => c[account.role],
                    })}
              >
                {(account) => (
                  <AccountRow
                    key={account.profile_id}
                    account={account}
                    withEmail={sameName(account)}
                    actions={actions.menu(account)}
                    locale={locale}
                    c={c}
                  />
                )}
              </Groups>
            </section>
          ) : showDeleted && !deletedCount ? (
            <EmptyState icon="users" title={c.noDeleted} />
          ) : view === 'households' && !homes.length && !search.trim() ? (
            <EmptyState icon="users" title={c.noHousehold} />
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
        <Loading label={c.loading} shape="people" />
      )}
    </div>
  )
}
