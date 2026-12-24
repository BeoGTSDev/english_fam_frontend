import { useState } from 'react'
import { Dialog } from '../../../shared/ui/Dialog'
import { Alert, Button } from '../../../shared/ui/ui'
import type { AccountsCopy } from '../accounts.copy'
import type { ShownPassword } from '../accounts.types'
import { downloadAccountGuide, type GuideAccount } from '../guide/account-guide'

/** The password stays out of the file unless the administrator wants it in. */
export function GuideDialog({
  account,
  viewPassword,
  onClose,
  c,
}: {
  account: Omit<GuideAccount, 'password'>
  viewPassword: () => Promise<ShownPassword>
  onClose: () => void
  c: AccountsCopy
}) {
  const [included, setIncluded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const download = async () => {
    setBusy(true)
    setProblem('')
    try {
      const shown = included ? await viewPassword() : null
      if (shown && shown.status !== 'READABLE') {
        setIncluded(false)
        setProblem(c.passwordUnknown[shown.status])
        return
      }
      await downloadAccountGuide({
        ...account,
        password: shown?.password ?? null,
      })
      onClose()
    } catch {
      setProblem(c.guideFailed)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog title={c.guideTitle} closeLabel={c.closeForm} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-ink-soft">{c.guideAbout}</p>
        <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-line-soft p-3">
          <input
            type="checkbox"
            className="mt-0.5 size-5 shrink-0 accent-action"
            checked={included}
            disabled={busy}
            onChange={(event) => setIncluded(event.target.checked)}
          />
          <span>
            <span className="font-medium">{c.guidePassword}</span>
            <span className="block text-sm text-ink-soft">
              {included ? c.guideWithPassword : c.guideWithoutPassword}
            </span>
          </span>
        </label>
        {problem && <Alert tone="danger">{problem}</Alert>}
        <Button
          icon="download"
          className="w-full"
          disabled={busy}
          onClick={() => void download()}
        >
          {busy ? c.guideWorking : c.guide}
        </Button>
      </div>
    </Dialog>
  )
}
