import { useState } from 'react'
import { FieldRow, RowAction } from '../../../shared/ui/EditRow'
import { Row } from '../../../shared/ui/List'
import { Alert, Field, fieldClass } from '../../../shared/ui/ui'
import { errorMessage, type AccountsCopy } from '../accounts.copy'
import type {
  AccountDetails,
  AccountWithDetails,
  ShownPassword,
} from '../accounts.types'
import type { AccountsApi } from '../api/accounts-api'
import { GuideDialog } from './GuideDialog'

/** Email and, on request, the current password of one person. */
export function SignInRows({
  api,
  account,
  save,
  onNewPassword,
  c,
}: {
  api: AccountsApi
  account: AccountWithDetails
  save: (change: Partial<AccountDetails>, key: string) => Promise<unknown>
  onNewPassword: () => void
  c: AccountsCopy
}) {
  const [shown, setShown] = useState<ShownPassword | null>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle')
  const [guide, setGuide] = useState(false)
  if (account.role === 'ADMIN')
    return <Row detail title={c.emailShort} note={account.email} />
  const messageFor = (error: unknown) => errorMessage(error, c)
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
  const closed = account.account_status === 'DISABLED'
  return (
    <>
      <FieldRow
        label={c.emailShort}
        value={account.email}
        start={account.email ?? ''}
        save={(email, key) => save({ email: email.trim() }, key)}
        messageFor={messageFor}
      >
        {(value, onChange) => (
          <Field hideLabel label={c.email}>
            <input
              className={fieldClass}
              required
              type="email"
              maxLength={320}
              autoComplete="off"
              value={value}
              onChange={(event) => onChange(event.target.value)}
            />
          </Field>
        )}
      </FieldRow>
      <Row
        detail
        title={c.password}
        note={
          password ? (
            <span className="font-mono text-[17px] wrap-anywhere">
              {password}
            </span>
          ) : shown && shown.status !== 'READABLE' ? (
            c.passwordUnknown[shown.status]
          ) : (
            '••••••••'
          )
        }
        end={
          <>
            {(password !== null || !shown) && (
              <RowAction
                disabled={state === 'loading'}
                aria-label={`${password ? c.hideIt : c.showIt}: ${c.password}`}
                onClick={() => (password ? setShown(null) : show())}
              >
                {password ? c.hideIt : c.showIt}
              </RowAction>
            )}
            {!closed && (
              <RowAction
                aria-label={`${c.change}: ${c.password}`}
                onClick={onNewPassword}
              >
                {c.change}
              </RowAction>
            )}
          </>
        }
      >
        {state === 'failed' && <Alert tone="danger">{c.passwordFailed}</Alert>}
      </Row>
      {!closed && account.email && (
        <Row
          title={c.guideTitle}
          end={
            <RowAction
              className="-mr-2"
              aria-label={`${c.download}: ${c.guideTitle}`}
              onClick={() => setGuide(true)}
            >
              {c.download}
            </RowAction>
          }
        >
          {guide && (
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
        </Row>
      )}
    </>
  )
}
