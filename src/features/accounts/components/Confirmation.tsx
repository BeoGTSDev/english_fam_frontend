import { Button } from '../../../shared/ui/ui'
import type { AccountsCopy } from '../accounts.copy'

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
      className="w-full rounded-xl bg-warning-soft p-4"
    >
      <p className="mb-3 font-medium">{question}</p>
      <div className="flex flex-wrap gap-3">
        <Button kind="secondary" autoFocus disabled={busy} onClick={onCancel}>
          {c.cancel}
        </Button>
        <Button kind="danger" disabled={busy} onClick={onConfirm}>
          {c.confirm}
        </Button>
      </div>
    </div>
  )
}
