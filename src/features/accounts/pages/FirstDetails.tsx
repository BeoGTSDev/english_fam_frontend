import { useCallback, type ReactNode } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { Brand, Button, Card, Loading } from '../../../shared/ui/ui'
import { accountsCopy } from '../accounts.copy'
import { createAccountsApi } from '../api/accounts-api'
import { OwnDetailsForm } from '../components/OwnDetailsForm'

/**
 * Comes before the app until a student or guardian has filled in the needed
 * details, so once. If the answer cannot be loaded, the app opens as usual and
 * the question comes at the next sign-in.
 */
export function FirstDetails({
  request,
  locale,
  displayName,
  onSignOut,
  children,
}: {
  request: AuthorizedApiRequest
  locale: string
  displayName: string
  onSignOut: () => void
  children: ReactNode
}) {
  const c = accountsCopy(locale)
  const found = useLoad(
    'first-details',
    useCallback(
      (signal: AbortSignal) => createAccountsApi(request).ownDetails(signal),
      [request],
    ),
  )
  if (found.failed || found.value?.missing.length === 0) return children
  return (
    <main
      lang={locale.slice(0, 2)}
      className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-4 py-4 sm:py-10"
    >
      <div className="flex items-center justify-between">
        <Brand />
        <Button kind="ghost" className="-mr-3" onClick={onSignOut}>
          {c.signOut}
        </Button>
      </div>
      {found.value ? (
        <Card className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold break-words">
              {c.hello} {displayName}!
            </h1>
            <p className="mt-1 text-ink-soft">{c.firstDetails}</p>
          </div>
          <OwnDetailsForm
            request={request}
            details={found.value}
            asksGrade={found.value.missing.includes('school_grade')}
            submit={c.start}
            onSaved={found.reload}
            c={c}
          />
          <p className="text-center text-sm text-ink-soft">{c.whoSees}</p>
        </Card>
      ) : (
        <Loading label={c.loading} />
      )}
    </main>
  )
}
