import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { Button, Card, LoadFailed, Loading } from '../../../shared/ui/ui'
import { accountsCopy } from '../accounts.copy'
import { createAccountsApi } from '../api/accounts-api'
import { Facts, personFacts } from './Facts'
import { OwnDetailsForm } from './OwnDetailsForm'

/** In the profile of a student or guardian. */
export function OwnDetailsCard({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = accountsCopy(locale)
  const found = useLoad(
    'own-details',
    useCallback(
      (signal: AbortSignal) => createAccountsApi(request).ownDetails(signal),
      [request],
    ),
  )
  const [editing, setEditing] = useState(false)
  if (found.failed)
    return (
      <LoadFailed
        message={c.ownFailed}
        retry={c.retry}
        onRetry={found.reload}
      />
    )
  if (!found.value) return <Loading label={c.loading} />
  return (
    <Card className="space-y-3">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{c.information}</h3>
        {!editing && (
          <Button
            kind="ghost"
            icon="pencil"
            className="-mr-3"
            onClick={() => setEditing(true)}
          >
            {c.edit}
          </Button>
        )}
      </div>
      {editing ? (
        <OwnDetailsForm
          request={request}
          details={found.value}
          asksGrade={found.value.missing.includes('school_grade')}
          submit={c.save}
          onSaved={() => {
            setEditing(false)
            found.reload()
          }}
          onCancel={() => setEditing(false)}
          c={c}
        />
      ) : (
        <Facts
          items={personFacts(found.value, locale, c).map(([label, value]) => [
            label,
            value ?? c.empty,
          ])}
        />
      )}
      <p className="text-sm text-ink-soft">{c.whoSees}</p>
    </Card>
  )
}
