import { Dialog } from '../../../shared/ui/Dialog'
import { Button } from '../../../shared/ui/ui'
import type { AccountsCopy } from '../accounts.copy'
import type { NewAccount } from '../accounts.types'
import { GuideButton } from './GuideButton'

/** Shown once, right after creating an account. */
export function AccountReadyDialog({
  account,
  onClose,
  c,
}: {
  account: NewAccount
  onClose: () => void
  c: AccountsCopy
}) {
  return (
    <Dialog title={c.ready} closeLabel={c.closeForm} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-lg font-semibold break-words">
          {account.display_name}
        </p>
        <dl className="space-y-3 rounded-xl bg-brand-subtle p-4">
          <div>
            <dt className="text-sm text-ink-soft">{c.email}</dt>
            <dd className="font-semibold break-all">{account.email}</dd>
          </div>
          <div>
            <dt className="text-sm text-ink-soft">{c.password}</dt>
            <dd className="font-mono font-semibold break-all">
              {account.initial_password}
            </dd>
          </div>
        </dl>
        <GuideButton
          account={{ ...account, password: account.initial_password }}
          c={c}
        />
        <Button className="w-full" onClick={onClose}>
          {c.done}
        </Button>
      </div>
    </Dialog>
  )
}
