import type { ReactNode } from 'react'
import { Icon } from './Icon'
import { focusRing } from './ui'

/** Rows that belong together, in one card with thin lines between them. */
export function List({
  ordered = false,
  children,
}: {
  ordered?: boolean
  children: ReactNode
}) {
  const Tag = ordered ? 'ol' : 'ul'
  return (
    <Tag className="divide-y divide-line-soft overflow-hidden rounded-2xl border border-line-soft bg-surface shadow-card">
      {children}
    </Tag>
  )
}

interface RowProps {
  lead?: ReactNode
  title: string
  note?: string
  end?: ReactNode
  /** Opens a page. Leave out both href and onClick for a line of plain text. */
  href?: string
  onClick?: () => void
  disabled?: boolean
  /** Says what opening does, for screen readers. */
  label?: string
}

/** One line of a list. The whole line opens it, so no separate button is needed. */
export function Row({
  lead,
  title,
  note,
  end,
  href,
  onClick,
  disabled,
  label,
}: RowProps) {
  const opens = href !== undefined || onClick !== undefined
  const style = 'flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left'
  const active = `${style} transition-colors hover:bg-hover disabled:opacity-60 ${focusRing} focus-visible:-outline-offset-2`
  const content = (
    <>
      {lead}
      <span className="min-w-0 grow">
        <span className="block font-medium">{title}</span>
        {note && <span className="block text-sm text-ink-soft">{note}</span>}
      </span>
      {end}
      {opens && <Icon name="next" className="size-5 shrink-0 text-ink-soft" />}
    </>
  )
  return (
    <li>
      {href !== undefined ? (
        <a href={href} className={active}>
          {content}
        </a>
      ) : onClick ? (
        <button
          type="button"
          aria-label={label}
          className={active}
          disabled={disabled}
          onClick={onClick}
        >
          {content}
        </button>
      ) : (
        <div className={style}>{content}</div>
      )}
    </li>
  )
}
