import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { Avatar, Card, PageHeader } from '../../../shared/ui/ui'
import { accountsCopy } from '../accounts.copy'
import type { AccountRole } from '../accounts.types'
import { ChangePassword } from '../components/ChangePassword'
import { OwnDetailsCard } from '../components/OwnDetailsCard'
import { DeletionCode } from '../components/DeletionCode'

/** The signed-in administrator's or guardian's own details. */
export function MyAccountPage({
  request,
  displayName,
  role,
  locale,
}: {
  request: AuthorizedApiRequest
  displayName: string
  role: Exclude<AccountRole, 'STUDENT'>
  locale: string
}) {
  const c = accountsCopy(locale)
  return (
    <section aria-label={c.myProfile} className="space-y-4">
      <PageHeader title={c.myProfile} />
      <Card className="flex items-center gap-4">
        <Avatar name={displayName} />
        <div className="min-w-0">
          <p className="text-lg font-semibold break-words">{displayName}</p>
          <p className="text-ink-soft">{c[role]}</p>
        </div>
      </Card>
      {role === 'GUARDIAN' && (
        <OwnDetailsCard request={request} locale={locale} />
      )}
      <ChangePassword request={request} locale={locale} role={role} />
      {role === 'ADMIN' && <DeletionCode request={request} locale={locale} />}
    </section>
  )
}
