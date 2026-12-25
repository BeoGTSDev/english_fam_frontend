import { useId, useState, type ReactNode, type Ref } from 'react'
import { Icon } from './Icon'
import { Button, insetRing } from './ui'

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
      className={`divide-y divide-line-soft ${plain ? '-mx-3 [--row-x:0.75rem] [&>li>:is(a,button)]:rounded-lg' : 'rounded-2xl *:first:rounded-t-2xl *:last:rounded-b-2xl border border-line-soft bg-surface sm:[--row-x:1.25rem]'}`}
    >
      {children}
    </Tag>
  )
}

/** The first ones, and the rest on demand. */
export function FirstFew<T>({
  items,
  few,
  more,
  children,
}: {
  items: readonly T[]
  few: number
  /** Says how many are left. */
  more: (left: number) => string
  children: (shown: readonly T[]) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  // A button that shows one more line takes the room of that line.
  const all = open || items.length <= few + 1
  return (
    <div>
      {children(all ? items : items.slice(0, few))}
      {!all && (
        <Button
          kind="soft"
          icon="down"
          className="mt-3"
          onClick={() => setOpen(true)}
        >
          {more(items.length - few)}
        </Button>
      )}
    </div>
  )
}

/** One list for each group, such as a level, in the order they come. */
export function Groups<T>({
  items,
  by,
  action,
  children,
}: {
  items: readonly T[]
  /** The heading an item belongs under. */
  by: (item: T) => string
  /** Beside the heading; it gets one item of the group. */
  action?: (item: T) => ReactNode
  children: (item: T) => ReactNode
}) {
  const groups = new Map<string, T[]>()
  for (const item of items)
    groups.set(by(item), [...(groups.get(by(item)) ?? []), item])
  return [...groups].map(([name, members]) => (
    <section key={name} className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold text-ink-soft">
          {name} · {members.length}
        </h3>
        {action?.(members[0]!)}
      </div>
      <List>{members.map(children)}</List>
    </section>
  ))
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
  /** Says whether the line is open, when a click opens it right there. */
  expanded?: boolean
  /** Opened under the line. */
  children?: ReactNode
  /** The button of a line that opens. */
  ref?: Ref<HTMLButtonElement>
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
  expanded,
  children,
  ref,
}: RowProps) {
  const noteId = useId()
  const opens = href !== undefined || onClick !== undefined
  const style =
    'flex min-h-14 w-full items-center gap-3 px-[var(--row-x,1rem)] py-2.5 text-left'
  const active = `${style} rounded-[inherit] transition-colors hover:bg-hover active:bg-track ${insetRing}`
  const content = (
    <>
      {lead}
      <span className="min-w-0 grow">
        <span className={`block ${detail ? small : 'font-medium'}`}>
          {title}
        </span>
        {note && (
          <span
            id={noteId}
            className={`block ${detail ? 'font-medium' : small}`}
          >
            {note}
          </span>
        )}
      </span>
      {detail && end ? <span className="flex shrink-0 gap-2">{end}</span> : end}
      {opens && (
        <Icon
          name={expanded === undefined ? 'next' : 'down'}
          className={`size-5 shrink-0 text-ink-soft transition-transform ${expanded ? 'rotate-180' : ''}`}
        />
      )}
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
          ref={ref}
          type="button"
          aria-label={label}
          aria-describedby={label && note ? noteId : undefined}
          aria-expanded={expanded}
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

/** One line to tick. */
export function CheckRow({
  title,
  note,
  checked,
  disabled,
  onChange,
}: Pick<RowProps, 'title' | 'note' | 'disabled'> & {
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <li>
      <label className="flex min-h-14 cursor-pointer items-center gap-3 px-[var(--row-x,1rem)] py-2.5">
        <input
          type="checkbox"
          className="tick"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="min-w-0">
          <span className="block font-medium">{title}</span>
          {note && <span className={`block ${small}`}>{note}</span>}
        </span>
      </label>
    </li>
  )
}
