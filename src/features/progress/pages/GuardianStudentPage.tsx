import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { Icon } from '../../../shared/ui/Icon'
import {
  Card,
  focusRing,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { createProgressApi } from '../api/progress-api'
import { AbilitySection } from '../components/AbilitySection'
import { BadgesSection } from '../components/BadgesSection'
import { CoverageSection } from '../components/CoverageSection'
import { ResultsSection } from '../components/ResultsSection'
import { SkillsSection } from '../components/SkillsSection'
import { StatRow } from '../components/StatRow'
import { WeekSection } from '../components/WeekSection'
import { progressCopy } from '../progress.copy'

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
  const all = useLoad(
    param,
    useCallback(
      async (signal: AbortSignal) => {
        const api = createProgressApi(
          request,
          signal,
          `guardian/students/${encodeURIComponent(param)}`,
        )
        const [overview, alerts, results, progress, ability, coverage, weeks] =
          await Promise.all([
            api.overview(),
            api.alerts(),
            api.results(),
            api.progress(),
            api.ability(),
            api.coverage(),
            api.weeks(),
          ])
        return { overview, alerts, results, progress, ability, coverage, weeks }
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
  const { overview, alerts, results, progress, ability, coverage, weeks } =
    all.value
  return (
    <div className="space-y-6">
      <div>
        {back}
        <PageHeader
          title={overview.name}
          intro={`${overview.grade ? c.grade(overview.grade) : g.noGrade} · ${g.steps[overview.nextStep]}`}
        />
      </div>
      <section className="space-y-3">
        <h3 className="text-lg font-semibold">{g.alerts}</h3>
        {alerts.length === 0 ? (
          <Card className="flex items-center gap-3 p-4">
            <Icon name="check" className="size-6 text-success" />
            <p>{g.noAlerts}</p>
          </Card>
        ) : (
          <ul className="space-y-2">
            {alerts.map((alert) => (
              <li
                key={alert.code}
                className={`flex items-start gap-3 rounded-2xl px-4 py-3 ${alert.warning ? 'bg-warning-soft' : 'bg-brand-subtle'}`}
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
      <WeekSection weeks={weeks} locale={locale} c={c} />
      <section className="space-y-3">
        <h3 className="text-lg font-semibold">{g.soFar}</h3>
        <StatRow
          lessons={overview.lessons.completed}
          mastered={overview.mastery.mastered}
          learning={overview.mastery.learning}
          review={overview.mastery.needsReview}
          c={c}
        />
      </section>
      <BadgesSection badges={progress.rewards.badges} earnedOnly c={c} />
      <ResultsSection results={results} locale={locale} c={c} />
      <SkillsSection progress={progress} language={language} c={c} />
      <AbilitySection ability={ability} c={c} />
      <CoverageSection coverage={coverage} language={language} c={c} />
    </div>
  )
}
