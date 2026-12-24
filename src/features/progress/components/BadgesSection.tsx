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
      <Card className="@container">
        <ul className="grid grid-cols-3 gap-x-3 gap-y-4">
          {shown.map((badge) => (
            <li
              key={badge.code}
              className="flex flex-col items-center gap-1.5 text-center @xl:flex-row @xl:gap-3 @xl:text-left"
            >
              <span
                className={`grid size-12 shrink-0 place-items-center rounded-full ${badge.earned ? 'bg-linear-to-br from-action to-focus text-on-action' : 'bg-hover text-ink-soft'}`}
              >
                <Icon name={icons[badge.code]} className="size-6" />
              </span>
              <span
                className={`min-w-0 text-sm leading-tight ${badge.earned ? 'font-semibold' : 'text-ink-soft'}`}
              >
                {b.names[badge.code]}
                {badge.earned ? (
                  <span className="sr-only"> {b.earned}</span>
                ) : (
                  <span className="mt-0.5 block tabular-nums">
                    {badge.value}/{badge.target}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  )
}
