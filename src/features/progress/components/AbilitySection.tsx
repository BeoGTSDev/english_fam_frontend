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
    <section className="space-y-4">
      <div>
        <h3 className="text-xl font-semibold">{c.abilityTitle}</h3>
        <p className="mt-1 text-ink-soft">{c.abilityIntro}</p>
      </div>
      {ability.state === 'VERIFIED' ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ability.domains.map((domain) => (
            <li key={domain.domain}>
              <Card className="h-full">
                <h4 className="text-sm text-ink-soft">
                  {c.areas[domain.domain] ?? domain.domain}
                </h4>
                <p className="mt-1 text-2xl font-bold">
                  {domain.band ?? c.noBand}
                </p>
                <p className="mt-1 text-sm text-ink-soft">
                  {c.confidence[domain.confidence]}
                </p>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <Card>
          <p>{c.ability[ability.state]}</p>
        </Card>
      )}
    </section>
  )
}
