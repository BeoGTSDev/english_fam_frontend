import type { ReactNode } from 'react'
import { DateField } from '../../../shared/ui/DateField'
import { Segmented } from '../../../shared/ui/Segmented'
import { Select } from '../../../shared/ui/Select'
import { Field, fieldClass } from '../../../shared/ui/ui'
import type { AccountsCopy } from '../accounts.copy'
import {
  genders,
  schoolGrades,
  type Gender,
  type SchoolGrade,
} from '../accounts.types'

export interface PersonValues {
  /** Null while only a part of the date is chosen. */
  date_of_birth: string | null
  gender: Gender | ''
  address: string
}

/** Filled in by the person at the first sign-in, or by an administrator. */
export function PersonFields({
  optional = false,
  values,
  onChange,
  children,
  c,
}: {
  optional?: boolean
  values: PersonValues
  onChange: (next: Partial<PersonValues>) => void
  /** Another question, before the address. */
  children?: ReactNode
  c: AccountsCopy
}) {
  return (
    <>
      <DateField
        label={optional ? `${c.birth} (${c.optional})` : c.birth}
        parts={c.dateParts}
        value={values.date_of_birth ?? ''}
        onChange={(date_of_birth) => onChange({ date_of_birth })}
      />
      <Segmented
        label={optional ? `${c.gender} (${c.optional})` : c.gender}
        options={genders.map((value) => ({ value, text: c.genderName[value] }))}
        value={values.gender}
        onChange={(gender) => onChange({ gender })}
      />
      {children}
      <Field label={`${c.address} (${c.optional})`}>
        <input
          className={fieldClass}
          maxLength={500}
          autoComplete="off"
          value={values.address}
          onChange={(event) => onChange({ address: event.target.value })}
        />
      </Field>
    </>
  )
}

export function GradeField({
  value,
  onChange,
  c,
}: {
  value: SchoolGrade | ''
  onChange: (value: SchoolGrade) => void
  c: AccountsCopy
}) {
  return (
    <Select
      label={c.gradeLabel}
      placeholder={c.noGrade}
      options={schoolGrades.map((grade) => ({
        value: grade,
        text: c.gradeName(grade),
      }))}
      value={value}
      onChange={onChange}
    />
  )
}
