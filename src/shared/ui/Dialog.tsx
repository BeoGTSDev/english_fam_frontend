import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'
import { focusRing } from './ui'

/** The native dialog keeps focus inside, closes on Escape and returns focus. */
export function Dialog({
  title,
  closeLabel,
  onClose,
  side = false,
  brand,
  children,
}: {
  title: string
  closeLabel: string
  onClose: () => void
  /** Full height from the right edge; on phones it takes the whole screen. */
  side?: boolean
  /** Shown in place of the title, which stays the accessible name. */
  brand?: ReactNode
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useId()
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
          ? 'drawer inset-0 m-0 ml-auto h-auto max-h-none w-full max-w-none overflow-visible bg-white sm:w-80 sm:shadow-panel'
          : 'm-auto max-h-[92dvh] w-[calc(100vw-2rem)] max-w-xl rounded-3xl bg-white shadow-panel'
      }
    >
      <div
        className={
          side
            ? 'flex h-dvh flex-col overflow-y-auto px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]'
            : 'p-5 sm:p-7'
        }
      >
        <div
          className={`flex items-center justify-between gap-4 ${side ? 'mb-3' : 'mb-4'}`}
        >
          <h2
            id={heading}
            data-dialog-title
            tabIndex={-1}
            aria-label={brand ? title : undefined}
            className={`font-bold outline-none ${side ? '' : 'text-xl'}`}
          >
            {brand ?? title}
          </h2>
          <button
            type="button"
            aria-label={closeLabel}
            className={`grid size-11 place-items-center rounded-xl text-ink-soft hover:bg-slate-100 ${focusRing}`}
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
