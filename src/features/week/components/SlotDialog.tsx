import { useState } from 'react'
import { useCommand } from '../../../shared/hooks/useCommand'
import { addDays, shortDate } from '../../../shared/i18n/week'
import { Confirm } from '../../../shared/ui/Confirm'
import { Dialog } from '../../../shared/ui/Dialog'
import { Segmented } from '../../../shared/ui/Segmented'
import { Select } from '../../../shared/ui/Select'
import {
  Alert,
  Button,
  Field,
  fieldClass,
  focusRing,
} from '../../../shared/ui/ui'
import type { SlotInput, WeekApi } from '../week-api'
import { weekProblem, type WeekCopy } from '../week.copy'

const minutesOf = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
const timeOf = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
/** Every quarter of an hour from 05:00 to 23:30, as the server allows. */
const times = Array.from({ length: 75 }, (_, index) => timeOf(300 + index * 15))
const options = times.map((time) => ({ value: time, text: time }))
const aMonday = '2026-12-21'

/** Adds an entry that comes back every week, or changes one from now on. */
export function SlotDialog({
  api,
  slot,
  onDone,
  onClose,
  locale,
  c,
}: {
  api: WeekApi
  /** Without an id it is a new one. */
  slot: SlotInput & { id?: string }
  /** With what was saved, or nothing when it was removed. */
  onDone: (saved?: SlotInput) => void
  onClose: () => void
  locale: string
  c: WeekCopy
}) {
  const [value, setValue] = useState<SlotInput>({
    kind: slot.kind,
    title: slot.title,
    days: slot.days,
    starts_at: slot.starts_at,
    ends_at: slot.ends_at,
  })
  const [problem, setProblem] = useState('')
  const [removing, setRemoving] = useState(false)
  const command = useCommand((error) => weekProblem(error, c))
  const change = (next: Partial<SlotInput>) => {
    setProblem('')
    setValue({ ...value, ...next })
  }
  const send = async (name: string, work: () => Promise<unknown>) => {
    if (await command.run(name, value, work, ''))
      onDone(name === 'save' ? value : undefined)
    else setRemoving(false)
  }
  const submit = () => {
    if (!value.days.length) return setProblem(c.noDays)
    if (value.ends_at <= value.starts_at) return setProblem(c.wrongTime)
    void send('save', () =>
      api.saveSlot(slot.id ?? null, {
        ...value,
        title: value.kind === 'STUDY' ? c.english : value.title.trim(),
      }),
    )
  }
  return (
    <Dialog
      title={slot.id ? c.editTitle : c.addTitle}
      closeLabel={c.close}
      onClose={onClose}
      short
      footer={
        removing ? (
          <Confirm
            danger
            question={c.removeText}
            yes={c.remove}
            no={c.cancel}
            busy={command.busy}
            onConfirm={() =>
              void send('remove', () => api.removeSlot(slot.id!))
            }
            onCancel={() => setRemoving(false)}
          />
        ) : (
          <Button
            type="submit"
            form="slot"
            className="w-full"
            disabled={command.busy}
          >
            {c.save}
          </Button>
        )
      }
    >
      <form
        id="slot"
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        {(problem || command.error) && (
          <Alert tone="danger">{problem || command.error}</Alert>
        )}
        <Segmented
          label={c.kind}
          options={[
            { value: 'STUDY', text: c.english },
            { value: 'BUSY', text: c.BUSY },
          ]}
          value={value.kind}
          onChange={(kind) => change({ kind })}
        />
        {value.kind === 'BUSY' && (
          <Field label={c.name}>
            <input
              className={fieldClass}
              required
              pattern=".*\S.*"
              maxLength={60}
              placeholder={c.nameExample}
              value={value.title}
              onChange={(event) => change({ title: event.target.value })}
            />
          </Field>
        )}
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">{c.days}</legend>
          <div className="grid grid-cols-7 gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7].map((day) => {
              const date = addDays(aMonday, day - 1)
              const chosen = value.days.includes(day)
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={chosen}
                  aria-label={shortDate(locale, date, 'long').split(',')[0]}
                  className={`min-h-11 rounded-xl text-sm font-semibold ${focusRing} ${chosen ? 'bg-action text-on-action' : 'bg-hover text-ink-soft hover:text-ink'}`}
                  onClick={() =>
                    change({
                      days: chosen
                        ? value.days.filter((item) => item !== day)
                        : [...value.days, day],
                    })
                  }
                >
                  {shortDate(locale, date, 'narrow').split(',')[0]}
                </button>
              )
            })}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <Select
            label={c.from}
            options={options.slice(0, -1)}
            value={value.starts_at}
            onChange={(starts_at) => {
              // It keeps its length when it moves.
              const length =
                minutesOf(value.ends_at) - minutesOf(value.starts_at)
              const end = Math.min(minutesOf(starts_at) + length, 23.5 * 60)
              change({ starts_at, ends_at: timeOf(end) })
            }}
          />
          <Select
            label={c.to}
            options={options.filter((item) => item.value > value.starts_at)}
            value={value.ends_at}
            onChange={(ends_at) => change({ ends_at })}
          />
        </div>
        {slot.id && (
          <Button
            kind="softDanger"
            disabled={command.busy || removing}
            onClick={() => setRemoving(true)}
          >
            {c.remove}
          </Button>
        )}
      </form>
    </Dialog>
  )
}
