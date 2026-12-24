import { Button } from './ui'

/** Asks once more, with focus on the safe choice. */
export function Confirm({
  question,
  yes,
  no,
  busy,
  danger = false,
  onConfirm,
  onCancel,
}: {
  question: string
  yes: string
  no: string
  busy: boolean
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <div
      role="group"
      aria-label={question}
      className="w-full rounded-xl border border-line bg-surface p-4"
    >
      <p className="mb-3 font-medium">{question}</p>
      <div className="grid grid-cols-2 gap-3 sm:flex">
        <Button kind="secondary" autoFocus disabled={busy} onClick={onCancel}>
          {no}
        </Button>
        <Button
          kind={danger ? 'dangerFinal' : 'primary'}
          disabled={busy}
          onClick={onConfirm}
        >
          {yes}
        </Button>
      </div>
    </div>
  )
}
