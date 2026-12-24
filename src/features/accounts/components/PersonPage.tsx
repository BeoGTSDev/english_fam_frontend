import { useId, type ReactNode } from 'react'
import { EditRows } from '../../../shared/ui/EditRow'
import { List } from '../../../shared/ui/List'
import { Avatar } from '../../../shared/ui/ui'
import type { AccountsCopy } from '../accounts.copy'

export interface PersonSection {
  title: string
  /** Rows. */
  content: ReactNode
  hint?: string
}

/**
 * One person: who it is, and rows in sections. On a wide screen the sections
 * stand in two columns.
 */
export function PersonPage({
  name,
  note,
  columns,
  children,
  c,
}: {
  name: string
  note: string
  columns: PersonSection[][]
  /** What should not happen by accident, apart from the rest. */
  children?: ReactNode
  c: AccountsCopy
}) {
  const id = useId()
  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex items-center gap-4 sm:gap-5">
        <Avatar large name={name} />
        <div className="min-w-0">
          <h2 className="text-xl font-bold tracking-tight break-words sm:text-3xl">
            {name}
          </h2>
          <p className="text-ink-soft">{note}</p>
        </div>
      </div>
      <EditRows words={c}>
        <div
          className={`grid items-start gap-8 ${columns.length > 1 ? 'lg:grid-cols-2' : 'max-w-2xl'}`}
        >
          {columns.map((sections, column) => (
            <div key={sections[0]!.title} className="min-w-0 space-y-8">
              {sections.map(({ title, content, hint }, index) => (
                <section
                  key={title}
                  aria-labelledby={`${id}-${column}-${index}`}
                >
                  <h3
                    id={`${id}-${column}-${index}`}
                    className="mb-2 text-lg font-semibold"
                  >
                    {title}
                  </h3>
                  <List>{content}</List>
                  {hint && (
                    <p className="mt-2 px-1 text-sm text-ink-soft">{hint}</p>
                  )}
                </section>
              ))}
            </div>
          ))}
        </div>
        {children && (
          <div className="border-t border-line pt-6">{children}</div>
        )}
      </EditRows>
    </div>
  )
}
