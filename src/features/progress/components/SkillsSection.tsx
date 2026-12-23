import type { AppLanguage } from '../../../shared/i18n/language'
import { Badge, Card, type Tone } from '../../../shared/ui/ui'
import type { ProgressCopy } from '../progress.copy'
import {
  masteryStates,
  type MasteryState,
  type Progress,
} from '../progress.types'

const tone: Record<MasteryState, Tone> = {
  MASTERED: 'success',
  LEARNING: 'info',
  NEEDS_REVIEW: 'warning',
  NOT_LEARNED: 'neutral',
}
const bar: Record<MasteryState, string> = {
  MASTERED: 'bg-success',
  LEARNING: 'bg-action',
  NEEDS_REVIEW: 'bg-amber-500',
  NOT_LEARNED: 'bg-slate-200',
}

/** One card for each area: the numbers are always written next to the bar. */
export function SkillsSection({
  progress,
  language,
  c,
}: {
  progress: Progress
  language: AppLanguage
  c: ProgressCopy
}) {
  const open = (domain: Progress['domains'][number]) =>
    domain.withLesson > 0 ||
    progress.skills.some((skill) => skill.domain === domain.domain)
  const later = progress.domains
    .filter((domain) => !open(domain))
    .map((domain) => c.areas[domain.domain] ?? domain.domain)
  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-xl font-semibold">{c.skillsTitle}</h3>
        <p className="mt-1 text-ink-soft">{c.skillsIntro}</p>
      </div>
      {progress.skills.length === 0 && (
        <p className="text-ink-soft">{c.noSkills}</p>
      )}
      <ul className="grid gap-4 md:grid-cols-2">
        {progress.domains.filter(open).map((domain) => (
          <li key={domain.domain}>
            <Card className="h-full">
              <h4 className="font-semibold">
                {c.areas[domain.domain] ?? domain.domain}
              </h4>
              <div
                aria-hidden="true"
                className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-full"
              >
                {masteryStates.map((state) =>
                  domain.counts[state] ? (
                    <span
                      key={state}
                      className={bar[state]}
                      style={{ flexGrow: domain.counts[state] }}
                    />
                  ) : null,
                )}
              </div>
              <ul className="mt-3 flex flex-wrap gap-2">
                {masteryStates.map((state) =>
                  domain.counts[state] ? (
                    <li key={state}>
                      <Badge tone={tone[state]}>
                        {c.states[state]}: {domain.counts[state]}
                      </Badge>
                    </li>
                  ) : null,
                )}
              </ul>
              <ul className="mt-4 divide-y divide-line-soft empty:hidden">
                {progress.skills
                  .filter((skill) => skill.domain === domain.domain)
                  .map((skill) => (
                    <li key={skill.id} className="py-3 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-medium">{skill.name[language]}</p>
                        <Badge tone={tone[skill.state]}>
                          {c.states[skill.state]}
                        </Badge>
                      </div>
                      {skill.accuracy !== null && (
                        <p className="mt-1 text-sm text-ink-soft">
                          {c.accuracy(
                            Math.round(skill.accuracy * 100),
                            skill.observations,
                          )}
                        </p>
                      )}
                    </li>
                  ))}
              </ul>
            </Card>
          </li>
        ))}
      </ul>
      {later.length > 0 && (
        <p className="text-sm text-ink-soft">{c.soonAreas(later.join(', '))}</p>
      )}
    </section>
  )
}
