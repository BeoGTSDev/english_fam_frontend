import type { ReactNode } from 'react'
import { Icon } from './Icon'
import { insetRing } from './ui'

/** Rows that belong together, in one card with thin lines between them. */
export function List({
  ordered = false,
  plain = false,
  children,
}: {
  ordered?: boolean
  /** Only the lines, for rows that sit straight on the page. */
  plain?: boolean
  children: ReactNode
}) {
  const Tag = ordered ? 'ol' : 'ul'
  return (
    <Tag
      className={`divide-y divide-line-soft ${plain ? '[--row-x:0px]' : 'overflow-hidden rounded-2xl border border-line-soft bg-surface shadow-card'}`}
    >
      {children}
    </Tag>
  )
}

interface RowProps {
  lead?: ReactNode
  title: ReactNode
  note?: ReactNode
  end?: ReactNode
  /** Opens a page. Leave out both href and onClick for a line of plain text. */
  href?: string
  onClick?: () => void
  disabled?: boolean
  /** Says what opening does, for screen readers. */
  label?: string
  /** The title is only the name of the note, so the note is what stands out. */
  detail?: boolean
  /** Opened under the line. */
  children?: ReactNode
}

const small = 'text-sm text-ink-soft'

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
  detail = false,
  children,
}: RowProps) {
  const opens = href !== undefined || onClick !== undefined
  const style =
    'flex min-h-14 w-full items-center gap-3 px-[var(--row-x,1rem)] py-2.5 text-left'
  const active = `${style} transition-colors hover:bg-hover disabled:opacity-60 ${insetRing}`
  const content = (
    <>
      {lead}
      <span
        className={`min-w-0 grow ${detail ? 'lg:flex lg:items-baseline lg:gap-4' : ''}`}
      >
        <span
          className={`block ${detail ? `${small} lg:w-44 lg:shrink-0` : 'font-medium'}`}
        >
          {title}
        </span>
        {note && (
          <span className={`block ${detail ? 'font-medium' : small}`}>
            {note}
          </span>
        )}
      </span>
      {detail && end ? (
        <span className="-mr-2 flex shrink-0 gap-1">{end}</span>
      ) : (
        end
      )}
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
      {children && (
        <div className="px-[var(--row-x,1rem)] pb-4">{children}</div>
      )}
    </li>
  )
}
