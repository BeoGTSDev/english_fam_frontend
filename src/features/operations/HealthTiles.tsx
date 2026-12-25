import { Stats, type StatNote } from '../../shared/ui/Stats'
import { slowMs, type Health, type WarningKind } from './operations-api'
import type { OperationsCopy, OperationsFormat } from './operations.copy'

/** Answers from the other side of the world still take less than half of it. */
const slowNetworkMs = 1_000

type Tile = [label: string, value: string, note: StatNote]

/** How it is right now; the tile that causes a warning has its color. */
export function HealthTiles({
  health,
  networkMs,
  c,
  format,
}: {
  health: Health
  networkMs: number | null
  c: OperationsCopy
  format: OperationsFormat
}) {
  /** The note of the first of these problems that is there. */
  const problem = (notes: Partial<Record<WarningKind, string>>) => {
    const found = health.active.find((item) => notes[item.kind])
    return (
      found && {
        text: notes[found.kind]!,
        tone: found.critical ? ('danger' as const) : ('warning' as const),
      }
    )
  }
  const good = (text: string): StatNote => ({ text, tone: 'success' })
  const fact = (text: string): StatNote => ({ text, tone: 'neutral' })

  const of = (room: Health['mapDay']) => c.outOf(format.number(room.limit))

  const network = (): Tile => {
    const busy = problem({ SERVER_BUSY: c.tooMany })
    if (busy) return [c.network, c.congested, busy]
    const slow = problem({ SERVER_SLOW: c.serverSide })
    if (slow) return [c.network, c.slow, slow]
    if (networkMs === null) return [c.network, '—', fact(c.unknown)]
    if (networkMs >= slowNetworkMs)
      return [c.network, c.slow, { text: c.yourSide, tone: 'warning' }]
    return [c.network, c.healthy, good(c.fromHere(format.ms(networkMs)))]
  }
  const plan = (): Tile => {
    const { traffic, storage } = health
    const share = (room: Health['traffic']) => room.used / room.limit
    const [room, size, name] =
      share(traffic) > share(storage)
        ? ([traffic, 1e9, c.planTraffic] as const)
        : ([storage, 1e6, c.planStorage] as const)
    const text = name(
      format.number(Math.round((room.used / size) * 10) / 10),
      format.number(room.limit / size),
    )
    return [
      c.plan,
      `${Math.round(share(room) * 100)}%`,
      problem({ PLAN_TRAFFIC: text, PLAN_STORAGE: text }) ?? fact(text),
    ]
  }
  return (
    <Stats
      items={[
        [
          c.response,
          format.ms(health.databaseMs),
          problem({
            DATABASE_SLOW: c.slow,
            SERVER_SLOW: c.slow,
            BACKGROUND_DELAYED: c.late,
          }) ?? (health.databaseMs < slowMs ? good(c.fast) : fact(c.oneSlow)),
        ],
        network(),
        [
          c.traffic,
          format.number(health.requestsToday),
          problem({ SERVER_BUSY: c.tooMany, SERVER_ERRORS: c.someFailed }) ??
            fact(
              health.testsInProgress
                ? c.tests(health.testsInProgress)
                : c.signIns(health.signInsToday),
            ),
        ],
        plan(),
        [
          c.mapDay,
          format.number(health.mapDay.used),
          problem({ MAP_DAY: of(health.mapDay) }) ?? fact(of(health.mapDay)),
        ],
        [
          c.mapTotal,
          format.number(health.mapTotal.used),
          problem({ MAP_TOTAL: of(health.mapTotal) }) ??
            fact(
              health.mapSince
                ? c.mapSince(
                    of(health.mapTotal),
                    health.mapSince.split('-').reverse().slice(0, 2).join('/'),
                  )
                : of(health.mapTotal),
            ),
        ],
      ]}
    />
  )
}
