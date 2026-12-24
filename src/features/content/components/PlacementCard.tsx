import { useState } from 'react'
import { Confirm } from '../../../shared/ui/Confirm'
import { Meter } from '../../../shared/ui/Meter'
import { Badge, Button, Card } from '../../../shared/ui/ui'
import type { ContentCopy } from '../content.copy'
import type { PlacementSetup } from '../content.types'

export function PlacementCard({
  setup,
  busy,
  onOpen,
  c,
}: {
  setup: PlacementSetup
  busy: boolean
  onOpen: () => Promise<boolean>
  c: ContentCopy
}) {
  const [asking, setAsking] = useState(false)
  const p = c.placement
  return (
    <Card className="space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">{p.title}</h3>
        <Badge tone={setup.open ? 'success' : 'warning'}>
          {setup.open ? p.open : p.closed}
        </Badge>
      </div>
      {!setup.open && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {setup.areas.map((item) => (
              <Meter
                key={item.area}
                label={c.area[item.area] ?? item.area}
                value={item.approved}
                max={item.required}
              />
            ))}
          </div>
          {!setup.ready && <p className="text-ink-soft">{p.hint}</p>}
        </>
      )}
      {setup.ready && !setup.open && !asking && (
        <Button disabled={busy} onClick={() => setAsking(true)}>
          {p.action}
        </Button>
      )}
      {asking && (
        <Confirm
          question={p.confirm}
          yes={p.yes}
          no={c.cancel}
          busy={busy}
          onCancel={() => setAsking(false)}
          onConfirm={() =>
            void onOpen().then((done) => {
              if (done) setAsking(false)
            })
          }
        />
      )}
    </Card>
  )
}
