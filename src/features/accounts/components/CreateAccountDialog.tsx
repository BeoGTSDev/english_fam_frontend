import { useState, type FormEvent } from 'react'
import { Dialog } from '../../../shared/ui/Dialog'
import { Alert, Button, Field, fieldClass } from '../../../shared/ui/ui'
import type { AccountsCopy } from '../accounts.copy'
import type { NewAccount } from '../accounts.types'
import { emailDomain, suggestEmailName } from '../suggest-email'
import { suggestPassword } from '../suggest-password'
import { PasswordField } from './PasswordField'
import { PersonFields, type PersonValues } from './PersonFields'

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
  const [person, setPerson] = useState<PersonValues>({
    date_of_birth: '',
    address: '',
    locale: 'vi-VN',
    school_grade: '',
  })
  const [problem, setProblem] = useState('')
  const emailName = ownEmail ?? suggestEmailName(name, usedEmails)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (person.date_of_birth === null) return setProblem(c.birthPart)
    setProblem('')
    onCreate({
      role,
      display_name: name.trim().replace(/\s+/g, ' '),
      email: emailName.trim() + emailDomain,
      initial_password: password,
      locale: person.locale,
      date_of_birth: person.date_of_birth || null,
      address: person.address.trim() || null,
      school_grade: role === 'STUDENT' ? person.school_grade || null : null,
    })
  }
  return (
    <Dialog title={c.create} closeLabel={c.closeForm} onClose={onClose}>
      <form className="space-y-4" onSubmit={submit}>
        <fieldset>
          <legend className="sr-only">{c.role}</legend>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-hover p-1">
            {(['STUDENT', 'GUARDIAN'] as const).map((item) => (
              <label
                key={item}
                className="flex min-h-10 cursor-pointer items-center justify-center rounded-lg font-medium text-ink-soft has-checked:bg-surface has-checked:text-action-hover has-checked:shadow-card has-focus-visible:outline-2 has-focus-visible:outline-focus"
              >
                <input
                  type="radio"
                  name="role"
                  className="sr-only"
                  checked={role === item}
                  onChange={() => setRole(item)}
                />
                {c[item]}
              </label>
            ))}
          </div>
        </fieldset>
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
            <span className="mt-1.5 flex min-h-11 items-center rounded-xl border border-line bg-surface pr-3 text-base font-normal has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus">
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
              <span className="text-ink-soft">{emailDomain}</span>
            </span>
          </Field>
          <p className="mt-1.5 text-sm text-ink-soft">{c.emailHint}</p>
        </div>
        <PasswordField
          label={c.password}
          value={password}
          onChange={setPassword}
          c={c}
        />
        <PersonFields
          student={role === 'STUDENT'}
          values={person}
          onChange={(next) => setPerson((current) => ({ ...current, ...next }))}
          c={c}
        />
        {(problem || error) && <Alert tone="danger">{problem || error}</Alert>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? c.working : c.submitCreate}
        </Button>
      </form>
    </Dialog>
  )
}
