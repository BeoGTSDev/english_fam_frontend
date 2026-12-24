import { useState } from 'react'
import { languageOf } from '../../../shared/i18n/language'
import { List, Row } from '../../../shared/ui/List'
import { Badge, Button, Card } from '../../../shared/ui/ui'
import { dayFormat, type ProgressCopy } from '../progress.copy'
import type { Results } from '../progress.types'

const few = 4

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
  const [all, setAll] = useState(false)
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
      <h3 className="text-lg font-semibold">{g.results}</h3>
      {tests.length === 0 ? (
        <Card className="p-4">
          <p className="text-ink-soft">{g.noResults}</p>
        </Card>
      ) : (
        <List>
          {(all ? tests : tests.slice(0, few)).map((test) => (
            <Row
              key={test.key}
              title={test.title}
              note={`${day(test.at)} · ${test.text}`}
              end={
                test.badge !== null && (
                  <Badge tone={test.badge ? 'success' : 'warning'}>
                    {test.badge ? g.passed : g.notPassed}
                  </Badge>
                )
              }
            />
          ))}
        </List>
      )}
      {!all && tests.length > few && (
        <Button kind="soft" onClick={() => setAll(true)}>
          {c.more(tests.length - few)}
        </Button>
      )}
    </section>
  )
}
