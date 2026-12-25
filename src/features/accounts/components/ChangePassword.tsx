import { useState } from 'react'
import { useCommand } from '../../../shared/hooks/useCommand'
import { EditRow, RowForm } from '../../../shared/ui/EditRow'
import { Button, Field, fieldClass } from '../../../shared/ui/ui'
import { errorMessage, type AccountsCopy } from '../accounts.copy'
import type { AccountRole } from '../accounts.types'
import type { AccountsApi } from '../api/accounts-api'

interface Props {
  api: AccountsApi
  role: AccountRole
  c: AccountsCopy
}

/** For the signed-in person's own password. */
export const ChangePassword = (props: Props) => (
  <EditRow
    label={props.c.password}
    changing={props.c.changePassword}
    value="••••••••"
  >
    {(close) => <PasswordForm {...props} onSaved={close} />}
  </EditRow>
)

function PasswordForm({
  api,
  role,
  onSaved,
  c,
}: Props & { onSaved: (text: string) => void }) {
  const command = useCommand((error) => errorMessage(error, c))
  const [visible, setVisible] = useState(false)
  const [problem, setProblem] = useState('')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const type = visible ? 'text' : 'password'
  const save = async () => {
    if (current === next) return setProblem(c.samePassword)
    const input = { current_password: current, new_password: next }
    const done = await command.run(
      'password',
      input,
      (key) => api.changeOwnPassword(input, key),
      '',
    )
    if (done) onSaved(c.yourPasswordSaved)
  }
  return (
    <RowForm
      busy={command.busy}
      error={problem || command.error}
      onSubmit={() => void save()}
    >
      <Field label={c.yourPassword}>
        <input
          className={fieldClass}
          required
          type={type}
          maxLength={256}
          autoComplete="current-password"
          value={current}
          onChange={(event) => {
            setProblem('')
            command.clear()
            setCurrent(event.target.value)
          }}
        />
      </Field>
      <Field
        label={c.newPasswordLabel}
        hint={
          role === 'ADMIN' ? c.passwordHint : `${c.passwordHint} ${c.adminSees}`
        }
      >
        <input
          className={fieldClass}
          required
          type={type}
          minLength={12}
          maxLength={256}
          autoComplete="new-password"
          value={next}
          onChange={(event) => {
            setProblem('')
            command.clear()
            setNext(event.target.value)
          }}
        />
      </Field>
      <Button
        kind="soft"
        icon={visible ? 'eyeOff' : 'eye'}
        onClick={() => setVisible(!visible)}
      >
        {visible ? c.hidePassword : c.showPassword}
      </Button>
    </RowForm>
  )
}
