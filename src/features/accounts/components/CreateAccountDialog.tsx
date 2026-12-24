import { useState, type FormEvent } from 'react'
import { Dialog } from '../../../shared/ui/Dialog'
import { Segmented } from '../../../shared/ui/Segmented'
import { Alert, Button, Field, fieldClass } from '../../../shared/ui/ui'
import type { AccountsCopy } from '../accounts.copy'
import type { NewAccount } from '../accounts.types'
import { emailDomain, suggestEmailName } from '../suggest-email'
import { suggestPassword } from '../suggest-password'
import { PasswordField } from './PasswordField'

export function CreateAccountDialog({
  usedEmails,
  busy,
  error,
  onCreate,
  onClose,
  c,
}: {
  usedEmails: readonly (string | null)[]
  busy: boolean
  error: string
  onCreate: (input: NewAccount) => void
  onClose: () => void
  c: AccountsCopy
}) {
  const [role, setRole] = useState<NewAccount['role']>('STUDENT')
  const [name, setName] = useState('')
  /** Null until the administrator types an own address. */
  const [ownEmail, setOwnEmail] = useState<string | null>(null)
  const [password, setPassword] = useState(suggestPassword)
  const emailName = ownEmail ?? suggestEmailName(name, usedEmails)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    onCreate({
      role,
      display_name: name.trim().replace(/\s+/g, ' '),
      email: emailName.trim() + emailDomain,
      initial_password: password,
      locale: 'vi-VN',
    })
  }
  return (
    <Dialog title={c.create} closeLabel={c.closeForm} onClose={onClose}>
      <form className="space-y-4" onSubmit={submit}>
        <Segmented
          hideLabel
          label={c.role}
          options={(['STUDENT', 'GUARDIAN'] as const).map((value) => ({
            value,
            text: c[value],
          }))}
          value={role}
          onChange={setRole}
        />
        <Field label={c.fullName}>
          <input
            className={fieldClass}
            data-first-focus
            required
            pattern=".*\S.*"
            maxLength={200}
            autoComplete="off"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        <div>
          <Field label={c.email}>
            <span className="mt-1.5 flex min-h-11 items-center rounded-xl border border-line bg-surface text-base font-normal has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus">
              <input
                className="min-w-0 grow rounded-xl bg-transparent px-3 py-2 outline-none"
                required
                pattern="[A-Za-z0-9._\-]+"
                maxLength={64}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                value={emailName}
                onChange={(event) => setOwnEmail(event.target.value)}
              />
              <span className="flex min-h-11 items-center rounded-r-xl border-l border-line bg-hover px-3 text-ink-soft">
                {emailDomain}
              </span>
            </span>
          </Field>
        </div>
        <PasswordField
          label={c.password}
          value={password}
          onChange={setPassword}
          c={c}
        />
        <p className="text-sm text-ink-soft">{c.ownDetailsLater(c[role])}</p>
        {error && <Alert tone="danger">{error}</Alert>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? c.working : c.submitCreate}
        </Button>
      </form>
    </Dialog>
  )
}
