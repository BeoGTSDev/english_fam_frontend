import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { LoadFailed, Loading, PageHeader } from '../../../shared/ui/ui'
import { createProgressApi } from '../api/progress-api'
import { AbilitySection } from '../components/AbilitySection'
import { ActivityCard } from '../components/ActivityCard'
import { BadgesSection } from '../components/BadgesSection'
import { CoverageSection } from '../components/CoverageSection'
import { ResultsSection } from '../components/ResultsSection'
import { SkillsSection } from '../components/SkillsSection'
import { progressCopy } from '../progress.copy'

export function StudentProgressPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = progressCopy(locale)
  const language = languageOf(locale)
  const all = useLoad(
    'progress',
    useCallback(
      async (signal: AbortSignal) => {
        const api = createProgressApi(request, signal)
        const [progress, ability, coverage, results] = await Promise.all([
          api.progress(),
          api.ability(),
          api.coverage(),
          api.results(),
        ])
        return { progress, ability, coverage, results }
      },
      [request],
    ),
  )
  return (
    <div className="space-y-6">
      <PageHeader title={c.title} />
      {all.value ? (
        <>
          <ActivityCard
            activity={all.value.progress.activity}
            stars={all.value.progress.rewards.stars}
            locale={locale}
            c={c}
          />
          <BadgesSection badges={all.value.progress.rewards.badges} c={c} />
          <SkillsSection
            progress={all.value.progress}
            language={language}
            c={c}
          />
          <ResultsSection results={all.value.results} locale={locale} c={c} />
          <AbilitySection ability={all.value.ability} c={c} />
          <CoverageSection
            coverage={all.value.coverage}
            language={language}
            c={c}
          />
        </>
      ) : all.failed ? (
        <LoadFailed message={c.failed} retry={c.retry} onRetry={all.reload} />
      ) : (
        <Loading label={c.loading} />
      )}
    </div>
  )
}
