import type { ReactNode } from 'react'
import type { AccountsCopy } from '../accounts.copy'
import type { PersonalDetails } from '../accounts.types'

/** One short line for each fact: its name on the left, the value on the right. */
export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-line-soft">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="flex min-h-11 items-center justify-between gap-4 py-1.5"
        >
          <dt className="shrink-0 text-sm text-ink-soft">{label}</dt>
          <dd className="min-w-0 text-right font-medium wrap-anywhere">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export const personFacts = (
  details: PersonalDetails,
  locale: string,
  c: AccountsCopy,
): [string, string | null][] => [
  [
    c.birth,
    details.date_of_birth &&
      new Date(`${details.date_of_birth}T00:00:00Z`).toLocaleDateString(
        locale,
        { dateStyle: 'long', timeZone: 'UTC' },
      ),
  ],
  [c.gender, details.gender && c.genderName[details.gender]],
  [c.address, details.address],
]
