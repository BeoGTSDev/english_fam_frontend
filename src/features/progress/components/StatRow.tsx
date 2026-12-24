import { Stats } from '../../../shared/ui/Stats'
import type { ProgressCopy } from '../progress.copy'

export function StatRow({
  lessons,
  mastered,
  learning,
  review,
  c,
}: {
  lessons: number
  mastered: number
  learning: number
  review: number
  c: ProgressCopy
}) {
  return (
    <Stats
      items={[
        [c.stats.lessons, lessons],
        [c.stats.mastered, mastered],
        [c.stats.learning, learning],
        [c.stats.review, review],
      ]}
    />
  )
}
