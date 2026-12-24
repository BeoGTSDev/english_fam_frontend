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

interface FieldProps<T> {
  value: T
  onChange: (value: T) => void
  /** For a form that already has the label above it. */
  hideLabel?: boolean
  c: AccountsCopy
}

/** Null while only a part of the date is chosen. */
export const BirthField = ({
  value,
  onChange,
  c,
  ...rest
}: FieldProps<string | null>) => (
  <DateField
    {...rest}
    label={c.birth}
    parts={c.dateParts}
    value={value ?? ''}
    onChange={onChange}
  />
)

export const GenderField = ({
  value,
  onChange,
  c,
  ...rest
}: FieldProps<Gender | ''>) => (
  <Segmented
    {...rest}
    label={c.gender}
    options={genders.map((item) => ({ value: item, text: c.genderName[item] }))}
    value={value}
    onChange={onChange}
  />
)

export const GradeField = ({
  value,
  onChange,
  c,
  ...rest
}: FieldProps<SchoolGrade | ''>) => (
  <Select
    {...rest}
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

export const AddressField = ({
  value,
  onChange,
  c,
  ...rest
}: FieldProps<string>) => (
  <Field {...rest} label={`${c.address} (${c.optional})`}>
    <input
      className={fieldClass}
      maxLength={500}
      autoComplete="off"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  </Field>
)
