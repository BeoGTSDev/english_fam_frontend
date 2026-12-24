import { useState } from 'react'
import { Alert, Button, Card } from '../../../shared/ui/ui'
import type { AccountsCopy } from '../accounts.copy'
import type { AccountWithDetails, ShownPassword } from '../accounts.types'
import type { AccountsApi } from '../api/accounts-api'
import { GuideButton } from './GuideButton'

/** Email and, on request, the current password of one person. */
export function SignInCard({
  api,
  account,
  onNewPassword,
  c,
}: {
  api: AccountsApi
  account: AccountWithDetails
  onNewPassword: () => void
  c: AccountsCopy
}) {
  const [shown, setShown] = useState<ShownPassword | null>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle')
  const show = () => {
    setState('loading')
    api.viewPassword(account.profile_id).then(
      (result) => {
        setShown(result)
        setState('idle')
      },
      () => setState('failed'),
    )
  }
  const password = shown?.status === 'READABLE' ? shown.password : null
  return (
    <Card className="space-y-4">
      <h3 className="flex min-h-11 items-center text-lg font-semibold">
        {c.signIn}
      </h3>
      <dl className="space-y-3">
        <div>
          <dt className="text-sm text-ink-soft">{c.email}</dt>
          <dd className="font-medium break-all">{account.email}</dd>
        </div>
        {account.role !== 'ADMIN' && (
          <div>
            <dt className="text-sm text-ink-soft">{c.currentPassword}</dt>
            <dd className="flex min-h-11 items-center justify-between gap-3">
              <span
                className={`min-w-0 break-all ${password ? 'font-mono font-medium' : ''}`}
              >
                {password ??
                  (shown && shown.status !== 'READABLE' ? (
                    <span className="text-sm text-ink-soft">
                      {c.passwordUnknown[shown.status]}
                    </span>
                  ) : (
                    '••••••••••••'
                  ))}
              </span>
              {(password !== null || !shown) && (
                <Button
                  kind="ghost"
                  icon={password ? 'eyeOff' : 'eye'}
                  className="-mr-3"
                  disabled={state === 'loading'}
                  aria-label={`${password ? c.hideIt : c.showIt}: ${c.currentPassword}`}
                  onClick={() => (password ? setShown(null) : show())}
                >
                  {password ? c.hideIt : c.showIt}
                </Button>
              )}
            </dd>
          </div>
        )}
      </dl>
      {state === 'failed' && <Alert tone="danger">{c.passwordFailed}</Alert>}
      {account.role !== 'ADMIN' && account.account_status !== 'DISABLED' && (
        <Button
          kind="secondary"
          icon="lock"
          className="w-full"
          onClick={onNewPassword}
        >
          {c.newPassword}
        </Button>
      )}
      {password && account.role !== 'ADMIN' && account.email && (
        <GuideButton
          c={c}
          account={{
            role: account.role,
            display_name: account.display_name,
            email: account.email,
            initial_password: password,
          }}
        />
      )}
    </Card>
  )
}
