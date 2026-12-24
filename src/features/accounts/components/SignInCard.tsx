import { useState, type ReactNode } from 'react'
import { Alert, Button, Card } from '../../../shared/ui/ui'
import type { AccountsCopy } from '../accounts.copy'
import type { AccountWithDetails, ShownPassword } from '../accounts.types'
import type { AccountsApi } from '../api/accounts-api'
import { Facts } from './Facts'
import { GuideDialog } from './GuideDialog'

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
  const [guide, setGuide] = useState(false)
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
  const managed = account.role !== 'ADMIN'
  const facts: [string, ReactNode][] = [[c.emailShort, account.email]]
  if (managed)
    facts.push([
      c.currentPassword,
      <span className="flex items-center justify-end gap-1">
        {password ? (
          <span className="font-mono">{password}</span>
        ) : shown && shown.status !== 'READABLE' ? (
          <span className="text-sm font-normal text-ink-soft">
            {c.passwordUnknown[shown.status]}
          </span>
        ) : (
          '••••••••'
        )}
        {(password !== null || !shown) && (
          <Button
            kind="ghost"
            icon={password ? 'eyeOff' : 'eye'}
            className="-mr-3 shrink-0 px-3"
            disabled={state === 'loading'}
            aria-label={`${password ? c.hideIt : c.showIt}: ${c.currentPassword}`}
            onClick={() => (password ? setShown(null) : show())}
          >
            {password ? c.hideIt : c.showIt}
          </Button>
        )}
      </span>,
    ])
  return (
    <Card className="space-y-3">
      <h3 className="text-lg font-semibold">{c.signIn}</h3>
      <Facts items={facts} />
      {state === 'failed' && <Alert tone="danger">{c.passwordFailed}</Alert>}
      {managed && account.account_status !== 'DISABLED' && (
        <div className="grid grid-cols-2 gap-3">
          <Button
            kind="secondary"
            icon="download"
            className="px-2 text-sm whitespace-nowrap"
            onClick={() => setGuide(true)}
          >
            {c.guideTitle}
          </Button>
          <Button
            kind="secondary"
            icon="lock"
            className="px-2 text-sm whitespace-nowrap"
            onClick={onNewPassword}
          >
            {c.changePassword}
          </Button>
        </div>
      )}
      {guide && account.role !== 'ADMIN' && account.email && (
        <GuideDialog
          account={{
            role: account.role,
            display_name: account.display_name,
            email: account.email,
          }}
          viewPassword={() => api.viewPassword(account.profile_id)}
          onClose={() => setGuide(false)}
          c={c}
        />
      )}
    </Card>
  )
}
