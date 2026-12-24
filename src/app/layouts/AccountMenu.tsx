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
      className={`flex items-center gap-3 rounded-xl p-2 ${current ? 'bg-brand-subtle' : ''}`}
    >
      <Avatar name={name} />
      <div className="min-w-0 grow leading-tight">
        <p className="sr-only">{`${c.signedIn} ${name}.`}</p>
        <p aria-hidden="true" className="truncate font-semibold">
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
