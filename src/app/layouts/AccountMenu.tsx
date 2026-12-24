import { MoreMenu } from '../../shared/ui/MoreMenu'
import { Avatar } from '../../shared/ui/ui'

export interface AccountMenuCopy {
  account: string
  signedIn: string
  profile: string
  signOut: string
}

/** One row for the signed-in person; everything else waits behind the button. */
export function AccountMenu({
  name,
  role,
  current,
  onNavigate,
  onSignOut,
  c,
}: {
  name: string
  role: string
  /** Their own profile is open. */
  current: boolean
  onNavigate: () => void
  onSignOut: () => void
  c: AccountMenuCopy
}) {
  return (
    <div
      className={`flex items-center gap-2.5 rounded-xl py-2 pl-2 ${current ? 'bg-brand-subtle [&>:first-child]:bg-surface' : ''}`}
    >
      <Avatar name={name} />
      <div className="min-w-0 grow leading-tight">
        <p className="sr-only">{`${c.signedIn} ${name}.`}</p>
        <p aria-hidden="true" className="text-[15px] font-semibold break-words">
          {name}
        </p>
        <p className="truncate text-sm text-ink-soft">{role}</p>
      </div>
      <MoreMenu
        above
        label={c.account}
        actions={[
          {
            icon: 'user',
            text: c.profile,
            href: '#/profile',
            onSelect: onNavigate,
          },
          { icon: 'signOut', text: c.signOut, onSelect: onSignOut },
        ]}
      />
    </div>
  )
}
