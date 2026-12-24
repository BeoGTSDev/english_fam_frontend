import { useState } from 'react'
import { languageOf } from '../../../shared/i18n/language'
import { Select } from '../../../shared/ui/Select'
import { Stats } from '../../../shared/ui/Stats'
import { Button, Card } from '../../../shared/ui/ui'
import type { ProgressCopy } from '../progress.copy'
import type { Both, Week } from '../progress.types'
import { DayStrip } from './DayStrip'

const few = 3

function Names({ names, c }: { names: string[]; c: ProgressCopy }) {
  const [all, setAll] = useState(false)
  return (
    <>
      <ul>
        {(all ? names : names.slice(0, few)).map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
      {!all && names.length > few && (
        <Button kind="soft" className="mt-1" onClick={() => setAll(true)}>
          {c.more(names.length - few)}
        </Button>
      )}
    </>
  )
}

/** What a parent wants to know about a week, the current one first. */
export function WeekSection({
  weeks,
  locale,
  c,
}: {
  weeks: Week[]
  locale: string
  c: ProgressCopy
}) {
  const w = c.weeks
  const language = languageOf(locale)
  const [index, setIndex] = useState(0)
  const week = weeks[index]
  if (!week) return null
  const format = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'numeric',
    timeZone: 'UTC',
  })
  const date = (day: string) => format.format(new Date(`${day}T00:00:00Z`))
  const lines: [string, Both[]][] = [
    [w.learned, week.lessons],
    [w.strong, week.strong],
    [w.practise, week.toPractise],
  ]
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{w.title}</h3>
        <div className="w-44">
          <Select
            hideLabel
            label={w.choose}
            options={weeks.map((item, position) => ({
              value: String(position),
              text:
                [w.current, w.last][position] ??
                `${date(item.startsOn)} – ${date(item.endsOn)}`,
            }))}
            value={String(index)}
            onChange={(value) => setIndex(Number(value))}
          />
        </div>
      </div>
      <Card className="space-y-4 p-4">
        <DayStrip days={week.days} names={w.dayNames} locale={locale} c={c} />
        {week.studyDays === 0 ? (
          <p className="text-ink-soft">{w.quiet}</p>
        ) : (
          <dl className="space-y-2">
            {lines.map(
              ([title, items]) =>
                items.length > 0 && (
                  <div key={title}>
                    <dt className="text-sm text-ink-soft">{title}</dt>
                    <dd className="font-medium">
                      <Names
                        key={week.startsOn}
                        names={items.map((item) => item[language])}
                        c={c}
                      />
                    </dd>
                  </div>
                ),
            )}
          </dl>
        )}
        {week.words > 0 && <p className="font-medium">{w.words(week.words)}</p>}
        {week.texts > 0 && <p className="font-medium">{w.texts(week.texts)}</p>}
      </Card>
      {week.studyDays > 0 && (
        <Stats
          items={[
            [w.days, `${week.studyDays}/7`],
            [w.stars, week.stars],
            [w.lessons, week.lessons.length],
            [w.answers, `${week.correct}/${week.answers}`],
          ]}
        />
      )}
    </section>
  )
}
