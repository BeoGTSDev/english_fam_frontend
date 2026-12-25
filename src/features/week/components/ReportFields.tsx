import { useState } from 'react'
import { List, Row } from '../../../shared/ui/List'
import { Segmented } from '../../../shared/ui/Segmented'
import { Button, Field, fieldClass, focusRing } from '../../../shared/ui/ui'
import {
  emptyLine,
  isFilled,
  rowName,
  valueText,
  type Answers,
  type FormField,
  type FormSection,
  type Line,
} from '../report/report-form'
import type { WeekCopy } from '../week.copy'

type Rows = Extract<FormSection, { kind: 'rows' }>

/** What one line says, in a few words. */
const inShort = (section: Rows, line: Line, c: WeekCopy) =>
  section.fields
    .flatMap((field) => {
      const text = valueText(field, line[field.key])
      return text
        ? [field.kind === 'minutes' ? `${text} ${c.minutesShort}` : text]
        : []
    })
    .join(' · ')

/** The report as a form, or as text when nothing can be changed any more. */
export function ReportFields({
  sections,
  answers,
  start,
  onChange,
  locale,
  c,
}: {
  sections: readonly FormSection[]
  answers: Answers
  start: string
  /** Left out for somebody who only reads it. */
  onChange?: (answers: Answers) => void
  locale: string
  c: WeekCopy
}) {
  if (!onChange) {
    const parts = sections.map((section) => {
      const value = answers[section.key]
      return {
        ...section,
        texts:
          section.kind === 'long'
            ? [value as string]
            : section.kind === 'words'
              ? [(value as string[]).filter(Boolean).join(', ')]
              : (value as Line[]).map((line, index) =>
                  isFilled(line)
                    ? `${rowName(section, index, start, locale)}${section.rows === 'open' ? '.' : ':'} ${inShort(section, line, c)}`
                    : '',
                ),
      }
    })
    return (
      <dl className="space-y-4">
        {parts.map(
          ({ key, title, texts }) =>
            texts.some(Boolean) && (
              <div key={key}>
                <dt className="text-sm text-ink-soft">{title}</dt>
                {texts.filter(Boolean).map((text, index) => (
                  <dd
                    key={index}
                    className="font-medium whitespace-pre-wrap [dd+&]:mt-2"
                  >
                    {text}
                  </dd>
                ))}
              </div>
            ),
        )}
      </dl>
    )
  }
  const set = (key: string, value: Answers[string]) =>
    onChange({ ...answers, [key]: value })
  return sections.map((section) => {
    const value = answers[section.key]
    return (
      <section key={section.key} className="space-y-3">
        {section.kind === 'long' ? (
          <Field label={<span className="text-lg">{section.title}</span>}>
            <textarea
              className={fieldClass}
              rows={3}
              maxLength={2000}
              value={value as string}
              onChange={(event) => set(section.key, event.target.value)}
            />
          </Field>
        ) : (
          <>
            <h4 className="text-lg font-semibold">{section.title}</h4>
            {section.kind === 'words' ? (
              <div className="grid grid-cols-2 gap-2 max-sm:*:last:col-span-2 sm:grid-cols-5">
                {(value as string[]).map((word, index) => (
                  <Field
                    key={index}
                    hideLabel
                    label={`${section.title} ${index + 1}`}
                  >
                    <input
                      className={fieldClass}
                      maxLength={60}
                      lang="en"
                      autoCapitalize="none"
                      value={word}
                      onChange={(event) =>
                        set(
                          section.key,
                          (value as string[]).map((item, at) =>
                            at === index ? event.target.value : item,
                          ),
                        )
                      }
                    />
                  </Field>
                ))}
              </div>
            ) : (
              <Lines
                section={section}
                lines={value as Line[]}
                start={start}
                onChange={(lines) => set(section.key, lines)}
                locale={locale}
                c={c}
              />
            )}
          </>
        )}
      </section>
    )
  })
}

/** One line of the form is open at a time, so that a phone shows it whole. */
function Lines({
  section,
  lines,
  start,
  onChange,
  locale,
  c,
}: {
  section: Rows
  lines: Line[]
  start: string
  onChange: (lines: Line[]) => void
  locale: string
  c: WeekCopy
}) {
  const [open, setOpen] = useState(-1)
  const isOpen = section.rows === 'open'
  return (
    <>
      {lines.length > 0 && (
        <List>
          {lines.map((line, index) => {
            const name = rowName(section, index, start, locale)
            const text = inShort(section, line, c)
            return (
              <Row
                key={index}
                title={isOpen ? text || c.write : name}
                note={isOpen ? undefined : text}
                label={`${section.title}, ${name}`}
                expanded={open === index}
                onClick={() => setOpen(open === index ? -1 : index)}
              >
                {open === index && (
                  <div className="space-y-4">
                    {section.fields.map((field) => (
                      <FormInput
                        key={field.key}
                        field={field}
                        value={line[field.key]!}
                        onChange={(value) =>
                          onChange(
                            lines.map((item, at) =>
                              at === index
                                ? { ...item, [field.key]: value }
                                : item,
                            ),
                          )
                        }
                      />
                    ))}
                    {isOpen && (
                      <Button
                        kind="softDanger"
                        aria-label={c.removeRow(name)}
                        onClick={() => {
                          setOpen(-1)
                          onChange(lines.filter((_, at) => at !== index))
                        }}
                      >
                        {c.removeLine}
                      </Button>
                    )}
                  </div>
                )}
              </Row>
            )
          })}
        </List>
      )}
      {isOpen && lines.length < section.most && (
        <Button
          kind="soft"
          icon="plus"
          aria-label={`${c.addRow}: ${section.title}`}
          onClick={() => {
            setOpen(lines.length)
            onChange([...lines, emptyLine(section.fields)])
          }}
        >
          {c.addRow}
        </Button>
      )}
    </>
  )
}

function FormInput({
  field,
  value,
  onChange,
}: {
  field: FormField
  value: Line[string]
  onChange: (value: Line[string]) => void
}) {
  if (field.kind === 'one')
    return (
      <Segmented
        label={field.label}
        options={field.options!.map(([code, text]) => ({ value: code, text }))}
        value={String(value ?? '')}
        onChange={onChange}
      />
    )
  if (field.kind === 'some') {
    const chosen = value as string[]
    return (
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">{field.label}</legend>
        <div className="flex flex-wrap gap-2">
          {field.options!.map(([code, text]) => {
            const on = chosen.includes(code)
            return (
              <button
                key={code}
                type="button"
                aria-pressed={on}
                className={`min-h-11 rounded-xl px-4 font-medium ${focusRing} ${on ? 'bg-action text-on-action' : 'bg-hover text-ink-soft hover:text-ink'}`}
                onClick={() =>
                  onChange(
                    on
                      ? chosen.filter((item) => item !== code)
                      : [...chosen, code],
                  )
                }
              >
                {text}
              </button>
            )
          })}
        </div>
      </fieldset>
    )
  }
  if (field.kind === 'minutes')
    return (
      <Field label={field.label}>
        <input
          className={`${fieldClass} max-w-32`}
          inputMode="numeric"
          maxLength={3}
          value={value === null ? '' : String(value)}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, '')
            onChange(digits ? Math.min(Number(digits), 960) : null)
          }}
        />
      </Field>
    )
  const Tag = field.kind === 'long' ? 'textarea' : 'input'
  return (
    <Field label={field.label}>
      <Tag
        className={fieldClass}
        maxLength={field.kind === 'long' ? 500 : field.key === 'day' ? 40 : 200}
        value={value as string}
        onChange={(event: { target: { value: string } }) =>
          onChange(event.target.value)
        }
      />
    </Field>
  )
}
