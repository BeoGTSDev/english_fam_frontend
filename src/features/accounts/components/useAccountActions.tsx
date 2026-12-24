import { useState } from 'react'
import { useCommand } from '../../../shared/hooks/useCommand'
import { CodeField } from '../../../shared/ui/CodeField'
import { Dialog } from '../../../shared/ui/Dialog'
import type { IconName } from '../../../shared/ui/Icon'
import type { MoreAction } from '../../../shared/ui/MoreMenu'
import {
  Alert,
  Button,
  Field,
  fieldClass,
  focusRing,
} from '../../../shared/ui/ui'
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
  | 'erase'

const icons: Record<Action, IconName> = {
  newPassword: 'lock',
  pause: 'pause',
  remove: 'trash',
  reactivate: 'repeat',
  restore: 'repeat',
  skip: 'next',
  unskip: 'clipboard',
  erase: 'trash',
}
const byStatus: Record<AccountStatus, Action[]> = {
  ACTIVE: ['newPassword', 'pause', 'remove'],
  SUSPENDED: ['newPassword', 'reactivate', 'remove'],
  DISABLED: ['restore', 'erase'],
}

/** The changes that a card and the account page share. */
export function useAccountActions({
  api,
  onDone,
  c,
}: {
  api: AccountsApi
  onDone: (action: Action) => void
  c: AccountsCopy
}) {
  const command = useCommand((error) => errorMessage(error, c))
  const [asking, setAsking] = useState<{
    account: Account
    action: Action
  } | null>(null)
  const [answer, setAnswer] = useState('')
  /** Null until it is known whether this administrator has a deletion code. */
  const [hasCode, setHasCode] = useState<boolean | null>(null)

  /** A new attempt starts again in the first box. */
  const [attempt, setAttempt] = useState(0)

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
      erase: [(key) => api.erase(id, input, key), c.eraseSaved],
    }
    const [send, saved] = steps[action]
    const done = await command.run(
      action,
      { id, input },
      send,
      `${saved} ${account.display_name}.`,
    )
    if (!done) {
      if (action !== 'erase') return
      setAnswer('')
      setAttempt((current) => current + 1)
      return
    }
    setAsking(null)
    onDone(action)
  }
  const start = (account: Account, action: Action) => {
    if (action === 'reactivate' || action === 'restore')
      return void run(account, action)
    command.clear()
    setAnswer(action === 'newPassword' ? suggestPassword() : '')
    setAsking({ account, action })
    if (action !== 'erase') return
    setHasCode(null)
    // If this fails, the server still says so when the code is sent.
    api.hasDeletionCode().then(setHasCode, () => setHasCode(true))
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
    erase:
      c.eraseEffect[
        asking?.account.role === 'GUARDIAN' ? 'GUARDIAN' : 'STUDENT'
      ],
  }
  const danger = asking?.action === 'remove' || asking?.action === 'erase'
  const noCode = asking?.action === 'erase' && hasCode === false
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
            danger: action === 'remove' || action === 'erase',
            disabled: command.busy,
            onSelect: () => start(account, action),
          })),
    dialog: asking && (
      <Dialog
        title={
          danger
            ? `${c[asking.action]} ${asking.account.display_name}?`
            : c[asking.action]
        }
        closeLabel={c.cancel}
        onClose={close}
      >
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void run(asking.account, asking.action, answer.trim())
          }}
        >
          {!danger && (
            <p className="font-semibold break-words">
              {asking.account.display_name}
            </p>
          )}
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
          {asking.action === 'erase' ? (
            <p className="font-medium text-danger">{texts.erase}</p>
          ) : (
            <p className="text-ink-soft">{texts[asking.action]}</p>
          )}
          {asking.action === 'erase' && hasCode && (
            <CodeField
              key={attempt}
              label={c.eraseCode}
              digitLabel={c.digit}
              firstFocus
              disabled={command.busy}
              value={answer}
              onChange={setAnswer}
            />
          )}
          {noCode && <p>{c.noCode}</p>}
          {command.error && <Alert tone="danger">{command.error}</Alert>}
          <div className="grid grid-cols-2 gap-3">
            <Button kind="secondary" disabled={command.busy} onClick={close}>
              {c.cancel}
            </Button>
            {noCode ? (
              <a
                href="#/profile"
                className={`inline-flex min-h-11 items-center justify-center rounded-xl bg-action px-4 font-semibold text-on-action hover:bg-action-hover ${focusRing}`}
              >
                {c.setCode}
              </a>
            ) : (
              <Button
                type="submit"
                kind={danger ? 'dangerFinal' : 'primary'}
                disabled={
                  command.busy ||
                  (asking.action === 'skip' && !answer.trim()) ||
                  (asking.action === 'erase' && answer.length !== 6)
                }
              >
                {command.busy
                  ? c.working
                  : asking.action === 'newPassword'
                    ? c.save
                    : asking.action === 'remove'
                      ? c.removeAccount
                      : c[asking.action]}
              </Button>
            )}
          </div>
        </form>
      </Dialog>
    ),
  }
}
