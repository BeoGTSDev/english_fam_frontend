import { Badge, type Tone } from '../../../shared/ui/ui'
import type { AccountsCopy } from '../accounts.copy'
import type { Account, AccountStatus } from '../accounts.types'

const tones: Record<AccountStatus, Tone> = {
  ACTIVE: 'success',
  SUSPENDED: 'warning',
  DISABLED: 'danger',
}

export const StatusBadge = ({
  account,
  c,
}: {
  account: Account
  c: AccountsCopy
}) => (
  <Badge plain tone={tones[account.account_status]}>
    {c[account.account_status]}
  </Badge>
)

/** Such as "Student · Grade 3". */
export const roleAndGrade = (account: Account, c: AccountsCopy) =>
  account.role === 'STUDENT'
    ? `${c.STUDENT} · ${account.school_grade ? c.gradeName(account.school_grade) : c.noGrade}`
    : c[account.role]
