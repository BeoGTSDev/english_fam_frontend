import { List, Row } from '../../../shared/ui/List'
import { Card } from '../../../shared/ui/ui'
import type { ProgressCopy } from '../progress.copy'
import type { Ability } from '../progress.types'

export function AbilitySection({
  ability,
  c,
}: {
  ability: Ability
  c: ProgressCopy
}) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h3 className="text-lg font-semibold">{c.abilityTitle}</h3>
        <p className="text-sm text-ink-soft">{c.abilityIntro}</p>
      </div>
      {ability.state === 'VERIFIED' ? (
        <List>
          {ability.domains.map((domain) => (
            <Row
              key={domain.domain}
              title={c.areas[domain.domain] ?? domain.domain}
              note={c.confidence[domain.confidence]}
              end={
                <span className="shrink-0 font-bold">
                  {domain.band ?? c.noBand}
                </span>
              }
            />
          ))}
        </List>
      ) : (
        <Card className="p-4">
          <p>{c.ability[ability.state]}</p>
        </Card>
      )}
    </section>
  )
}
