import { Avatar, Card, PageHeader } from '../../../shared/ui/ui'
import { accountsCopy } from '../accounts.copy'
import type { AccountRole } from '../accounts.types'

/** The signed-in administrator's or guardian's own details. */
export function MyAccountPage({
  displayName,
  role,
  locale,
}: {
  displayName: string
  role: Exclude<AccountRole, 'STUDENT'>
  locale: string
}) {
  const c = accountsCopy(locale)
  return (
    <section aria-label={c.myProfile} className="space-y-6">
      <PageHeader title={c.myProfile} />
      <Card className="flex items-center gap-4">
        <Avatar name={displayName} />
        <div className="min-w-0">
          <p className="text-lg font-semibold break-words">{displayName}</p>
          <p className="text-ink-soft">{c[role]}</p>
        </div>
      </Card>
    </section>
  )
}
