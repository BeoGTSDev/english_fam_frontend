import { useCallback, useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { CodeField } from '../../../shared/ui/CodeField'
import { Alert, Button, Card, Field, fieldClass } from '../../../shared/ui/ui'
import { accountsCopy, errorMessage } from '../accounts.copy'
import { createAccountsApi } from '../api/accounts-api'

/** The administrator's own code for deleting accounts permanently. */
export function DeletionCode({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = accountsCopy(locale)
  const api = useMemo(() => createAccountsApi(request), [request])
  const isSet = useLoad(
    'deletion-code',
    useCallback((signal: AbortSignal) => api.hasDeletionCode(signal), [api]),
  )
  const command = useCommand((error) => errorMessage(error, c))
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const close = () => {
    setPassword('')
    setCode('')
    setOpen(false)
  }
  const save = async () => {
    const input = { current_password: password, code }
    const done = await command.run(
      'code',
      input,
      (key) => api.setDeletionCode(input, key),
      c.codeSaved,
    )
    if (!done) return
    close()
    isSet.reload()
  }
  return (
    <Card className="space-y-4">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">{c.codeCard}</h3>
          <p className="text-sm text-ink-soft">{c.codeHint}</p>
        </div>
        {!open && (
          <Button
            kind="secondary"
            icon="trash"
            onClick={() => {
              command.clear()
              setOpen(true)
            }}
          >
            {isSet.value ? c.changeCode : c.setCode}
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
          <Field label={c.signInPassword}>
            <input
              className={fieldClass}
              autoFocus
              required
              type="password"
              maxLength={256}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
          <CodeField
            label={c.newCode}
            digitLabel={c.digit}
            disabled={command.busy}
            value={code}
            onChange={setCode}
          />
          {command.error && <Alert tone="danger">{command.error}</Alert>}
          <div className="grid grid-cols-2 gap-3">
            <Button
              kind="secondary"
              disabled={command.busy}
              onClick={() => {
                command.clear()
                close()
              }}
            >
              {c.cancel}
            </Button>
            <Button type="submit" disabled={command.busy || code.length !== 6}>
              {command.busy ? c.working : c.save}
            </Button>
          </div>
        </form>
      )}
    </Card>
  )
}
