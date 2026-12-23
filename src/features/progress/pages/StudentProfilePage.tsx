import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import {
  Avatar,
  Card,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { createProgressApi } from '../api/progress-api'
import { AbilitySection } from '../components/AbilitySection'
import { StatRow } from '../components/StatRow'
import { progressCopy } from '../progress.copy'

export function StudentProfilePage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = progressCopy(locale)
  const all = useLoad(
    'profile',
    useCallback(
      async (signal: AbortSignal) => {
        const api = createProgressApi(request, signal)
        const [overview, ability] = await Promise.all([
          api.home(),
          api.ability(),
        ])
        return { overview, ability }
      },
      [request],
    ),
  )
  if (!all.value)
    return (
      <div className="space-y-8">
        <PageHeader title={c.profile.title} intro={c.profile.intro} />
        {all.failed ? (
          <LoadFailed message={c.failed} retry={c.retry} onRetry={all.reload} />
        ) : (
          <Loading label={c.loading} />
        )}
      </div>
    )
  const { overview, ability } = all.value
  return (
    <div className="space-y-8">
      <PageHeader title={c.profile.title} intro={c.profile.intro} />
      <Card className="flex items-center gap-4">
        <Avatar name={overview.name} />
        <div className="min-w-0">
          <p className="text-xl font-bold break-words">{overview.name}</p>
          <p className="text-ink-soft">
            {overview.grade ? c.grade(overview.grade) : c.guardian.noGrade}
          </p>
        </div>
      </Card>
      <StatRow
        lessons={overview.lessons.completed}
        mastered={overview.mastery.mastered}
        learning={overview.mastery.learning}
        review={overview.mastery.needsReview}
        c={c}
      />
      <AbilitySection ability={ability} c={c} />
      <p className="text-sm text-ink-soft">{c.profile.change}</p>
    </div>
  )
}
