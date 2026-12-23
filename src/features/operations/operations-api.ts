import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import {
  count,
  list,
  nullable,
  oneOf,
  record,
  text,
} from '../../shared/api/parse'

export interface Health {
  ok: boolean
  checkedAt: string
  databaseMs: number
  background: { ok: boolean; pending: number }
  reviewsWaiting: number
  testsInProgress: number
}
export interface AuditEvent {
  id: string
  at: string
  action: string
  succeeded: boolean
  actor: string
  target: string | null
}

export function createOperationsApi(
  request: AuthorizedApiRequest,
  signal?: AbortSignal,
) {
  return {
    health: async (): Promise<Health> => {
      const row = record(
        record(await request('admin/operations/health', { signal })).data,
      )
      const background = record(row.background_work)
      const tests = record(row.assessments)
      return {
        ok: oneOf(row.status, ['OK', 'DEGRADED']) === 'OK',
        checkedAt: text(row.checked_at),
        databaseMs: count(record(row.database).response_ms),
        background: {
          ok: oneOf(background.status, ['OK', 'DELAYED']) === 'OK',
          pending: count(background.pending_events),
        },
        reviewsWaiting: count(tests.waiting_review),
        testsInProgress: count(tests.in_progress),
      }
    },
    audit: async (cursor: string | null) => {
      const next = cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''
      const body = record(
        await request(`admin/operations/audit?page_size=20${next}`, { signal }),
      )
      return {
        items: list(body.data).map((value): AuditEvent => {
          const row = record(value)
          return {
            id: text(row.id),
            at: text(row.created_at),
            action: text(row.action),
            succeeded:
              oneOf(row.outcome, ['SUCCEEDED', 'FAILED']) === 'SUCCEEDED',
            actor: text(row.actor_name),
            target: nullable(row.target_name, text),
          }
        }),
        next: nullable(record(body.meta).next_cursor, text),
      }
    },
  }
}
