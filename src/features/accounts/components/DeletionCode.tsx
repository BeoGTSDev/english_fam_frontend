import { useCallback, useState } from 'react'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { CodeField } from '../../../shared/ui/CodeField'
import { EditRow, RowForm } from '../../../shared/ui/EditRow'
import { Field, fieldClass } from '../../../shared/ui/ui'
import { errorMessage, type AccountsCopy } from '../accounts.copy'
import type { AccountsApi } from '../api/accounts-api'

/** The administrator's own code for deleting accounts permanently. */
export function DeletionCode({
  api,
  c,
}: {
  api: AccountsApi
  c: AccountsCopy
}) {
  const isSet = useLoad(
    'deletion-code',
    useCallback((signal: AbortSignal) => api.hasDeletionCode(signal), [api]),
  )
  return (
    <EditRow
      label={c.codeCard}
      value={
        isSet.value === undefined ? (
          '…'
        ) : (
          <span>
            {isSet.value ? c.codeSet : c.codeNotSet}
            <span className="block text-sm font-normal text-ink-soft">
              {c.codeAbout}
            </span>
          </span>
        )
      }
      action={isSet.value ? c.change : c.add}
    >
      {(close) => (
        <CodeForm
          api={api}
          onSaved={() => {
            close(c.saved)
            isSet.reload()
          }}
          c={c}
        />
      )}
    </EditRow>
  )
}

function CodeForm({
  api,
  onSaved,
  c,
}: {
  api: AccountsApi
  onSaved: () => void
  c: AccountsCopy
}) {
  const command = useCommand((error) => errorMessage(error, c))
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const save = async () => {
    const input = { current_password: password, code }
    if (
      await command.run(
        'code',
        input,
        (key) => api.setDeletionCode(input, key),
        '',
      )
    )
      onSaved()
  }
  return (
    <RowForm
      busy={command.busy}
      error={command.error}
      ready={code.length === 6}
      onSubmit={() => void save()}
    >
      <Field label={c.signInPassword}>
        <input
          className={fieldClass}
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
    </RowForm>
  )
}
