import { languageOf } from '../../../shared/i18n/language'
import { Badge, Card } from '../../../shared/ui/ui'
import { dayFormat, type ProgressCopy } from '../progress.copy'
import type { Results } from '../progress.types'

export function ResultsSection({
  results,
  locale,
  c,
}: {
  results: Results
  locale: string
  c: ProgressCopy
}) {
  const g = c.guardian
  const language = languageOf(locale)
  const day = dayFormat(locale)
  const tests = [
    ...results.placements.map((item) => ({
      key: item.startedAt,
      at: item.startedAt,
      title: g.placement,
      text: g.status[item.status],
      badge: null,
    })),
    ...results.quizzes.map((item) => ({
      key: item.at,
      at: item.at,
      title: `${g[item.kind]}: ${item.title[language]}`,
      text: g.score(item.correct, item.total),
      badge: item.passed,
    })),
  ].sort((a, b) => b.at.localeCompare(a.at))
  return (
    <section className="space-y-3">
      <h3 className="text-xl font-semibold">{g.results}</h3>
      <Card>
        {tests.length === 0 ? (
          <p className="text-ink-soft">{g.noResults}</p>
        ) : (
          <ul className="divide-y divide-line-soft">
            {tests.map((test) => (
              <li
                key={test.key}
                className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 basis-60 grow">
                  <p className="font-medium">{test.title}</p>
                  <p className="text-sm text-ink-soft">
                    {day(test.at)} · {test.text}
                  </p>
                </div>
                {test.badge !== null && (
                  <Badge tone={test.badge ? 'success' : 'warning'}>
                    {test.badge ? g.passed : g.notPassed}
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </section>
  )
}
