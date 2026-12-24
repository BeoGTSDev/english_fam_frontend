import { useState, type ReactNode } from 'react'
import { List, Row } from '../../../shared/ui/List'

/** Something looked at now and then: its name and sum, and the rest on demand. */
export function Fold({
  title,
  note,
  children,
}: {
  title: string
  note: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <section aria-label={title} className="space-y-3">
      <List>
        <Row
          title={title}
          note={note}
          expanded={open}
          onClick={() => setOpen(!open)}
        />
      </List>
      {open && children}
    </section>
  )
}
