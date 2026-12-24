import { useState } from 'react'
import { Confirm } from '../ui/Confirm'
import { Button } from '../ui/ui'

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
    <Button kind="secondary" icon="check" onClick={() => setAskedFor(question)}>
      {label}
    </Button>
  )
}
