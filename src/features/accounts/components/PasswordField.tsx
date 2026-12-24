import { useId, useState } from 'react'
import { Button, Field, fieldClass } from '../../../shared/ui/ui'
import type { AccountsCopy } from '../accounts.copy'
import { suggestPassword } from '../suggest-password'

/** A password that an administrator chooses for someone else and writes down. */
export function PasswordField({
  label,
  value,
  autoFocus = false,
  onChange,
  c,
}: {
  label: string
  value: string
  autoFocus?: boolean
  onChange: (value: string) => void
  c: AccountsCopy
}) {
  const [visible, setVisible] = useState(false)
  const hint = useId()
  return (
    <div>
      <Field label={label}>
        <input
          className={fieldClass}
          required
          autoFocus={autoFocus}
          type={visible ? 'text' : 'password'}
          minLength={12}
          maxLength={256}
          autoComplete="new-password"
          aria-describedby={hint}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </Field>
      <p id={hint} className="mt-1.5 text-sm text-ink-soft">
        {c.passwordHint}
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-x-4">
        <label className="inline-flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-action"
            checked={visible}
            onChange={(event) => setVisible(event.target.checked)}
          />
          {c.showPassword}
        </label>
        <Button
          kind="ghost"
          icon="spark"
          className="text-sm"
          onClick={() => {
            onChange(suggestPassword())
            setVisible(true)
          }}
        >
          {c.suggest}
        </Button>
      </div>
    </div>
  )
}
