import { useState } from 'react'
import { useCommand } from '../../../shared/hooks/useCommand'
import { Dialog } from '../../../shared/ui/Dialog'
import type { IconName } from '../../../shared/ui/Icon'
import type { MoreAction } from '../../../shared/ui/MoreMenu'
import { Alert, Button, Field, fieldClass } from '../../../shared/ui/ui'
import { errorMessage, type AccountsCopy } from '../accounts.copy'
import type { Account, AccountStatus } from '../accounts.types'
import type { AccountsApi } from '../api/accounts-api'
import { suggestPassword } from '../suggest-password'
import { PasswordField } from './PasswordField'

type Action =
  | 'newPassword'
  | 'pause'
  | 'remove'
  | 'reactivate'
  | 'restore'
  | 'skip'
  | 'unskip'

const icons: Record<Action, IconName> = {
  newPassword: 'lock',
  pause: 'pause',
  remove: 'trash',
  reactivate: 'repeat',
  restore: 'repeat',
  skip: 'next',
  unskip: 'clipboard',
}
const byStatus: Record<AccountStatus, Action[]> = {
  ACTIVE: ['newPassword', 'pause', 'remove'],
  SUSPENDED: ['newPassword', 'reactivate', 'remove'],
  DISABLED: ['restore'],
}

/** The changes that a card and the account page share. */
export function useAccountActions({
  api,
  onDone,
  c,
}: {
  api: AccountsApi
  onDone: () => void
  c: AccountsCopy
}) {
  const command = useCommand((error) => errorMessage(error, c))
  const [asking, setAsking] = useState<{
    account: Account
    action: Action
  } | null>(null)
  const [answer, setAnswer] = useState('')

  const run = async (account: Account, action: Action, input = '') => {
    const id = account.profile_id
    const status = (account_status: AccountStatus) => (key: string) =>
      api.setStatus({ profile_id: id, account_status }, key)
    const steps: Record<Action, [(key: string) => Promise<unknown>, string]> = {
      newPassword: [
        (key) => api.setPassword(id, input, key),
        c.newPasswordSaved,
      ],
      pause: [status('SUSPENDED'), c.statusChanged],
      remove: [status('DISABLED'), c.removeSaved],
      reactivate: [status('ACTIVE'), c.statusChanged],
      restore: [status('ACTIVE'), c.restoreSaved],
      skip: [(key) => api.skipPlacement(id, input, key), c.skipSaved],
      unskip: [(key) => api.requirePlacement(id, key), c.unskipSaved],
    }
    const [send, saved] = steps[action]
    const done = await command.run(
      action,
      { id, input },
      send,
      `${saved} ${account.display_name}.`,
    )
    if (!done) return
    setAsking(null)
    onDone()
  }
  const start = (account: Account, action: Action) => {
    if (action === 'reactivate' || action === 'restore')
      return void run(account, action)
    command.clear()
    setAnswer(action === 'newPassword' ? suggestPassword() : '')
    setAsking({ account, action })
  }
  const close = () => {
    if (command.busy) return
    command.clear()
    setAsking(null)
  }
  const texts: Partial<Record<Action, string>> = {
    newPassword: c.newPasswordEffect,
    pause: c.pauseEffect,
    remove: c.removeEffect,
    skip: c.skipHint,
    unskip: c.unskipEffect,
  }
  const danger = asking?.action === 'remove'
  return {
    ...command,
    /** Shown in the dialog while one is open. */
    error: asking ? '' : command.error,
    start,
    menu: (account: Account): MoreAction[] =>
      account.role === 'ADMIN'
        ? []
        : byStatus[account.account_status].map((action) => ({
            icon: icons[action],
            text: c[action],
            label: `${c[action]}: ${account.display_name}`,
            danger: action === 'remove',
            disabled: command.busy,
            onSelect: () => start(account, action),
          })),
    dialog: asking && (
      <Dialog title={c[asking.action]} closeLabel={c.cancel} onClose={close}>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void run(asking.account, asking.action, answer.trim())
          }}
        >
          <p className="font-semibold break-words">
            {asking.account.display_name}
          </p>
          {asking.action === 'newPassword' && (
            <PasswordField
              label={c.newPasswordLabel}
              value={answer}
              onChange={setAnswer}
              c={c}
            />
          )}
          {asking.action === 'skip' && (
            <Field label={c.skipReason}>
              <textarea
                className={fieldClass}
                data-first-focus
                required
                rows={2}
                maxLength={1000}
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
              />
            </Field>
          )}
          <p className="text-ink-soft">{texts[asking.action]}</p>
          {command.error && <Alert tone="danger">{command.error}</Alert>}
          <div className="grid grid-cols-2 gap-3">
            <Button kind="secondary" disabled={command.busy} onClick={close}>
              {c.cancel}
            </Button>
            <Button
              type="submit"
              kind={danger ? 'danger' : 'primary'}
              disabled={
                command.busy || (asking.action === 'skip' && !answer.trim())
              }
            >
              {command.busy
                ? c.working
                : asking.action === 'newPassword'
                  ? c.save
                  : c[asking.action]}
            </Button>
          </div>
        </form>
      </Dialog>
    ),
  }
}
