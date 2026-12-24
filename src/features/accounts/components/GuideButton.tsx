import { useState } from 'react'
import { Alert, Button } from '../../../shared/ui/ui'
import type { AccountsCopy } from '../accounts.copy'
import { downloadAccountGuide, type GuideAccount } from '../guide/account-guide'

export function GuideButton({
  account,
  c,
}: {
  account: GuideAccount
  c: AccountsCopy
}) {
  const [state, setState] = useState<'idle' | 'working' | 'failed'>('idle')
  return (
    <div className="space-y-2">
      <Button
        kind="secondary"
        icon="download"
        className="w-full"
        disabled={state === 'working'}
        onClick={() => {
          setState('working')
          downloadAccountGuide(account).then(
            () => setState('idle'),
            () => setState('failed'),
          )
        }}
      >
        {state === 'working' ? c.guideWorking : c.guide}
      </Button>
      {state === 'failed' ? (
        <Alert tone="danger">{c.guideFailed}</Alert>
      ) : (
        <p className="text-center text-sm text-ink-soft">{c.guideHint}</p>
      )}
    </div>
  )
}
