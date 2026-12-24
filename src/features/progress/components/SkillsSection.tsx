import type { AppLanguage } from '../../../shared/i18n/language'
import { Icon } from '../../../shared/ui/Icon'
import { Badge, focusRing, type Tone } from '../../../shared/ui/ui'
import type { ProgressCopy } from '../progress.copy'
import {
  masteryStates,
  type MasteryState,
  type Progress,
} from '../progress.types'
import { Fold } from './Fold'

const tone: Record<MasteryState, Tone> = {
  MASTERED: 'success',
  LEARNING: 'neutral',
  NEEDS_REVIEW: 'warning',
  NOT_LEARNED: 'neutral',
}
const bar: Record<MasteryState, string> = {
  MASTERED: 'bg-success',
  LEARNING: 'bg-action/50',
  NEEDS_REVIEW: 'bg-warning',
  NOT_LEARNED: 'bg-track',
}

/** One card for each area: the numbers are always written next to the bar. */
export function SkillsSection({
  progress,
  folded = false,
  language,
  c,
}: {
  progress: Progress
  /** Only the numbers at first. */
  folded?: boolean
  language: AppLanguage
  c: ProgressCopy
}) {
  const open = (domain: Progress['domains'][number]) =>
    domain.withLesson > 0 ||
    progress.skills.some((skill) => skill.domain === domain.domain)
  const later = progress.domains
    .filter((domain) => !open(domain))
    .map((domain) => c.areas[domain.domain] ?? domain.domain)
  const count = (state: MasteryState) =>
    progress.domains.reduce((sum, item) => sum + item.counts[state], 0)
  const content = (
    <>
      {progress.skills.length === 0 && (
        <p className="text-ink-soft">{c.noSkills}</p>
      )}
      <ul className="divide-y divide-line-soft overflow-hidden rounded-2xl border border-line-soft bg-surface shadow-card">
        {progress.domains.filter(open).map((domain) => {
          const skills = progress.skills.filter(
            (skill) => skill.domain === domain.domain,
          )
          const head = (
            <>
              <div className="sm:flex sm:items-baseline sm:justify-between sm:gap-3">
                <h4 className="font-semibold">
                  {c.areas[domain.domain] ?? domain.domain}
                </h4>
                <p className="text-sm text-ink-soft">
                  {masteryStates
                    .filter((state) => domain.counts[state])
                    .map((state) => (
                      <span key={state} className="mr-3 whitespace-nowrap">
                        <span
                          aria-hidden="true"
                          className={`mr-1.5 inline-block size-2 rounded-full ${bar[state]}`}
                        />
                        {c.states[state]}: {domain.counts[state]}
                      </span>
                    ))}
                </p>
              </div>
              <div
                aria-hidden="true"
                className="mt-2 flex h-2 gap-0.5 overflow-hidden rounded-full"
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
            </>
          )
          return (
            <li key={domain.domain}>
              {skills.length === 0 ? (
                <div className="py-3 pr-12 pl-4">{head}</div>
              ) : (
                <details className="group">
                  <summary
                    className={`flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-hover ${focusRing} focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden`}
                  >
                    <div className="min-w-0 grow">{head}</div>
                    <Icon
                      name="down"
                      className="size-5 shrink-0 text-ink-soft transition-transform group-open:rotate-180"
                    />
                  </summary>
                  <ul className="divide-y divide-line-soft px-4 pb-2">
                    {skills.map((skill) => (
                      <li
                        key={skill.id}
                        className="flex items-center justify-between gap-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="font-medium">{skill.name[language]}</p>
                          {skill.accuracy !== null && (
                            <p className="text-sm text-ink-soft">
                              {c.accuracy(
                                Math.round(skill.accuracy * 100),
                                skill.observations,
                              )}
                            </p>
                          )}
                        </div>
                        <Badge tone={tone[skill.state]}>
                          {c.states[skill.state]}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </li>
          )
        })}
      </ul>
      {later.length > 0 && (
        <p className="text-sm text-ink-soft">{c.soonAreas(later.join(', '))}</p>
      )}
    </>
  )
  return folded ? (
    <Fold
      title={c.skillsTitle}
      note={(['MASTERED', 'LEARNING', 'NEEDS_REVIEW'] as const)
        .map((state) => `${c.states[state]}: ${count(state)}`)
        .join(' · ')}
    >
      {content}
    </Fold>
  ) : (
    <section className="space-y-3">
      <h3 className="text-lg font-semibold">{c.skillsTitle}</h3>
      {content}
    </section>
  )
}
