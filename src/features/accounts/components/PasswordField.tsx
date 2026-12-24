import { useId, useState } from 'react'
import { Icon, type IconName } from '../../../shared/ui/Icon'
import { Button, focusRing } from '../../../shared/ui/ui'
import type { AccountsCopy } from '../accounts.copy'
import { suggestPassword } from '../suggest-password'

/** A password that an administrator chooses for someone else. */
export function PasswordField({
  label,
  value,
  onChange,
  c,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  c: AccountsCopy
}) {
  const [visible, setVisible] = useState(true)
  const id = useId()
  const tools: [IconName, string, () => void][] = [
    [
      visible ? 'eyeOff' : 'eye',
      visible ? c.hidePassword : c.showPassword,
      () => setVisible(!visible),
    ],
  ]
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div className="mt-1.5 flex items-center rounded-xl border border-line bg-surface has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-focus">
        <input
          id={id}
          className="min-h-11 min-w-0 grow rounded-xl bg-transparent px-3 py-2 outline-none"
          required
          type={visible ? 'text' : 'password'}
          minLength={12}
          maxLength={256}
          autoComplete="new-password"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={`${id}-hint`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        {tools.map(([icon, text, act]) => (
          <button
            key={text}
            type="button"
            title={text}
            aria-label={text}
            className={`grid size-11 shrink-0 place-items-center rounded-xl text-ink-soft hover:text-ink ${focusRing}`}
            onClick={act}
          >
            <Icon name={icon} />
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <p id={`${id}-hint`} className="text-sm text-ink-soft">
          {c.passwordHint}
        </p>
        <Button
          kind="soft"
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
