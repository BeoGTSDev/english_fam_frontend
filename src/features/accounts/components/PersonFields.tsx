import {
  schoolGrades,
  type SchoolGrade,
} from '../../../shared/i18n/school-grade'
import { DateField } from '../../../shared/ui/DateField'
import { Segmented } from '../../../shared/ui/Segmented'
import { Select } from '../../../shared/ui/Select'
import { Field, fieldClass } from '../../../shared/ui/ui'
import type { AccountsCopy } from '../accounts.copy'
import {
  genders,
  relationships,
  type Gender,
  type Relationship,
} from '../accounts.types'

export interface FieldProps<T> {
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

/** The note is empty except for another relationship. */
export type ChosenRelation = {
  relationship: Relationship['relationship'] | ''
  relationship_note: string
}

export const RelationField = ({
  value,
  onChange,
  c,
  ...rest
}: FieldProps<ChosenRelation>) => (
  <div className="space-y-4">
    <Select
      {...rest}
      label={c.relation}
      placeholder={c.relationAbout}
      options={relationships.map((item) => ({
        value: item,
        text: c.relationName[item],
      }))}
      value={value.relationship}
      onChange={(relationship) =>
        onChange({ relationship, relationship_note: '' })
      }
    />
    {value.relationship === 'OTHER' && (
      <Field label={c.relationNote}>
        <input
          className={fieldClass}
          required
          pattern=".*\S.*"
          maxLength={40}
          autoComplete="off"
          value={value.relationship_note}
          onChange={(event) =>
            onChange({ ...value, relationship_note: event.target.value })
          }
        />
      </Field>
    )}
  </div>
)
