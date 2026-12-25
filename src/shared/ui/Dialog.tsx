import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'
import { focusRing } from './ui'

/** The native dialog keeps focus inside, closes on Escape and returns focus. */
export function Dialog({
  title,
  closeLabel,
  onClose,
  side = false,
  wide = false,
  footer,
  short = false,
  children,
}: {
  title: string
  closeLabel: string
  onClose: () => void
  /** A panel along the right edge, from the very top to the very bottom. */
  side?: boolean
  /** Room for two columns on a computer. */
  wide?: boolean
  /** For something long to read: it fills a phone, and this stays in reach. */
  footer?: ReactNode
  /** With little in it, so it stays a card on a phone. */
  short?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useId()
  const fills = footer !== undefined && !short
  useEffect(() => {
    const dialog = ref.current!
    const opener = document.activeElement
    dialog.showModal()
    // Without a first field, the title takes focus: a ring around the close
    // button would look like a choice somebody made.
    const first =
      dialog.querySelector<HTMLElement>('[data-first-focus]') ??
      dialog.querySelector<HTMLElement>('[data-dialog-title]')
    first?.focus()
    return () => {
      dialog.close()
      if (opener instanceof HTMLElement) opener.focus()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={heading}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (side && event.target === event.currentTarget) onClose()
      }}
      className={
        side
          ? 'drawer inset-0 m-0 ml-auto h-auto max-h-none w-[72vw] max-w-80 overflow-visible bg-surface shadow-panel'
          : `m-auto w-[calc(100vw-2rem)] max-w-xl ${wide ? 'lg:max-w-5xl' : ''} overflow-hidden rounded-3xl border border-line-soft bg-surface shadow-panel max-h-[92dvh] ${fills ? 'max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:rounded-none max-sm:border-0' : ''}`
      }
    >
      <div
        className={
          side
            ? 'flex h-dvh flex-col overflow-y-auto px-3 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]'
            : `flex flex-col max-h-[92dvh] ${fills ? 'max-sm:h-dvh max-sm:max-h-none' : ''}`
        }
      >
        <div
          className={`flex items-center justify-between gap-4 ${side ? 'mb-2 pl-3' : `px-5 sm:px-7 ${fills ? 'border-b border-line-soft py-2' : 'pt-5 pb-2 sm:pt-6'}`}`}
        >
          <h2
            id={heading}
            data-dialog-title
            tabIndex={-1}
            className={`font-bold outline-none ${side ? '' : 'text-xl'}`}
          >
            {title}
          </h2>
          <button
            type="button"
            aria-label={closeLabel}
            className={`grid size-11 place-items-center rounded-xl text-ink-soft hover:bg-hover ${focusRing}`}
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </div>
        {side ? (
          children
        ) : (
          <div className="min-h-0 grow overflow-y-auto px-5 pt-2 pb-5 sm:px-7 sm:pb-7">
            {children}
          </div>
        )}
        {footer && (
          <div className="border-t border-line-soft px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-7">
            {footer}
          </div>
        )}
      </div>
    </dialog>
  )
}
