import { useCallback, useMemo, useState, type ReactNode } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { Icon } from '../../../shared/ui/Icon'
import { MoreMenu } from '../../../shared/ui/MoreMenu'
import {
  Avatar,
  Button,
  Card,
  focusRing,
  LoadFailed,
  Loading,
} from '../../../shared/ui/ui'
import { accountsCopy, errorMessage } from '../accounts.copy'
import type { AccountDetails, SchoolGrade } from '../accounts.types'
import { createAccountsApi } from '../api/accounts-api'
import { EditAccountDialog } from '../components/EditAccountDialog'
import { Facts, personFacts } from '../components/Facts'
import { LinkedPeople } from '../components/LinkedPeople'
import { Notices } from '../components/Notices'
import { SignInCard } from '../components/SignInCard'
import { roleAndGrade, StatusBadge } from '../components/StatusBadge'
import { useAccountActions } from '../components/useAccountActions'

/** Everything about one person, for administrators. */
export function AccountPage({
  request,
  locale,
  param,
}: {
  request: AuthorizedApiRequest
  locale: string
  param: string
}) {
  const c = accountsCopy(locale)
  const api = useMemo(() => createAccountsApi(request), [request])
  const load = useCallback(
    (signal: AbortSignal) => api.find(param, signal),
    [api, param],
  )
  const found = useLoad(param, load)
  const actions = useAccountActions({
    api,
    onDone: (action) => {
      if (action === 'erase') window.location.hash = '#/accounts'
      else found.reload()
    },
    c,
  })
  const edit = useCommand((error) => errorMessage(error, c))
  const [editing, setEditing] = useState(false)
  // A new password or name changes what the sign-in card may still show.
  const [version, setVersion] = useState(0)
  const back = (
    <a
      href="#/accounts"
      className={`inline-flex min-h-11 items-center gap-1 rounded-xl pr-3 font-semibold text-ink-soft hover:text-ink ${focusRing}`}
    >
      <Icon name="back" />
      {c.back}
    </a>
  )
  const account = found.value
  if (!account)
    return (
      <section aria-label={c.information} className="space-y-4">
        {back}
        {found.failed ? (
          <LoadFailed
            message={c.notFound}
            retry={c.retry}
            onRetry={found.reload}
          />
        ) : (
          <Loading label={c.loading} />
        )}
      </section>
    )
  const save = async (details: AccountDetails, grade: SchoolGrade | null) => {
    const id = account.profile_id
    const done = await edit.run(
      'details',
      { id, details, grade },
      async (key) => {
        await api.saveDetails(id, details, key)
        if (grade && grade !== account.school_grade)
          await api.setGrade(id, grade, key)
      },
      `${c.detailsSaved} ${details.display_name}.`,
    )
    if (!done) return
    actions.clear()
    setEditing(false)
    found.reload()
  }
  const menu = actions.menu(account)
  const editable = account.role !== 'ADMIN'
  const closed = account.account_status === 'DISABLED'
  const known = personFacts(account, locale, c)
  const unknown = [
    ...known.filter(([, value]) => !value).map(([label]) => label),
    ...(account.role === 'STUDENT' && !account.school_grade
      ? [c.gradeLabel]
      : []),
  ]
  // The address can wait, so it alone brings no question at the next sign-in.
  const asked = unknown.some((label) => label !== c.address)
  const facts: [string, ReactNode][] = known.filter(([, value]) => value)
  if (account.placement_state)
    facts.push([
      c.placementTest,
      <span className="inline-flex flex-wrap items-center justify-end gap-x-1">
        {c.placement[account.placement_state]}
        {account.account_status === 'ACTIVE' &&
          (account.placement_state === 'REQUIRED' ||
            account.placement_state === 'OVERRIDDEN') && (
            <Button
              kind="ghost"
              className="-mr-3 px-3"
              aria-label={
                account.placement_state === 'REQUIRED' ? c.skip : c.unskip
              }
              onClick={() =>
                actions.start(
                  account,
                  account.placement_state === 'REQUIRED' ? 'skip' : 'unskip',
                )
              }
            >
              {account.placement_state === 'REQUIRED'
                ? c.skipShort
                : c.unskipShort}
            </Button>
          )}
      </span>,
    ])
  return (
    <section aria-label={account.display_name} className="space-y-4">
      {back}
      <Notices
        notice={actions.notice || edit.notice}
        error={actions.error || (editing ? '' : edit.error)}
      />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center gap-3">
            <Avatar name={account.display_name} />
            <div className="min-w-0 grow">
              <h2 className="text-lg font-bold break-words">
                {account.display_name}
              </h2>
              <p className="text-sm text-ink-soft">
                {roleAndGrade(account, c)}
              </p>
            </div>
            {menu.length > 0 && (
              <MoreMenu
                label={`${c.actions}: ${account.display_name}`}
                actions={menu}
              />
            )}
          </div>
          {editable && (
            <>
              <Facts
                items={[
                  [c.status, <StatusBadge account={account} c={c} />],
                  ...facts,
                ]}
              />
              {unknown.length > 0 && (
                <p className="rounded-xl bg-hover px-3 py-2 text-sm text-ink-soft">
                  {c.notFilled} {unknown.join(', ').toLowerCase()}.
                  {asked && !closed && ` ${c.askedNext}`}
                </p>
              )}
              <Button
                kind="secondary"
                icon="pencil"
                className="w-full"
                onClick={() => {
                  edit.clear()
                  setEditing(true)
                }}
              >
                {c.editTitle}
              </Button>
            </>
          )}
        </Card>
        <div className="space-y-4">
          <SignInCard
            key={`${version}-${account.email}`}
            api={api}
            account={account}
            onNewPassword={() => {
              setVersion(version + 1)
              actions.start(account, 'newPassword')
            }}
            c={c}
          />
          {editable && (
            <LinkedPeople
              api={api}
              account={account}
              onChanged={found.reload}
              c={c}
            />
          )}
        </div>
      </div>
      {editing && (
        <EditAccountDialog
          account={account}
          busy={edit.busy}
          error={edit.error}
          onSave={(details, grade) => void save(details, grade)}
          onClose={() => {
            if (edit.busy) return
            edit.clear()
            setEditing(false)
          }}
          c={c}
        />
      )}
      {actions.dialog}
    </section>
  )
}
