import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import { useLoad } from '../../shared/hooks/useLoad'
import { Icon } from '../../shared/ui/Icon'
import { Stats } from '../../shared/ui/Stats'
import {
  Badge,
  Button,
  Card,
  focusRing,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../shared/ui/ui'
import { createOperationsApi, type AuditEvent } from './operations-api'
import { operationsCopy, type OperationsCopy } from './operations.copy'

function History({
  request,
  locale,
  c,
}: {
  request: AuthorizedApiRequest
  locale: string
  c: OperationsCopy
}) {
  const time = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  const first = useLoad(
    'audit',
    useCallback(
      (signal: AbortSignal) => createOperationsApi(request, signal).audit(null),
      [request],
    ),
  )
  const [older, setOlder] = useState<{
    items: AuditEvent[]
    next: string | null
  } | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  if (first.failed)
    return (
      <LoadFailed message={c.failed} retry={c.retry} onRetry={first.reload} />
    )
  if (!first.value) return <Loading label={c.loading} />
  const items = [...first.value.items, ...(older?.items ?? [])]
  const next = older ? older.next : first.value.next
  const more = async () => {
    setBusy(true)
    setFailed(false)
    try {
      const page = await createOperationsApi(request).audit(next)
      setOlder({
        items: [...(older?.items ?? []), ...page.items],
        next: page.next,
      })
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  // The name the server leaves when an account was deleted permanently.
  const person = (name: string) => (name === 'Erased account' ? c.erased : name)
  return (
    <Card className="p-4">
      {items.length === 0 ? (
        <p className="text-ink-soft">{c.noHistory}</p>
      ) : (
        <ul className="divide-y divide-line-soft">
          {items.map((item) => (
            <li key={item.id} className="py-2 first:pt-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">
                  {c.actions[item.action] ?? c.other}
                  {item.target && `: ${person(item.target)}`}
                </p>
                {!item.succeeded && <Badge tone="danger">{c.failedMark}</Badge>}
              </div>
              <p className="text-sm text-ink-soft">
                {c.by(person(item.actor))} · {time.format(new Date(item.at))}
              </p>
            </li>
          ))}
        </ul>
      )}
      {failed ? (
        <LoadFailed
          message={c.failed}
          retry={c.retry}
          onRetry={() => void more()}
        />
      ) : (
        next && (
          <Button
            kind="secondary"
            icon="down"
            className="mt-3"
            disabled={busy}
            onClick={() => void more()}
          >
            {c.more}
          </Button>
        )
      )}
    </Card>
  )
}

export function OperationsPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = operationsCopy(locale)
  const time = new Intl.DateTimeFormat(locale, { timeStyle: 'medium' })
  const health = useLoad(
    'health',
    useCallback(
      (signal: AbortSignal) => createOperationsApi(request, signal).health(),
      [request],
    ),
  )
  const value = health.value
  return (
    <div className="space-y-6">
      <PageHeader
        title={c.title}
        action={
          <Button kind="secondary" icon="repeat" onClick={health.reload}>
            {c.refresh}
          </Button>
        }
      />
      {health.failed ? (
        <LoadFailed
          message={c.failed}
          retry={c.retry}
          onRetry={health.reload}
        />
      ) : !value ? (
        <Loading label={c.loading} />
      ) : (
        <section className="space-y-3">
          <div
            role="status"
            className={`flex items-start gap-3 rounded-2xl px-4 py-3 ${value.ok ? 'bg-success-soft' : 'bg-warning-soft'}`}
          >
            <Icon
              name={value.ok ? 'check' : 'alert'}
              className={`mt-0.5 size-6 ${value.ok ? 'text-success' : 'text-warning'}`}
            />
            <div>
              <p className="font-bold">{value.ok ? c.ok : c.slow}</p>
              {!value.ok && <p className="mt-1">{c.slowText}</p>}
              <p className="text-sm text-ink-soft">
                {c.checked(time.format(new Date(value.checkedAt)))}
              </p>
            </div>
          </div>
          <Stats
            items={[
              [c.database, c.databaseValue(value.databaseMs)],
              [
                c.background,
                value.background.pending
                  ? c.pending(value.background.pending)
                  : c.backgroundOk,
              ],
              [c.tests, value.testsInProgress],
              [c.reviews, value.reviewsWaiting],
            ]}
          />
          {value.reviewsWaiting > 0 && (
            <a
              href="#/assessment-review"
              className={`inline-flex min-h-11 items-center rounded-lg font-semibold text-action hover:underline ${focusRing}`}
            >
              {c.openReviews}
            </a>
          )}
        </section>
      )}
      <section className="space-y-3">
        <h3 className="text-lg font-semibold">{c.history}</h3>
        <History request={request} locale={locale} c={c} />
      </section>
    </div>
  )
}
