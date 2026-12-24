import { useId, type ReactNode } from 'react'
import { EditRows, WhileClosed } from '../../../shared/ui/EditRow'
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
 * One person: who it is, and rows in sections. On a wide screen the name stays
 * beside the sections.
 */
export function PersonPage({
  name,
  note,
  status,
  sections,
  children,
  c,
}: {
  name: string
  note: string
  /** Only what is out of the ordinary. */
  status?: ReactNode
  sections: PersonSection[]
  /** What should not happen by accident, apart from the rest. */
  children?: ReactNode
  c: AccountsCopy
}) {
  const id = useId()
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[17rem_minmax(0,32rem)] lg:gap-12">
      <div className="flex items-center gap-4 lg:sticky lg:top-10 lg:flex-col lg:items-start lg:rounded-2xl lg:border lg:border-line-soft lg:bg-surface lg:p-6">
        <Avatar large name={name} />
        <div className="min-w-0">
          <h3 className="text-2xl font-bold break-words">{name}</h3>
          <p className="text-ink-soft">{note}</p>
          {status && <p className="mt-2">{status}</p>}
        </div>
      </div>
      <div className="min-w-0 space-y-8">
        <EditRows words={c}>
          {sections.map(({ title, content, hint }, index) => (
            <section key={title} aria-labelledby={`${id}-${index}`}>
              <h3 id={`${id}-${index}`} className="text-lg font-semibold">
                {title}
              </h3>
              {hint && (
                <p className="mt-0.5 mb-2 text-sm text-ink-soft">{hint}</p>
              )}
              <List plain>{content}</List>
            </section>
          ))}
          {children && (
            <WhileClosed>
              <div className="border-t border-line pt-6">{children}</div>
            </WhileClosed>
          )}
        </EditRows>
      </div>
    </div>
  )
}
