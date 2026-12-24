import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'
import { focusRing } from './ui'

/** The native dialog keeps focus inside, closes on Escape and returns focus. */
export function Dialog({
  title,
  closeLabel,
  onClose,
  side = false,
  children,
}: {
  title: string
  closeLabel: string
  onClose: () => void
  /** Slides in from the right edge, where the menu button is. */
  side?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useId()
  useEffect(() => {
    const dialog = ref.current!
    const opener = document.activeElement
    dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-first-focus]')?.focus()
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
          ? 'drawer m-0 ml-auto h-dvh max-h-none w-72 max-w-[85vw] bg-white shadow-panel'
          : 'm-auto max-h-[92dvh] w-[calc(100vw-2rem)] max-w-xl rounded-3xl bg-white shadow-panel'
      }
    >
      <div className={side ? 'flex min-h-full flex-col p-4' : 'p-5 sm:p-7'}>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id={heading} className="text-xl font-bold">
            {title}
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
