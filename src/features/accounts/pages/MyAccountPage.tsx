import { useCallback, useMemo, type ReactNode } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { LoadFailed, Loading } from '../../../shared/ui/ui'
import { accountsCopy } from '../accounts.copy'
import type { AccountRole } from '../accounts.types'
import { createAccountsApi } from '../api/accounts-api'
import { ChangePassword } from '../components/ChangePassword'
import { DeletionCode } from '../components/DeletionCode'
import { PersonPage } from '../components/PersonPage'
import { PersonRows } from '../components/PersonRows'

/** The signed-in person's own details. */
export function MyAccountPage({
  request,
  displayName,
  role,
  locale,
  children,
}: {
  request: AuthorizedApiRequest
  displayName: string
  role: AccountRole
  locale: string
  /** Rows about learning, for a student. */
  children?: ReactNode
}) {
  const c = accountsCopy(locale)
  const api = useMemo(() => createAccountsApi(request), [request])
  const own = useLoad(
    'own-details',
    useCallback(
      (signal: AbortSignal) =>
        // The app asks an administrator for no personal details.
        role === 'ADMIN' ? Promise.resolve(null) : api.ownDetails(signal),
      [api, role],
    ),
  )
  const details = own.value
  const information = {
    title: c.information,
    hint: c.whoSees,
    content: details ? (
      <PersonRows
        api={api}
        person={{ ...details, display_name: displayName }}
        save={async (change, key) => {
          const { date_of_birth, gender, address } = { ...details, ...change }
          await api.saveOwnDetails(
            { date_of_birth, gender, address, school_grade: null },
            key,
          )
          own.reload()
        }}
        locale={locale}
        c={c}
      />
    ) : (
      <li>
        {own.failed ? (
          <LoadFailed
            message={c.ownFailed}
            retry={c.retry}
            onRetry={own.reload}
          />
        ) : (
          <Loading label={c.loading} />
        )}
      </li>
    ),
  }
  const security = {
    title: c.security,
    content: (
      <>
        <ChangePassword api={api} role={role} c={c} />
        {role === 'ADMIN' && <DeletionCode api={api} c={c} />}
      </>
    ),
  }
  return (
    <section aria-label={c.myProfile}>
      <PersonPage
        name={displayName}
        note={
          details?.school_grade
            ? `${c[role]} · ${c.gradeName(details.school_grade)}`
            : c[role]
        }
        columns={
          role === 'ADMIN'
            ? [[security]]
            : [
                [information],
                [
                  ...(children
                    ? [{ title: c.learning, content: children }]
                    : []),
                  security,
                ],
              ]
        }
        c={c}
      />
    </section>
  )
}
