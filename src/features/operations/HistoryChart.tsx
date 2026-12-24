import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { slowMs, type History, type HistoryPoint } from './operations-api'
import type { OperationsCopy, OperationsFormat } from './operations.copy'

const minute = 60_000
const hour = 60 * minute
const day = 24 * hour
/** How long each view is, and how far its labels are apart. */
const views = {
  '24h': { span: day, step: 6 * hour },
  '7d': { span: 7 * day, step: day },
  '30d': { span: 30 * day, step: 6 * day },
}
/** Vietnam is always seven hours ahead, so its midnight is easy to find. */
const offset = 7 * hour

const steps = [50, 100, 200, 400, 1_000, 2_000, 4_000, 10_000]
/** A round number just above the largest value. */
const roof = (value: number) =>
  steps.find((step) => step >= value) ?? Math.ceil(value / 10_000) * 10_000

/** Points in a row belong to one line; where nothing was measured, it breaks. */
function toLines(points: (HistoryPoint & { time: number })[], gap: number) {
  const lines: (typeof points)[] = []
  let before = -Infinity
  for (const point of points) {
    if (point.averageMs === null) continue
    if (point.time - before > gap) lines.push([])
    lines.at(-1)!.push(point)
    before = point.time
  }
  return lines
}

const grid = 'absolute inset-x-0 border-t border-line-soft'
const small = 'text-xs text-ink-soft tabular-nums'

/** How fast the answers were, and below how many there were. */
export function HistoryChart({
  history,
  c,
  format,
}: {
  history: History
  c: OperationsCopy
  format: OperationsFormat
}) {
  const [chosen, setChosen] = useState<number | null>(null)
  const [now] = useState(Date.now)
  const { span, step } = views[history.range]
  const bucket = history.bucketMinutes * minute
  const start = now - span
  const points = history.points
    .map((point) => ({
      ...point,
      time: Math.min(Date.parse(point.at) + bucket / 2, now),
    }))
    .filter((point) => point.time >= start)
  if (!points.length) return <p className="text-ink-soft">{c.noPoints}</p>

  const x = (time: number) => ((time - start) / span) * 100
  const top = roof(Math.max(...points.map((point) => point.averageMs ?? 0)))
  const y = (ms: number) => 100 - (ms / top) * 100
  const most = Math.max(1, ...points.map((point) => point.requests))
  const lines = toLines(points, bucket * 1.5)
  const labels: number[] = []
  for (
    let at = Math.ceil((start + offset) / step) * step - offset;
    at < now;
    at += step
  )
    if (x(at) > 5 && x(at) < 95) labels.push(at)

  const active = chosen === null ? null : points[chosen]
  const read = (point: HistoryPoint & { time: number }) => [
    history.range === '24h'
      ? format.time(point.at)
      : `${format.time(point.at)}, ${format.day(point.at)}`,
    point.averageMs === null
      ? c.problems.DATABASE_DOWN.title
      : format.ms(point.averageMs),
    point.slowestMs === null ? '' : c.slowest(format.ms(point.slowestMs)),
    c.requests(format.number(point.requests)),
  ]
  const point = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const time = start + ((event.clientX - box.left) / box.width) * span
    let nearest = 0
    points.forEach((item, index) => {
      if (Math.abs(item.time - time) < Math.abs(points[nearest]!.time - time))
        nearest = index
    })
    setChosen(nearest)
  }
  const last = points.length - 1
  const onKeyDown = (event: KeyboardEvent) => {
    const from = chosen ?? last
    const to = {
      ArrowLeft: from - 1,
      ArrowRight: from + 1,
      Home: 0,
      End: last,
    }[event.key]
    if (to === undefined) return
    event.preventDefault()
    setChosen(Math.min(Math.max(to, 0), last))
  }
  const [when, average, slowest, requests] = active ? read(active) : []
  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-2">
      <div
        aria-hidden="true"
        className={`relative h-44 text-right ${small} [&>*]:-translate-y-1/2`}
      >
        <span className="invisible">{format.ms(top)}</span>
        {[top, top / 2, 0].map((ms) => (
          <span
            key={ms}
            className="absolute right-0 whitespace-nowrap"
            style={{ top: `${y(ms)}%` }}
          >
            {ms ? format.ms(ms) : 0}
          </span>
        ))}
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={`${c.chart}, ${c.ranges[history.range]}`}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={chosen ?? last}
        aria-valuetext={read(active ?? points[last]!)
          .filter(Boolean)
          .join(', ')}
        className="relative row-span-2 touch-pan-y rounded outline-offset-4 focus-visible:outline-2 focus-visible:outline-focus"
        onPointerMove={point}
        onPointerDown={point}
        onPointerLeave={() => setChosen(null)}
        onFocus={(event) => {
          if (event.currentTarget.matches(':focus-visible')) setChosen(last)
        }}
        onBlur={() => setChosen(null)}
        onKeyDown={onKeyDown}
      >
        <div className="relative h-44">
          {[top, top / 2, 0].map((ms) => (
            <div key={ms} className={grid} style={{ top: `${y(ms)}%` }} />
          ))}
          {top >= slowMs && (
            <div
              className="absolute inset-x-0 border-t border-dashed border-ink-soft"
              style={{ top: `${y(slowMs)}%` }}
            >
              <span className={`absolute right-0 bottom-0.5 ${small}`}>
                {c.slowLine} {format.ms(slowMs)}
              </span>
            </div>
          )}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
          >
            {lines.map((line) => {
              const path = line
                .map((item) => `${x(item.time)} ${y(item.averageMs!)}`)
                .join('L')
              return (
                <g key={line[0]!.at}>
                  <path
                    d={`M${x(line[0]!.time)} 100L${path}L${x(line.at(-1)!.time)} 100Z`}
                    className="fill-action opacity-10"
                  />
                  <path
                    d={line.length > 1 ? `M${path}` : `M${path}h0`}
                    vectorEffect="non-scaling-stroke"
                    strokeWidth={line.length > 1 ? 2 : 4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="fill-none stroke-action"
                  />
                </g>
              )
            })}
          </svg>
        </div>
        <div className="relative mt-4 h-10 border-b border-line-soft">
          {points.map((item) => (
            <div
              key={item.at}
              className="absolute bottom-0 rounded-t-xs bg-action opacity-60"
              style={{
                left: `${x(item.time)}%`,
                width: `max(1px, ${(bucket / span) * 65}%)`,
                height: `${(item.requests / most) * 100}%`,
              }}
            />
          ))}
        </div>
        {active && (
          <>
            <div
              className="absolute inset-y-0 w-px bg-ink-soft"
              style={{ left: `${x(active.time)}%` }}
            />
            {active.averageMs !== null && (
              <div
                className="absolute top-0 h-44"
                style={{ left: `${x(active.time)}%` }}
              >
                <span
                  className="absolute size-3 -translate-1/2 rounded-full border-2 border-surface bg-action"
                  style={{ top: `${y(active.averageMs)}%` }}
                />
              </div>
            )}
            <div
              className="pointer-events-none absolute top-0 z-10 mx-2 rounded-xl border border-line-soft bg-surface px-3 py-2 text-sm whitespace-nowrap shadow-panel"
              style={{
                left: `${x(active.time)}%`,
                transform:
                  x(active.time) > 50
                    ? 'translateX(-100%) translateX(-1rem)'
                    : undefined,
              }}
            >
              <p className="font-bold">{average}</p>
              <p className="text-ink-soft">{slowest}</p>
              <p className="text-ink-soft">{requests}</p>
              <p className="text-ink-soft">{when}</p>
            </div>
          </>
        )}
      </div>
      <p aria-hidden="true" className={`mt-4 text-right ${small}`}>
        {c.requests(format.number(most))}
      </p>
      <div
        aria-hidden="true"
        className={`relative col-start-2 mt-1 h-5 ${small}`}
      >
        {labels.map((at) => (
          <span
            key={at}
            className="absolute -translate-x-1/2"
            style={{ left: `${x(at)}%` }}
          >
            {history.range === '24h' ? format.time(at) : format.day(at)}
          </span>
        ))}
      </div>
    </div>
  )
}
