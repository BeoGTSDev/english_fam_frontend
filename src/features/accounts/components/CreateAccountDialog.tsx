import { useState, type FormEvent } from 'react'
import { Dialog } from '../../../shared/ui/Dialog'
import { Alert, Button, Field, fieldClass } from '../../../shared/ui/ui'
import type { AccountsCopy } from '../accounts.copy'
import type { NewAccount } from '../accounts.types'
import { PasswordField } from './PasswordField'

export function CreateAccountDialog({
  busy,
  error,
  onCreate,
  onClose,
  c,
}: {
  busy: boolean
  error: string
  onCreate: (input: NewAccount) => void
  onClose: () => void
  c: AccountsCopy
}) {
  const [values, setValues] = useState<NewAccount>({
    role: 'STUDENT',
    display_name: '',
    email: '',
    initial_password: '',
    locale: 'vi-VN',
  })
  const change = (next: Partial<NewAccount>) =>
    setValues((current) => ({ ...current, ...next }))
  const submit = (event: FormEvent) => {
    event.preventDefault()
    onCreate({
      ...values,
      display_name: values.display_name.trim(),
      email: values.email.trim().toLowerCase(),
    })
  }
  return (
    <Dialog title={c.create} closeLabel={c.closeForm} onClose={onClose}>
      <form className="space-y-4" onSubmit={submit}>
        <fieldset>
          <legend className="text-sm font-semibold">{c.role}</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-3">
            {(['STUDENT', 'GUARDIAN'] as const).map((role) => (
              <label
                key={role}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line px-3 py-2 has-checked:border-action has-checked:bg-brand-subtle has-focus-visible:outline-2 has-focus-visible:outline-focus"
              >
                <input
                  type="radio"
                  name="role"
                  className="accent-action"
                  checked={values.role === role}
                  onChange={() => change({ role })}
                />
                {c[role]}
              </label>
            ))}
          </div>
        </fieldset>
        <Field label={c.name}>
          <input
            className={fieldClass}
            data-first-focus
            required
            pattern=".*\S.*"
            maxLength={200}
            autoComplete="off"
            value={values.display_name}
            onChange={(event) => change({ display_name: event.target.value })}
          />
        </Field>
        <Field label={c.email}>
          <input
            className={fieldClass}
            required
            type="email"
            maxLength={320}
            autoComplete="off"
            value={values.email}
            onChange={(event) => change({ email: event.target.value })}
          />
        </Field>
        <PasswordField
          label={c.password}
          value={values.initial_password}
          onChange={(initial_password) => change({ initial_password })}
          c={c}
        />
        <Field label={c.language}>
          <select
            className={fieldClass}
            value={values.locale}
            onChange={(event) =>
              change({ locale: event.target.value as NewAccount['locale'] })
            }
          >
            <option value="vi-VN">Tiếng Việt</option>
            <option value="en-US">English</option>
          </select>
        </Field>
        {error && <Alert tone="danger">{error}</Alert>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? c.working : c.submitCreate}
        </Button>
      </form>
    </Dialog>
  )
}
