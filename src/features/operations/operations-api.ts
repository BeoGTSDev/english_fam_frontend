import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import {
  count,
  list,
  nullable,
  oneOf,
  record,
  text,
} from '../../shared/api/parse'
import type { Page } from '../../shared/hooks/usePages'
import type { Concept } from '../../shared/theme/concept'

export const warningKinds = [
  'DATABASE_DOWN',
  'DATABASE_SLOW',
  'SERVER_SLOW',
  'SERVER_BUSY',
  'SERVER_ERRORS',
  'BACKGROUND_DELAYED',
  'PLAN_TRAFFIC',
  'PLAN_STORAGE',
  'MAP_DAY',
  'MAP_TOTAL',
] as const
export type WarningKind = (typeof warningKinds)[number]
/** Three slow answers in a row, from here on, and the server warns. */
export const slowMs = 500
export interface Warning {
  kind: WarningKind
  critical: boolean
  /** Null when only the present is known. */
  startedAt: string | null
  /** Null while it goes on. */
  endedAt: string | null
}
export interface Health {
  checkedAt: string
  databaseMs: number
  testsInProgress: number
  requestsToday: number
  signInsToday: number
  traffic: { used: number; limit: number }
  storage: { used: number; limit: number }
  /** Address searches, as the app counts them since the day in `since`. */
  mapDay: { used: number; limit: number }
  mapTotal: { used: number; limit: number }
  mapSince: string | null
  waiting: {
    questions: number
    lessons: number
    tasks: number
    words: number
    stories: number
    results: number
    grades: number
  }
  active: Warning[]
  past: Warning[]
}
export const ranges = ['24h', '7d', '30d'] as const
export type Range = (typeof ranges)[number]
export interface HistoryPoint {
  at: string
  averageMs: number | null
  slowestMs: number | null
  requests: number
}
export interface History {
  range: Range
  bucketMinutes: number
  /** The very first measurement; null before it. */
  since: string | null
  points: HistoryPoint[]
}
/** Everything one person did of one kind on one day. */
export interface ChangeGroup {
  id: string
  day: string
  action: string
  succeeded: boolean
  actor: string
  target: string | null
  items: number
  lastAt: string
}
export interface AuditEvent {
  id: string
  at: string
  target: string | null
  items: number
  names: { en: string; vi: string }[]
}
export const changeKinds = ['ACCOUNTS', 'CONTENT', 'RESULTS'] as const
export type ChangeKind = (typeof changeKinds)[number]
export interface ChangeFilter {
  from?: string
  to?: string
  kind?: ChangeKind
  person?: string
}

const readWarning = (value: unknown): Warning => {
  const row = record(value)
  return {
    kind: oneOf(row.kind, warningKinds),
    critical: oneOf(row.level, ['WARNING', 'CRITICAL']) === 'CRITICAL',
    startedAt: nullable(row.started_at, text),
    endedAt: nullable(row.ended_at, text),
  }
}

export function createOperationsApi(
  request: AuthorizedApiRequest,
  signal?: AbortSignal,
) {
  const get = async (
    path: string,
    search: Record<string, string | undefined | null> = {},
  ) => {
    const query = new URLSearchParams(
      Object.entries(search).filter((entry): entry is [string, string] =>
        Boolean(entry[1]),
      ),
    ).toString()
    return record(
      await request(`admin/operations/${path}${query && `?${query}`}`, {
        signal,
      }),
    )
  }
  const page = async <T>(
    path: string,
    search: Parameters<typeof get>[1],
    read: (row: Record<string, unknown>) => T,
  ): Promise<Page<T>> => {
    const body = await get(path, search)
    return {
      items: list(body.data).map((value) => read(record(value))),
      next: nullable(record(body.meta).next_cursor, text),
    }
  }
  return {
    setConcept: (concept: Concept) =>
      request('admin/site', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concept }),
      }),
    health: async (): Promise<Health> => {
      const row = record((await get('health')).data)
      const tests = record(row.assessments)
      const traffic = record(row.traffic)
      const plan = record(row.plan)
      const used = record(plan.used)
      const limits = record(plan.limits)
      const room = (key: string) => ({
        used: count(used[key] ?? 0),
        limit: count(limits[key] ?? 0),
      })
      const waiting = record(row.waiting_approval)
      const warnings = record(row.warnings)
      return {
        checkedAt: text(row.checked_at),
        databaseMs: count(record(row.database).response_ms),
        testsInProgress: count(tests.in_progress),
        requestsToday: count(traffic.requests_today),
        signInsToday: count(traffic.sign_ins_today),
        traffic: room('traffic_bytes'),
        storage: room('storage_bytes'),
        mapDay: room('map_day'),
        mapTotal: room('map_total'),
        mapSince: nullable(plan.map_since ?? null, text),
        waiting: {
          questions: count(waiting.questions),
          lessons: count(waiting.lessons),
          tasks: count(waiting.writing_tasks),
          words: count(waiting.words),
          stories: count(waiting.stories ?? 0),
          results: count(tests.waiting_review),
          grades: count(record(row.accounts).students_without_grade),
        },
        active: list(warnings.active).map(readWarning),
        past: list(warnings.past).map(readWarning),
      }
    },
    history: async (range: Range): Promise<History> => {
      const row = record((await get('history', { range })).data)
      return {
        range,
        bucketMinutes: count(row.bucket_minutes),
        since: nullable(row.since, text),
        points: list(row.points).map((value) => {
          const point = record(value)
          return {
            at: text(point.at),
            averageMs: nullable(point.average_ms, count),
            slowestMs: nullable(point.slowest_ms, count),
            requests: count(point.requests),
          }
        }),
      }
    },
    changes: (
      filter: ChangeFilter,
      cursor: string | null,
      size: number,
    ): Promise<Page<ChangeGroup>> =>
      page(
        'changes',
        { ...filter, cursor, page_size: String(size) },
        (row) => ({
          id: text(row.id),
          day: text(row.day),
          action: text(row.action),
          succeeded:
            oneOf(row.outcome, ['SUCCEEDED', 'FAILED']) === 'SUCCEEDED',
          actor: text(row.actor_name),
          target: nullable(row.target_name, text),
          items: count(row.items),
          lastAt: text(row.last_at),
        }),
      ),
    /** What is behind one line of the changes, under the same filter. */
    events: (
      group: string,
      { from, to, person }: ChangeFilter,
      cursor: string | null,
    ): Promise<Page<AuditEvent>> =>
      page('audit', { group, from, to, person, cursor }, (row) => ({
        id: text(row.id),
        at: text(row.created_at),
        target: nullable(row.target_name, text),
        items: count(row.items),
        names: list(row.names).map((value) => {
          const name = record(value)
          return { en: text(name.en), vi: text(name.vi) }
        }),
      })),
  }
}
