import { DateField } from '../../../shared/ui/DateField'
import { Select } from '../../../shared/ui/Select'
import { Field, fieldClass } from '../../../shared/ui/ui'
import type { AccountsCopy } from '../accounts.copy'
import {
  schoolGrades,
  type AccountLocale,
  type SchoolGrade,
} from '../accounts.types'

export interface PersonValues {
  /** Null while only a part of the date is chosen. */
  date_of_birth: string | null
  address: string
  locale: AccountLocale
  school_grade: SchoolGrade | ''
}

/** What a new and an existing account have in common, besides name and email. */
export function PersonFields({
  student,
  values,
  onChange,
  c,
}: {
  student: boolean
  values: PersonValues
  onChange: (next: Partial<PersonValues>) => void
  c: AccountsCopy
}) {
  return (
    <>
      {student && (
        <Select
          label={c.gradeLabel}
          placeholder={c.noGrade}
          options={schoolGrades.map((value) => ({
            value,
            text: c.gradeName(value),
          }))}
          value={values.school_grade}
          onChange={(school_grade) => onChange({ school_grade })}
        />
      )}
      <DateField
        label={`${c.birth} (${c.optional})`}
        parts={c.dateParts}
        value={values.date_of_birth ?? ''}
        onChange={(date_of_birth) => onChange({ date_of_birth })}
      />
      <Field label={`${c.address} (${c.optional})`}>
        <input
          className={fieldClass}
          maxLength={500}
          autoComplete="off"
          value={values.address}
          onChange={(event) => onChange({ address: event.target.value })}
        />
      </Field>
      <Select
        label={c.language}
        options={[
          { value: 'vi-VN', text: 'Tiếng Việt' },
          { value: 'en-US', text: 'English' },
        ]}
        value={values.locale}
        onChange={(locale) => onChange({ locale })}
      />
    </>
  )
}
