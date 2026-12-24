import { useState } from 'react'
import type { AppLanguage } from '../../../shared/i18n/language'
import { List, Row } from '../../../shared/ui/List'
import { Badge, type Tone } from '../../../shared/ui/ui'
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
  LEARNING: 'bg-action/65',
  NEEDS_REVIEW: 'bg-warning',
  NOT_LEARNED: 'bg-track',
}

/** One line for each area, with a bar in the colors that are explained above. */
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
  const [open, setOpen] = useState('')
  const skillsOf = (domain: string) =>
    progress.skills.filter((skill) => skill.domain === domain)
  const ready = (domain: Progress['domains'][number]) =>
    domain.withLesson > 0 || skillsOf(domain.domain).length > 0
  const later = progress.domains
    .filter((domain) => !ready(domain))
    .map((domain) => c.areas[domain.domain] ?? domain.domain)
  const all = (state: MasteryState) =>
    progress.domains.reduce((sum, item) => sum + item.counts[state], 0)
  const content = (
    <>
      {progress.skills.length === 0 && (
        <p className="text-ink-soft">{c.noSkills}</p>
      )}
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
        {masteryStates.filter(all).map((state) => (
          <span key={state} className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`size-2.5 rounded-full ${bar[state]}`}
            />
            {c.states[state]}: {all(state)}
          </span>
        ))}
      </p>
      <List>
        {progress.domains.filter(ready).map(({ domain, counts }) => {
          const skills = skillsOf(domain)
          const total = masteryStates.reduce(
            (sum, item) => sum + counts[item],
            0,
          )
          return (
            <Row
              key={domain}
              title={c.areas[domain] ?? domain}
              note={
                <span
                  aria-hidden="true"
                  className="my-1.5 flex h-2 gap-0.5 overflow-hidden rounded-full"
                >
                  {masteryStates.map(
                    (state) =>
                      counts[state] > 0 && (
                        <span
                          key={state}
                          className={bar[state]}
                          style={{ flexGrow: counts[state] }}
                        />
                      ),
                  )}
                </span>
              }
              end={
                <span
                  className={`w-16 shrink-0 text-right text-ink-soft tabular-nums ${skills.length ? '' : 'mr-8'}`}
                >
                  <span className="sr-only">{c.started}: </span>
                  {total - counts.NOT_LEARNED} / {total}
                </span>
              }
              {...(skills.length > 0 && {
                expanded: open === domain,
                onClick: () => setOpen(open === domain ? '' : domain),
              })}
            >
              {open === domain && (
                <List plain>
                  {skills.map((skill) => (
                    <Row
                      key={skill.id}
                      title={skill.name[language]}
                      note={
                        skill.accuracy !== null &&
                        c.accuracy(
                          Math.round(skill.accuracy * 100),
                          skill.observations,
                        )
                      }
                      end={
                        <Badge tone={tone[skill.state]}>
                          {c.states[skill.state]}
                        </Badge>
                      }
                    />
                  ))}
                </List>
              )}
            </Row>
          )
        })}
      </List>
      {later.length > 0 && (
        <p className="text-sm text-ink-soft">{c.soonAreas(later.join(', '))}</p>
      )}
    </>
  )
  return folded ? (
    <Fold
      title={c.skillsTitle}
      note={`${c.states.MASTERED}: ${all('MASTERED')} · ${c.states.NEEDS_REVIEW}: ${all('NEEDS_REVIEW')}`}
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
