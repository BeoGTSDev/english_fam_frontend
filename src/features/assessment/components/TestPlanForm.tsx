import { useCallback, useId, useMemo, useState } from 'react'
import {
  dayOf,
  familyTimeZone,
  languageOf,
} from '../../../shared/i18n/language'
import { gradeName, type SchoolGrade } from '../../../shared/i18n/school-grade'
import { useLoad } from '../../../shared/hooks/useLoad'
import { DateField } from '../../../shared/ui/DateField'
import { Dialog } from '../../../shared/ui/Dialog'
import { CheckRow, List } from '../../../shared/ui/List'
import { Segmented } from '../../../shared/ui/Segmented'
import { Select } from '../../../shared/ui/Select'
import {
  Alert,
  Button,
  Field,
  fieldClass,
  LoadFailed,
  Loading,
} from '../../../shared/ui/ui'
import type {
  Candidate,
  FormRules,
  SessionDetail,
  TestAdminApi,
  TestPlan,
} from '../api/test-admin-api'
import type { TestAdminCopy } from '../test-admin.copy'

const mixes = { easy: [40, 10], even: [25, 25], hard: [10, 40] } as const
type Mix = keyof typeof mixes
const mixOf = (rules: FormRules): Mix =>
  rules.easier > rules.harder
    ? 'easy'
    : rules.easier < rules.harder
      ? 'hard'
      : 'even'
const quarters = Array.from(
  { length: 96 },
  (_, n) =>
    `${String(Math.floor(n / 4)).padStart(2, '0')}:${String((n % 4) * 15).padStart(2, '0')}`,
)
const clock = (value: string) =>
  new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: familyTimeZone,
  }).format(new Date(value))
const minutesBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / 60_000)

/** Plans a session, changes a draft, or starts from an earlier one. */
export function TestPlanForm({
  api,
  from,
  id,
  timesOnly = false,
  busy,
  error,
  c,
  skills,
  locale,
  onSave,
  onClose,
}: {
  api: TestAdminApi
  /** Its settings are filled in. */
  from: SessionDetail | null
  /** The draft that is changed; null plans a new one. */
  id: string | null
  /** The form is locked, so what it was made from stays. */
  timesOnly?: boolean
  busy: boolean
  error: string
  c: TestAdminCopy
  skills: Record<string, string>
  locale: string
  onSave: (plan: TestPlan) => void
  onClose: () => void
}) {
  const p = c.plan
  const language = languageOf(locale)
  const formId = useId()
  const old = from?.form_rules
  const [name, setName] = useState(from?.name ?? '')
  const [date, setDate] = useState<string | null>(
    id && from ? dayOf(from.opens_at) : '',
  )
  const [time, setTime] = useState(from ? clock(from.opens_at) : '08:00')
  const [entry, setEntry] = useState(
    from ? minutesBetween(from.opens_at, from.last_entry_at) : 15,
  )
  const [length, setLength] = useState(from?.duration_minutes ?? 75)
  const [rejoin, setRejoin] = useState(from?.rejoin_minutes ?? 10)
  const [kind, setKind] = useState<FormRules['kind']>(old?.kind ?? 'GRADE')
  const [each, setEach] = useState(
    old ? Math.max(...Object.values(old.counts)) : 8,
  )
  const [chosenSkills, setSkills] = useState(
    () => new Set(old ? Object.keys(old.counts) : Object.keys(skills)),
  )
  const [mix, setMix] = useState<Mix>(old ? mixOf(old) : 'even')
  const [skipMet, setSkipMet] = useState(old?.skip_met ?? true)
  const [long, setLong] = useState(old?.long ?? true)
  const [students, setStudents] = useState(
    () => new Set(id && from ? from.students.map((s) => s.student_id) : []),
  )
  const [search, setSearch] = useState('')
  const people = useLoad(
    `candidates:${id}`,
    useCallback(() => api.candidates(id), [api, id]),
  )
  const about = useCallback(
    (person: Candidate) =>
      [
        person.grade && gradeName(person.grade as SchoolGrade, language),
        person.household,
      ]
        .filter(Boolean)
        .join(' · '),
    [language],
  )
  const shown = useMemo(() => {
    const wanted = search.trim().toLocaleLowerCase(locale)
    return (people.value ?? []).filter((person) =>
      `${person.name} ${about(person)}`
        .toLocaleLowerCase(locale)
        .includes(wanted),
    )
  }, [about, locale, people.value, search])
  const free = shown.filter((person) => !person.planned)
  const toggle = (set: Set<string>, keys: string[], on: boolean) => {
    const next = new Set(set)
    for (const key of keys)
      if (on) next.add(key)
      else next.delete(key)
    return next
  }
  const pick = (
    label: string,
    value: number,
    all: number[],
    text: (n: number) => string,
    change: (n: number) => void,
  ) => (
    <Select
      label={label}
      value={String(value)}
      options={[...new Set([...all, value])]
        .sort((a, b) => a - b)
        .map((n) => ({ value: String(n), text: text(n) }))}
      onChange={(next) => change(Number(next))}
    />
  )
  const isComplete =
    name.trim() &&
    date &&
    students.size > 0 &&
    (kind === 'IELTS' || chosenSkills.size > 0)
  const save = () => {
    const opens = Date.parse(`${date}T${time}:00+07:00`)
    onSave({
      name: name.trim(),
      opens_at: new Date(opens).toISOString(),
      last_entry_at: new Date(opens + entry * 60_000).toISOString(),
      duration_minutes: length,
      rejoin_minutes: rejoin,
      form_rules:
        timesOnly && old
          ? old
          : {
              kind,
              counts: Object.fromEntries(
                (kind === 'IELTS'
                  ? Object.keys(skills)
                  : [...chosenSkills]
                ).map((s) => [s, each]),
              ),
              easier: mixes[mix][0],
              harder: mixes[mix][1],
              per_topic: old?.per_topic ?? 2,
              skip_met: skipMet,
              long,
            },
      student_ids: [...students],
    })
  }
  return (
    <Dialog
      wide
      title={timesOnly ? c.move : id ? p.change : p.new}
      closeLabel={p.close}
      onClose={onClose}
      footer={
        <Button type="submit" form={formId} disabled={busy || !isComplete}>
          {p.save}
        </Button>
      }
    >
      <form
        id={formId}
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          if (isComplete) save()
        }}
      >
        {error && <Alert tone="danger">{error}</Alert>}
        <Field label={p.name}>
          <input
            className={fieldClass}
            required
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        <DateField
          label={p.opens}
          parts={p.date}
          value={date ?? ''}
          onChange={setDate}
        >
          <Select
            label={p.time}
            hideLabel
            value={time}
            options={[...new Set([...quarters, time])]
              .sort()
              .map((value) => ({ value, text: value }))}
            onChange={setTime}
          />
        </DateField>
        <div className="grid gap-4 sm:grid-cols-3">
          {pick(p.entry, entry, [15, 30, 60, 120], p.after, setEntry)}
          {pick(
            p.length,
            length,
            [45, 60, 75, 90, 120, 170],
            p.minutes,
            setLength,
          )}
          {pick(p.rejoin, rejoin, [5, 10, 15, 30], p.within, setRejoin)}
        </div>
        {!timesOnly && (
          <>
            <Segmented
              label={p.kind}
              value={kind}
              options={(['GRADE', 'GENERAL', 'IELTS'] as const).map(
                (value) => ({
                  value,
                  text: p.kinds[value],
                }),
              )}
              onChange={(value) => {
                setKind(value)
                setEach(value === 'GRADE' ? 8 : 12)
                // A whole set needs almost three hours.
                setLength(value === 'IELTS' ? 170 : 75)
              }}
            />
            {kind !== 'IELTS' && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  {pick(p.each, each, [4, 6, 8, 10, 12], String, setEach)}
                  <Segmented
                    label={p.mix}
                    value={mix}
                    options={(['easy', 'even', 'hard'] as const).map(
                      (value) => ({
                        value,
                        text: p.mixes[value],
                      }),
                    )}
                    onChange={setMix}
                  />
                </div>
                <fieldset>
                  <legend className="mb-1.5 text-sm font-semibold">
                    {p.skills}
                  </legend>
                  <div className="flex flex-wrap gap-x-5 gap-y-1">
                    {Object.entries(skills).map(([key, text]) => (
                      <label
                        key={key}
                        className="flex min-h-11 cursor-pointer items-center gap-2"
                      >
                        <input
                          type="checkbox"
                          className="tick"
                          checked={chosenSkills.has(key)}
                          onChange={(event) =>
                            setSkills(
                              toggle(chosenSkills, [key], event.target.checked),
                            )
                          }
                        />
                        {text}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </>
            )}
            <List>
              <CheckRow title={p.met} checked={skipMet} onChange={setSkipMet} />
              {kind !== 'IELTS' && (
                <CheckRow title={p.long} checked={long} onChange={setLong} />
              )}
            </List>
            <section className="space-y-3" aria-label={p.students}>
              <h4 className="font-bold">
                {p.students} ({students.size})
              </h4>
              {people.value ? (
                people.value.length ? (
                  <>
                    <Field label={p.find} hideLabel>
                      <input
                        type="search"
                        className={fieldClass}
                        placeholder={p.find}
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                      />
                    </Field>
                    <List>
                      {free.length > 1 && (
                        <CheckRow
                          title={p.all}
                          checked={free.every((person) =>
                            students.has(person.id),
                          )}
                          onChange={(on) =>
                            setStudents(
                              toggle(
                                students,
                                free.map((person) => person.id),
                                on,
                              ),
                            )
                          }
                        />
                      )}
                      {shown.map((person) => (
                        <CheckRow
                          key={person.id}
                          title={person.name}
                          note={person.planned ? p.planned : about(person)}
                          disabled={person.planned}
                          checked={students.has(person.id)}
                          onChange={(on) =>
                            setStudents(toggle(students, [person.id], on))
                          }
                        />
                      ))}
                    </List>
                  </>
                ) : (
                  <p className="text-ink-soft">{p.nobody}</p>
                )
              ) : people.failed ? (
                <LoadFailed
                  message={c.failed}
                  retry={c.retry}
                  onRetry={people.reload}
                />
              ) : (
                <Loading label={c.loading} />
              )}
            </section>
          </>
        )}
      </form>
    </Dialog>
  )
}
