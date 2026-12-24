import { useState } from 'react'
import { Confirm } from '../ui/Confirm'
import { Button, EmptyState } from '../ui/ui'

/** Approves everything on screen after one more question. */
export function ApproveAll({
  label,
  question,
  yes,
  no,
  onApprove,
}: {
  label: string
  question: string
  yes: string
  no: string
  onApprove: () => void
}) {
  // Another choice of items is another question.
  const [askedFor, setAskedFor] = useState('')
  return askedFor === question ? (
    <Confirm
      question={question}
      yes={yes}
      no={no}
      busy={false}
      onCancel={() => setAskedFor('')}
      onConfirm={() => {
        setAskedFor('')
        onApprove()
      }}
    />
  ) : (
    <Button kind="soft" icon="check" onClick={() => setAskedFor(question)}>
      {label}
    </Button>
  )
}

/** Everything in this choice is approved. */
export function NothingWaiting({
  title,
  seeAll,
  onSeeAll,
}: {
  title: string
  seeAll: string
  /** Left out when everything is already shown. */
  onSeeAll?: () => void
}) {
  return (
    <EmptyState icon="check" title={title}>
      {onSeeAll && (
        <Button kind="soft" className="mt-2" onClick={onSeeAll}>
          {seeAll}
        </Button>
      )}
    </EmptyState>
  )
}
