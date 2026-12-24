import { useState } from 'react'
import { languageOf } from '../../../shared/i18n/language'
import { FirstFew } from '../../../shared/ui/List'
import { Select } from '../../../shared/ui/Select'
import { Stats } from '../../../shared/ui/Stats'
import { Card } from '../../../shared/ui/ui'
import type { ProgressCopy } from '../progress.copy'
import type { Both, Week } from '../progress.types'
import { DayStrip } from './DayStrip'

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
      {week.studyDays > 0 && (
        <Stats
          items={[
            [w.days, `${week.studyDays}/7`],
            [w.answers, `${week.correct}/${week.answers}`],
            [w.words, week.words],
            [w.stars, week.stars],
          ]}
        />
      )}
      <Card className="space-y-4">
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
                      <FirstFew
                        key={week.startsOn}
                        items={items}
                        few={3}
                        more={c.more}
                      >
                        {(shown) => (
                          <ul>
                            {shown.map((item) => (
                              <li key={item.en}>{item[language]}</li>
                            ))}
                          </ul>
                        )}
                      </FirstFew>
                    </dd>
                  </div>
                ),
            )}
          </dl>
        )}
        {week.texts > 0 && <p className="font-medium">{w.texts(week.texts)}</p>}
      </Card>
    </section>
  )
}
