import { useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useCommand } from '../../../shared/hooks/useCommand'
import { Alert, Button, Card, Field, fieldClass } from '../../../shared/ui/ui'
import { accountsCopy, errorMessage } from '../accounts.copy'
import type { AccountRole } from '../accounts.types'
import { createAccountsApi } from '../api/accounts-api'

/** For the signed-in person's own password. */
export function ChangePassword({
  request,
  locale,
  role,
}: {
  request: AuthorizedApiRequest
  locale: string
  role: AccountRole
}) {
  const c = accountsCopy(locale)
  const api = useMemo(() => createAccountsApi(request), [request])
  const command = useCommand((error) => errorMessage(error, c))
  const [open, setOpen] = useState(false)
  const [visible, setVisible] = useState(false)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const type = visible ? 'text' : 'password'
  const save = async () => {
    const input = { current_password: current, new_password: next }
    const done = await command.run(
      'password',
      input,
      (key) => api.changeOwnPassword(input, key),
      c.yourPasswordSaved,
    )
    if (!done) return
    setCurrent('')
    setNext('')
    setOpen(false)
  }
  return (
    <Card className="space-y-4">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{c.password}</h3>
        {!open && (
          <Button
            kind="secondary"
            icon="lock"
            onClick={() => {
              command.clear()
              setOpen(true)
            }}
          >
            {c.changePassword}
          </Button>
        )}
      </div>
      {command.notice && <Alert tone="success">{command.notice}</Alert>}
      {open && (
        <form
          className="max-w-md space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void save()
          }}
        >
          <Field label={c.yourPassword}>
            <input
              className={fieldClass}
              autoFocus
              required
              type={type}
              maxLength={256}
              autoComplete="current-password"
              value={current}
              onChange={(event) => setCurrent(event.target.value)}
            />
          </Field>
          <Field label={c.newPasswordLabel}>
            <input
              className={fieldClass}
              required
              type={type}
              minLength={12}
              maxLength={256}
              autoComplete="new-password"
              value={next}
              onChange={(event) => setNext(event.target.value)}
            />
          </Field>
          <label className="inline-flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-action"
              checked={visible}
              onChange={(event) => setVisible(event.target.checked)}
            />
            {c.showPassword}
          </label>
          <p className="text-sm text-ink-soft">
            {c.passwordHint} {role !== 'ADMIN' && c.adminSees}
          </p>
          {command.error && <Alert tone="danger">{command.error}</Alert>}
          <div className="grid grid-cols-2 gap-3">
            <Button
              kind="secondary"
              disabled={command.busy}
              onClick={() => {
                command.clear()
                setOpen(false)
              }}
            >
              {c.cancel}
            </Button>
            <Button type="submit" disabled={command.busy}>
              {command.busy ? c.working : c.save}
            </Button>
          </div>
        </form>
      )}
    </Card>
  )
}
