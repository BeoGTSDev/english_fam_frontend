import { useCallback, type ReactNode } from 'react'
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
import { progressCopy } from '../progress.copy'

export function StudentProfilePage({
  request,
  locale,
  children,
}: {
  request: AuthorizedApiRequest
  locale: string
  /** Shown between the name and the abilities. */
  children?: ReactNode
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
      <div className="space-y-5">
        <PageHeader title={c.profile.title} />
        {all.failed ? (
          <LoadFailed message={c.failed} retry={c.retry} onRetry={all.reload} />
        ) : (
          <Loading label={c.loading} />
        )}
      </div>
    )
  const { overview, ability } = all.value
  return (
    <div className="space-y-5">
      <PageHeader title={c.profile.title} />
      <Card className="flex items-center gap-4">
        <Avatar name={overview.name} />
        <div className="min-w-0">
          <p className="text-xl font-bold break-words">{overview.name}</p>
          <p className="text-ink-soft">
            {overview.grade ? c.grade(overview.grade) : c.guardian.noGrade}
          </p>
        </div>
      </Card>
      {children}
      <AbilitySection ability={ability} c={c} />
    </div>
  )
}
