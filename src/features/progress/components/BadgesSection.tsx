import { Icon, type IconName } from '../../../shared/ui/Icon'
import { Card } from '../../../shared/ui/ui'
import type { ProgressCopy } from '../progress.copy'
import type { BadgeCode, EarnedBadge } from '../progress.types'

const icons: Record<BadgeCode, IconName> = {
  FIRST_LESSON: 'book',
  STREAK_3: 'flame',
  FIRST_TEXT: 'pencil',
  WORDS_50: 'letters',
  STREAK_7: 'flame',
  LESSONS_10: 'book',
  STARS_10: 'star',
  CORRECT_100: 'check',
  WORDS_300: 'letters',
  STREAK_30: 'flame',
  STARS_50: 'star',
  CORRECT_500: 'check',
}

/** Badges that were earned, and for the student also the next ones. */
export function BadgesSection({
  badges,
  earnedOnly = false,
  c,
}: {
  badges: EarnedBadge[]
  earnedOnly?: boolean
  c: ProgressCopy
}) {
  const b = c.badges
  const earned = badges.filter((badge) => badge.earned)
  const next = badges.filter((badge) => !badge.earned)
  // Fills the last line of three on a phone.
  const shown = earnedOnly
    ? earned
    : [...earned, ...next.slice(0, 3 - (earned.length % 3))]
  if (!shown.length) return null
  return (
    <section className="space-y-3">
      <h3 className="text-lg font-semibold">{b.title}</h3>
      <Card className="p-4">
        <ul className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5">
          {shown.map((badge) => (
            <li
              key={badge.code}
              className="flex flex-col items-center text-center"
            >
              <span
                className={`grid size-12 place-items-center rounded-full ${badge.earned ? 'bg-linear-to-br from-action to-focus text-on-action' : 'bg-hover text-ink-soft'}`}
              >
                <Icon name={icons[badge.code]} className="size-6" />
              </span>
              <span
                className={`mt-1.5 text-sm leading-tight ${badge.earned ? 'font-semibold' : 'text-ink-soft'}`}
              >
                {b.names[badge.code]}
              </span>
              {badge.earned ? (
                <span className="sr-only">{b.earned}</span>
              ) : (
                <span className="text-sm text-ink-soft tabular-nums">
                  {badge.value}/{badge.target}
                </span>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </section>
  )
}
