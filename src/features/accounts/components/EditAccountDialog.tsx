import { useState } from 'react'
import { Dialog } from '../../../shared/ui/Dialog'
import { Select } from '../../../shared/ui/Select'
import { Alert, Button, Field, fieldClass } from '../../../shared/ui/ui'
import type { AccountsCopy } from '../accounts.copy'
import type {
  AccountDetails,
  AccountLocale,
  AccountWithDetails,
  SchoolGrade,
} from '../accounts.types'
import { GradeField, PersonFields, type PersonValues } from './PersonFields'

export function EditAccountDialog({
  account,
  busy,
  error,
  onSave,
  onClose,
  c,
}: {
  account: AccountWithDetails
  busy: boolean
  error: string
  onSave: (details: AccountDetails, grade: SchoolGrade | null) => void
  onClose: () => void
  c: AccountsCopy
}) {
  const [name, setName] = useState(account.display_name)
  const [email, setEmail] = useState(account.email ?? '')
  const [person, setPerson] = useState<PersonValues>({
    date_of_birth: account.date_of_birth ?? '',
    gender: account.gender ?? '',
    address: account.address ?? '',
  })
  const [locale, setLocale] = useState<AccountLocale>(
    account.locale.startsWith('en') ? 'en-US' : 'vi-VN',
  )
  const [grade, setGrade] = useState<SchoolGrade | ''>(
    account.school_grade ?? '',
  )
  const [problem, setProblem] = useState('')
  return (
    <Dialog title={c.editTitle} closeLabel={c.closeForm} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (person.date_of_birth === null) return setProblem(c.birthPart)
          setProblem('')
          onSave(
            {
              display_name: name.trim(),
              email: email.trim(),
              locale,
              date_of_birth: person.date_of_birth || null,
              gender: person.gender || null,
              address: person.address.trim() || null,
            },
            grade || null,
          )
        }}
      >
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
        <Field label={c.email}>
          <input
            className={fieldClass}
            required
            type="email"
            maxLength={320}
            autoComplete="off"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        {account.role === 'STUDENT' && (
          <GradeField value={grade} onChange={setGrade} c={c} />
        )}
        <PersonFields
          optional
          values={person}
          onChange={(next) => setPerson((current) => ({ ...current, ...next }))}
          c={c}
        />
        <Select
          label={c.language}
          options={[
            { value: 'vi-VN', text: 'Tiếng Việt' },
            { value: 'en-US', text: 'English' },
          ]}
          value={locale}
          onChange={setLocale}
        />
        {(problem || error) && <Alert tone="danger">{problem || error}</Alert>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? c.working : c.save}
        </Button>
      </form>
    </Dialog>
  )
}
