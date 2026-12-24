import { useCallback, useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { Icon } from '../../../shared/ui/Icon'
import { FieldRow, RowAction } from '../../../shared/ui/EditRow'
import { Row } from '../../../shared/ui/List'
import { Button, focusRing, LoadFailed, Loading } from '../../../shared/ui/ui'
import { accountsCopy, errorMessage } from '../accounts.copy'
import type { AccountDetails, SchoolGrade } from '../accounts.types'
import { createAccountsApi } from '../api/accounts-api'
import { LinkedPeople } from '../components/LinkedPeople'
import { Notices } from '../components/Notices'
import { PersonPage } from '../components/PersonPage'
import { GradeField } from '../components/PersonFields'
import { PersonRows } from '../components/PersonRows'
import { SignInRows } from '../components/SignInRows'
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
  // A new password changes what may still be shown.
  const [version, setVersion] = useState(0)
  const back = (
    <a
      href="#/accounts"
      className={`-ml-1.5 inline-flex min-h-11 items-center gap-1 rounded-xl pr-3 font-semibold text-ink-soft hover:text-ink ${focusRing}`}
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
  const id = account.profile_id
  const save = async (change: Partial<AccountDetails>, key: string) => {
    const { display_name, locale, date_of_birth, gender, address } = account
    await api.saveDetails(
      id,
      {
        display_name,
        email: account.email ?? '',
        locale,
        date_of_birth,
        gender,
        address,
        ...change,
      },
      key,
    )
    found.reload()
  }
  const managed = account.role !== 'ADMIN'
  const isStudent = account.role === 'STUDENT'
  const missing =
    !account.date_of_birth ||
    !account.gender ||
    (isStudent && !account.school_grade)
  const placement = account.placement_state
  const change =
    placement === 'REQUIRED'
      ? 'skip'
      : placement === 'OVERRIDDEN'
        ? 'unskip'
        : null
  const [danger, other] = [true, false].map((kind) =>
    actions
      .menu(account)
      .filter((item) => Boolean(item.danger) === kind)
      .filter((item) => item.text !== c.newPassword),
  )
  const signIn = {
    title: c.signIn,
    content: (
      <>
        {managed && (
          <Row
            detail
            title={c.status}
            note={<StatusBadge account={account} c={c} />}
            end={other!.map(({ text, label, disabled, onSelect }) => (
              <RowAction
                key={text}
                aria-label={label}
                disabled={disabled}
                onClick={onSelect}
              >
                {text}
              </RowAction>
            ))}
          />
        )}
        <SignInRows
          key={version}
          api={api}
          account={account}
          save={save}
          onNewPassword={() => {
            setVersion(version + 1)
            actions.start(account, 'newPassword')
          }}
          c={c}
        />
      </>
    ),
  }
  const sections = [
    signIn,
    ...(isStudent
      ? [
          {
            title: c.learning,
            content: (
              <>
                <FieldRow<SchoolGrade | ''>
                  label={c.gradeLabel}
                  value={
                    account.school_grade && c.gradeName(account.school_grade)
                  }
                  start={account.school_grade ?? ''}
                  check={(value) => (value ? '' : c.needGrade)}
                  save={async (value, key) => {
                    await api.setGrade(id, value as SchoolGrade, key)
                    found.reload()
                  }}
                  messageFor={(error) => errorMessage(error, c)}
                >
                  {(value, onChange) => (
                    <GradeField
                      hideLabel
                      value={value}
                      onChange={onChange}
                      c={c}
                    />
                  )}
                </FieldRow>
                {placement && (
                  <Row
                    detail
                    title={c.placementTest}
                    note={c.placement[placement]}
                    end={
                      change &&
                      account.account_status === 'ACTIVE' && (
                        <RowAction
                          aria-label={c[change]}
                          onClick={() => actions.start(account, change)}
                        >
                          {change === 'skip' ? c.skipShort : c.unskipShort}
                        </RowAction>
                      )
                    }
                  />
                )}
              </>
            ),
          },
        ]
      : []),
    {
      title: isStudent ? c.guardians : c.students,
      content: (
        <LinkedPeople
          api={api}
          account={account}
          onChanged={found.reload}
          c={c}
        />
      ),
    },
    {
      title: c.information,
      hint:
        missing && account.account_status !== 'DISABLED'
          ? c.askedNext
          : undefined,
      content: (
        <>
          <PersonRows
            api={api}
            isAdmin
            person={account}
            save={save}
            locale={locale}
            c={c}
          />
        </>
      ),
    },
  ]
  return (
    <section aria-label={account.display_name} className="space-y-4">
      {back}
      <Notices notice={actions.notice} error={actions.error} />
      <PersonPage
        name={account.display_name}
        note={roleAndGrade(account, c)}
        status={
          account.account_status !== 'ACTIVE' && (
            <StatusBadge account={account} c={c} />
          )
        }
        sections={managed ? sections : [signIn]}
        c={c}
      >
        {danger!.map(({ text, label, disabled, onSelect }) => (
          <Button
            key={text}
            kind="danger"
            aria-label={label}
            disabled={disabled}
            onClick={onSelect}
          >
            {text === c.remove ? c.removeAccount : text}
          </Button>
        ))}
      </PersonPage>
      {actions.dialog}
    </section>
  )
}
