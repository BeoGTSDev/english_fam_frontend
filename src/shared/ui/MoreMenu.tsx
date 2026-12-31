import { useEffect, useId, useRef, useState } from 'react'
import { Icon, type IconName } from './Icon'
import { focusRing } from './ui'

export interface MoreAction {
  icon: IconName
  text: string
  /** Read by screen readers when the text alone does not say whose action it is. */
  label?: string
  danger?: boolean
  disabled?: boolean
  href?: string
  onSelect?: () => void
}

const listWidth = 240

/** A three-dot button with a short list of actions. */
export function MoreMenu({
  label,
  actions,
  above = false,
}: {
  label: string
  actions: readonly MoreAction[]
  above?: boolean
}) {
  const [open, setOpen] = useState(false)
  /** Negative where the list would leave the screen on the left. */
  const [end, setEnd] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const list = useId()
  useEffect(() => {
    if (!open) return
    const outside = (event: Event) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [open])
  return (
    <div
      ref={box}
      className="relative shrink-0"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return
        event.preventDefault()
        setOpen(false)
        box.current?.querySelector('button')?.focus()
      }}
    >
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? list : undefined}
        className={`grid size-11 place-items-center rounded-xl text-ink-soft hover:bg-hover hover:text-ink ${focusRing}`}
        onClick={(event) => {
          const { right } = event.currentTarget.getBoundingClientRect()
          setEnd(Math.min(0, right - listWidth - 8))
          setOpen(!open)
        }}
      >
        <Icon name="more" />
      </button>
      {open && (
        <ul
          id={list}
          style={{ right: end, width: listWidth }}
          aria-label={label}
          className={`absolute z-10 rounded-xl border border-line-soft bg-surface p-1.5 shadow-panel ${above ? 'bottom-full mb-2' : 'top-full mt-1'}`}
        >
          {actions.map((action) => {
            const shared = {
              'aria-label': action.label,
              className: `flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-hover disabled:opacity-50 ${action.danger ? 'text-danger' : ''} ${focusRing}`,
              onClick: () => {
                setOpen(false)
                action.onSelect?.()
              },
            }
            const content = (
              <>
                <Icon name={action.icon} />
                {action.text}
              </>
            )
            return (
              <li key={action.text}>
                {action.href ? (
                  <a href={action.href} {...shared}>
                    {content}
                  </a>
                ) : (
                  <button type="button" disabled={action.disabled} {...shared}>
                    {content}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
