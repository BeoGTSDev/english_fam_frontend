import type { AccountsCopy } from '../accounts.copy'

const focus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E7490]'
export const primary = `min-h-11 rounded-xl bg-[#0B5CFF] px-5 py-2 font-semibold text-white hover:bg-[#175CD3] disabled:opacity-50 ${focus}`
export const secondary = `min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-2 font-medium disabled:opacity-50 ${focus}`
export const field = `mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 ${focus}`
export const card = 'rounded-2xl border border-slate-200 bg-white p-5 sm:p-6'

/** Stays in view, because the button that was pressed can be far down a list. */
export function Messages({ error, notice }: { error: string; notice: string }) {
  const box = 'rounded-xl border bg-white p-4 font-medium shadow-sm'
  return (
    <div className="sticky top-2 z-10">
      <p
        role="status"
        className={notice ? `${box} border-[#15803D] text-[#15803D]` : ''}
      >
        {notice}
      </p>
      {error && (
        <p role="alert" className={`${box} border-[#B42318] text-[#B42318]`}>
          {error}
        </p>
      )}
    </div>
  )
}

export function LoadState({
  failed,
  onRetry,
  c,
}: {
  failed: boolean
  onRetry: () => void
  c: AccountsCopy
}) {
  return failed ? (
    <div role="alert" className={card}>
      <p className="mb-3">{c.errors.load}</p>
      <button type="button" className={secondary} onClick={onRetry}>
        {c.retry}
      </button>
    </div>
  ) : (
    <p role="status">{c.loading}</p>
  )
}

export function Confirmation({
  question,
  busy,
  onConfirm,
  onCancel,
  c,
}: {
  question: string
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
  c: AccountsCopy
}) {
  return (
    <div
      role="group"
      aria-label={question}
      className="mt-3 w-full rounded-xl border border-[#B45309] p-4"
    >
      <p className="mb-3">{question}</p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          autoFocus
          className={secondary}
          disabled={busy}
          onClick={onCancel}
        >
          {c.cancel}
        </button>
        <button
          type="button"
          className={primary}
          disabled={busy}
          onClick={onConfirm}
        >
          {c.confirm}
        </button>
      </div>
    </div>
  )
}
