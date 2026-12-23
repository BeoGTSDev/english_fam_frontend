import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { Icon } from '../../../shared/ui/Icon'
import {
  Badge,
  Card,
  focusRing,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { createProgressApi } from '../api/progress-api'
import { AbilitySection } from '../components/AbilitySection'
import { ActivityCard } from '../components/ActivityCard'
import { CoverageSection } from '../components/CoverageSection'
import { SkillsSection } from '../components/SkillsSection'
import { StatRow } from '../components/StatRow'
import { dayFormat, progressCopy } from '../progress.copy'

export function GuardianStudentPage({
  request,
  locale,
  param,
}: {
  request: AuthorizedApiRequest
  locale: string
  param: string
}) {
  const c = progressCopy(locale)
  const g = c.guardian
  const language = languageOf(locale)
  const day = dayFormat(locale)
  const all = useLoad(
    param,
    useCallback(
      async (signal: AbortSignal) => {
        const api = createProgressApi(
          request,
          signal,
          `guardian/students/${encodeURIComponent(param)}`,
        )
        const [overview, alerts, results, progress, ability, coverage] =
          await Promise.all([
            api.overview(),
            api.alerts(),
            api.results(),
            api.progress(),
            api.ability(),
            api.coverage(),
          ])
        return { overview, alerts, results, progress, ability, coverage }
      },
      [request, param],
    ),
  )
  const back = (
    <a
      href="#/students"
      className={`inline-flex min-h-11 items-center gap-1 rounded-lg font-semibold text-action hover:underline ${focusRing}`}
    >
      <Icon name="back" />
      {g.back}
    </a>
  )
  if (!all.value)
    return (
      <div className="space-y-4">
        {back}
        {all.failed ? (
          <LoadFailed message={c.failed} retry={c.retry} onRetry={all.reload} />
        ) : (
          <Loading label={c.loading} />
        )}
      </div>
    )
  const { overview, alerts, results, progress, ability, coverage } = all.value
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
    <div className="space-y-8">
      <div>
        {back}
        <PageHeader
          title={overview.name}
          intro={`${overview.grade ? c.grade(overview.grade) : g.noGrade} · ${g.steps[overview.nextStep]}`}
        />
      </div>
      <section className="space-y-3">
        <h3 className="text-xl font-semibold">{g.alerts}</h3>
        {alerts.length === 0 ? (
          <Card className="flex items-center gap-3">
            <Icon name="check" className="size-6 text-success" />
            <p>{g.noAlerts}</p>
          </Card>
        ) : (
          <ul className="space-y-3">
            {alerts.map((alert) => (
              <li
                key={alert.code}
                className={`flex items-start gap-3 rounded-2xl p-4 ${alert.warning ? 'bg-amber-50' : 'bg-brand-subtle'}`}
              >
                <Icon
                  name="alert"
                  className={`mt-0.5 size-5 ${alert.warning ? 'text-warning' : 'text-action'}`}
                />
                <p>
                  {g.alert[alert.code](alert.days ?? alert.count ?? 0)}
                  {alert.skills.length > 0 &&
                    ` ${alert.skills.map((skill) => skill[language]).join(', ')}.`}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <ActivityCard activity={progress.activity} locale={locale} c={c} />
      <StatRow
        lessons={overview.lessons.completed}
        mastered={overview.mastery.mastered}
        learning={overview.mastery.learning}
        review={overview.mastery.needsReview}
        c={c}
      />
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
      <SkillsSection progress={progress} language={language} c={c} />
      <AbilitySection ability={ability} c={c} />
      <CoverageSection coverage={coverage} language={language} c={c} />
    </div>
  )
}
