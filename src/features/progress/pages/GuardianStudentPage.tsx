import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { gradeName } from '../../../shared/i18n/school-grade'
import { Icon } from '../../../shared/ui/Icon'
import { FirstFew, List, Row } from '../../../shared/ui/List'
import {
  BackLink,
  Card,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { createProgressApi } from '../api/progress-api'
import { AbilitySection } from '../components/AbilitySection'
import { BadgesSection } from '../components/BadgesSection'
import { CoverageSection } from '../components/CoverageSection'
import { HomeworkSection } from '../components/HomeworkSection'
import { ResultsSection } from '../components/ResultsSection'
import { SkillsSection } from '../components/SkillsSection'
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
  const back = <BackLink href="#/students" text={g.back} />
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
  /** Only the last try of each quiz counts, for a week. */
  const lastTries = new Map(
    [...results.quizzes]
      .sort((a, b) => a.at.localeCompare(b.at))
      .map((quiz) => [quiz.title.en, quiz]),
  )
  const failed = [...lastTries.values()]
    .filter(
      (quiz) => !quiz.passed && Date.parse(quiz.at) > Date.now() - 7 * 864e5,
    )
    .map((quiz) => quiz.title[language])
  const notes = [
    ...alerts.map((alert) => ({
      warning: alert.warning,
      text: `${g.alert[alert.code](alert.days ?? alert.count ?? 0)}${alert.skills.length ? ` ${g.some(alert.skills.map((skill) => skill[language]))}.` : ''}`,
    })),
    ...(failed.length
      ? [
          {
            warning: true,
            text: `${g.failedTests(failed.length)} ${g.some(failed)}`,
          },
        ]
      : []),
  ]
  return (
    <div className="space-y-6">
      <div>
        {back}
        <PageHeader
          title={overview.name}
          intro={`${overview.grade ? gradeName(overview.grade, language) : g.noGrade} · ${g.steps[overview.nextStep]}`}
        />
      </div>
      <List>
        <Row
          href={`#/week/${encodeURIComponent(param)}`}
          lead={<Icon name="calendar" className="size-5 text-action" />}
          title={g.week}
        />
      </List>
      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr] lg:gap-8">
        <div className="min-w-0 space-y-6">
          <section className="space-y-3">
            <h3 className="text-lg font-semibold">{g.alerts}</h3>
            {notes.length === 0 ? (
              <Card className="flex items-center gap-3">
                <Icon name="check" className="size-6 text-success" />
                <p>{g.noAlerts}</p>
              </Card>
            ) : (
              <FirstFew items={notes} few={3} more={c.more}>
                {(shown) => (
                  <List>
                    {shown.map((note) => (
                      <Row
                        key={note.text}
                        lead={
                          <Icon
                            name="alert"
                            className={`size-5 shrink-0 ${note.warning ? 'text-warning' : 'text-action'}`}
                          />
                        }
                        title={note.text}
                      />
                    ))}
                  </List>
                )}
              </FirstFew>
            )}
          </section>
          <HomeworkSection
            request={request}
            student={overview}
            locale={locale}
            c={c}
          />
          <WeekSection weeks={weeks} locale={locale} c={c} />
        </div>
        <div className="min-w-0 space-y-6">
          <ResultsSection results={results} locale={locale} c={c} />
          <BadgesSection badges={progress.rewards.badges} earnedOnly c={c} />
          <AbilitySection ability={ability} c={c} />
          <SkillsSection folded progress={progress} language={language} c={c} />
          <CoverageSection coverage={coverage} language={language} c={c} />
        </div>
      </div>
    </div>
  )
}
