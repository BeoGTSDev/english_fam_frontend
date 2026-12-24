import { Avatar, Badge, type Tone } from '../../../shared/ui/ui'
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

const dots: Record<AccountStatus, string> = {
  ACTIVE: 'bg-success',
  SUSPENDED: 'bg-warning',
  DISABLED: 'bg-danger',
}

/** A small dot carries the status, so that a card stays compact. */
export const AvatarWithStatus = ({
  account,
  c,
}: {
  account: Account
  c: AccountsCopy
}) => (
  <span className="relative shrink-0" title={c[account.account_status]}>
    <Avatar name={account.display_name} />
    <span
      aria-hidden="true"
      className={`absolute right-0 bottom-0 size-3 rounded-full border-2 border-surface ${dots[account.account_status]}`}
    />
    <span className="sr-only">{c[account.account_status]}</span>
  </span>
)

const role = (account: Account, c: AccountsCopy) =>
  account.role === 'STUDENT'
    ? `${c.STUDENT} · ${account.school_grade ? c.gradeName(account.school_grade) : c.noGrade}`
    : c[account.role]

/** Such as "Student · Grade 3". A card also says when someone is paused. */
export const roleAndGrade = (
  account: Account,
  c: AccountsCopy,
  withStatus = false,
) =>
  withStatus && account.account_status === 'SUSPENDED'
    ? `${role(account, c)} · ${c.SUSPENDED}`
    : role(account, c)
