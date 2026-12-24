import { dayOf } from '../../../shared/i18n/language'
import { FieldRow } from '../../../shared/ui/EditRow'
import { Select } from '../../../shared/ui/Select'
import { Field, fieldClass } from '../../../shared/ui/ui'
import { errorMessage, type AccountsCopy } from '../accounts.copy'
import type { AccountDetails, Gender, PersonalDetails } from '../accounts.types'
import type { AccountsApi } from '../api/accounts-api'
import { AddressField } from './AddressField'
import { BirthField, GenderField } from './PersonFields'

const languages = [
  { value: 'vi-VN', text: 'Tiếng Việt' },
  { value: 'en-US', text: 'English' },
]

/** Full years; it goes up on the birthday. */
const ageOf = (birth: string) => {
  const today = dayOf(Date.now())
  const early = today.slice(5) < birth.slice(5)
  return Number(today.slice(0, 4)) - Number(birth.slice(0, 4)) - Number(early)
}

/** Who somebody is, one row for each detail. */
export function PersonRows({
  api,
  person,
  save,
  isAdmin = false,
  locale,
  c,
}: {
  api: AccountsApi
  person: PersonalDetails & {
    display_name: string
    locale?: string
  }
  save: (change: Partial<AccountDetails>, key: string) => Promise<unknown>
  /** An administrator also changes the name and the language, and may empty a field. */
  isAdmin?: boolean
  locale: string
  c: AccountsCopy
}) {
  const messageFor = (error: unknown) => errorMessage(error, c)
  const language = person.locale?.startsWith('en') ? 'en-US' : 'vi-VN'
  return (
    <>
      {isAdmin && (
        <FieldRow
          label={c.fullName}
          value={person.display_name}
          start={person.display_name}
          save={(name, key) => save({ display_name: name.trim() }, key)}
          messageFor={messageFor}
        >
          {(value, onChange) => (
            <Field hideLabel label={c.fullName}>
              <input
                className={fieldClass}
                required
                pattern=".*\S.*"
                maxLength={200}
                autoComplete="off"
                value={value}
                onChange={(event) => onChange(event.target.value)}
              />
            </Field>
          )}
        </FieldRow>
      )}
      <FieldRow<string | null>
        label={c.birth}
        value={
          person.date_of_birth &&
          [
            new Date(`${person.date_of_birth}T00:00:00Z`).toLocaleDateString(
              locale,
              { dateStyle: 'long', timeZone: 'UTC' },
            ),
            c.age(ageOf(person.date_of_birth)),
          ].join(' · ')
        }
        start={person.date_of_birth ?? ''}
        check={(value) =>
          value === null || (!isAdmin && !value) ? c.needBirth : ''
        }
        save={(value, key) => save({ date_of_birth: value || null }, key)}
        messageFor={messageFor}
      >
        {(value, onChange) => (
          <BirthField hideLabel value={value} onChange={onChange} c={c} />
        )}
      </FieldRow>
      <FieldRow<Gender | ''>
        label={c.gender}
        value={person.gender && c.genderName[person.gender]}
        start={person.gender ?? ''}
        check={(value) => (value ? '' : c.needGender)}
        save={(value, key) => save({ gender: value || null }, key)}
        messageFor={messageFor}
      >
        {(value, onChange) => (
          <GenderField hideLabel value={value} onChange={onChange} c={c} />
        )}
      </FieldRow>
      <FieldRow
        label={c.address}
        value={person.address}
        start={person.address ?? ''}
        save={(value, key) => save({ address: value.trim() || null }, key)}
        messageFor={messageFor}
      >
        {(value, onChange) => (
          <AddressField
            api={api}
            hideLabel
            value={value}
            onChange={onChange}
            c={c}
          />
        )}
      </FieldRow>
      {isAdmin && (
        <FieldRow
          label={c.language}
          value={languages.find((item) => item.value === language)!.text}
          start={language}
          save={(value, key) => save({ locale: value }, key)}
          messageFor={messageFor}
        >
          {(value, onChange) => (
            <Select
              hideLabel
              label={c.language}
              options={languages}
              value={value}
              onChange={onChange}
            />
          )}
        </FieldRow>
      )}
    </>
  )
}
