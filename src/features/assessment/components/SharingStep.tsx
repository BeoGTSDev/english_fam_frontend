import { Icon } from '../../../shared/ui/Icon'
import { Alert, Button } from '../../../shared/ui/ui'
import type { AssessmentCopy } from '../assessment.copy'
import type { useSharing } from '../hooks/useSharing'

/** Says what is shared and with whom, and asks for it. */
export function SharingStep({
  sharing,
  c,
}: {
  sharing: ReturnType<typeof useSharing>
  c: AssessmentCopy
}) {
  return (
    <div className="space-y-3">
      <p>{c.share.notice}</p>
      {sharing.on ? (
        <p
          role="status"
          className="flex items-center gap-2 font-medium text-success"
        >
          <Icon name="check" className="size-5" />
          {sharing.camera ? c.share.on : c.share.screenOnly}
        </p>
      ) : (
        <Button kind="tinted" onClick={() => void sharing.begin()}>
          {c.share.begin}
        </Button>
      )}
      {sharing.problem && (
        <Alert tone="danger">{c.share.problem[sharing.problem]}</Alert>
      )}
    </div>
  )
}
