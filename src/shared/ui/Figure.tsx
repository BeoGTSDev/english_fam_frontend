import { list, oneOf, record, text } from '../api/parse'

const number = (value: unknown) => {
  if (typeof value !== 'number' || !Number.isFinite(value))
    throw new TypeError('Not a number')
  return value
}
/** The table or chart that a question speaks about, or null. */
export const figureOf = (value: unknown) => {
  if (value === undefined) return null
  const f = record(value)
  const title = text(f.title)
  if (f.type === 'table')
    return {
      title,
      rows: list(f.rows).map((row) => list(row).map(String)),
    }
  return {
    title,
    shape: oneOf(f.shape, ['line', 'bar', 'pie'] as const),
    unit: String(f.unit),
    labels: list(f.labels).map(text),
    series: list(f.series).map((item) => {
      const line = record(item)
      return { name: text(line.name), values: list(line.values).map(number) }
    }),
  }
}
export type FigureData = NonNullable<ReturnType<typeof figureOf>>
type Chart = Extract<FigureData, { shape: string }>

const width = 600
const height = 320
const left = 48
const top = 12
const bottom = 268
const color = (index: number) => `var(--series-${(index % 8) + 1})`

/** Four to eight even steps from zero (or below) past the largest value. */
export const scaleOf = (values: number[]) => {
  const span = Math.max(...values, 0) - Math.min(...values, 0) || 1
  const rough = span / 5
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough)!
  const from = Math.floor(Math.min(...values, 0) / step)
  const to = Math.max(from + 1, Math.ceil(Math.max(...values, 0) / step))
  return Array.from({ length: to - from + 1 }, (_, i) =>
    Number(((from + i) * step).toPrecision(12)),
  )
}

function Plot({ shape, unit, labels, series }: Chart) {
  const ticks = scaleOf(series.flatMap((line) => line.values))
  const low = ticks[0]!
  const high = ticks.at(-1)!
  const y = (value: number) =>
    bottom - ((value - low) / (high - low)) * (bottom - top)
  const slot = (width - left) / labels.length
  const x = (index: number) => left + slot * (index + 0.5)
  const bar = Math.min(32, (slot * 0.76) / series.length)
  return (
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      {ticks.map((tick) => (
        <g key={tick}>
          <path d={`M${left} ${y(tick)}H${width}`} className="stroke-line" />
          <text
            x={left - 8}
            y={y(tick) + 4}
            textAnchor="end"
            className="fill-ink-soft text-[13px]"
          >
            {tick.toLocaleString('en')}
          </text>
        </g>
      ))}
      {labels.map((label, index) => (
        <foreignObject
          key={label}
          x={x(index) - slot / 2}
          y={bottom + 6}
          width={slot}
          height={height - bottom - 6}
        >
          <p className="px-0.5 text-center text-[13px] leading-tight text-ink-soft">
            {label}
          </p>
        </foreignObject>
      ))}
      {series.map((line, row) =>
        shape === 'bar' ? (
          line.values.map((value, index) => (
            <rect
              key={index}
              x={x(index) + (row - series.length / 2) * bar + 1}
              y={Math.min(y(value), y(0))}
              width={bar - 2}
              height={Math.abs(y(value) - y(0))}
              rx={2}
              fill={color(row)}
            >
              <title>{`${line.name}, ${labels[index]}: ${value} ${unit}`}</title>
            </rect>
          ))
        ) : (
          <g key={line.name} fill={color(row)}>
            <polyline
              points={line.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
              fill="none"
              stroke={color(row)}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
            {line.values.map((value, index) => (
              <circle
                key={index}
                cx={x(index)}
                cy={y(value)}
                r={4.5}
                className="stroke-surface"
                strokeWidth={1.5}
              >
                <title>{`${line.name}, ${labels[index]}: ${value} ${unit}`}</title>
              </circle>
            ))}
          </g>
        ),
      )}
    </svg>
  )
}

function Pie({ name, values, unit }: Chart['series'][0] & { unit: string }) {
  const total = values.reduce((sum, value) => sum + value, 0) || 1
  const point = (share: number, radius: number) => {
    const angle = 2 * Math.PI * share - Math.PI / 2
    return `${100 + radius * Math.cos(angle)} ${100 + radius * Math.sin(angle)}`
  }
  let before = 0
  return (
    <figure className="min-w-44 flex-1 text-center">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        {values.map((value, index) => {
          const from = before / total
          before += value
          // A whole circle needs an end that differs from its start.
          const to = Math.min(before / total, from + 0.9999)
          const [tx, ty] = point((from + to) / 2, 84).split(' ')
          return (
            <g key={index}>
              <path
                d={`M100 100L${point(from, 70)}A70 70 0 ${to - from > 0.5 ? 1 : 0} 1 ${point(to, 70)}Z`}
                fill={color(index)}
                className="stroke-surface"
                strokeWidth={2}
              />
              <text
                x={tx}
                y={Number(ty) + 4}
                textAnchor="middle"
                className="fill-ink text-[11px]"
              >
                {value}
                {unit === '%' && '%'}
              </text>
            </g>
          )
        })}
      </svg>
      <figcaption className="font-medium">{name}</figcaption>
    </figure>
  )
}

/** Shown in English, like the question it belongs to. */
export function Figure({ figure }: { figure: FigureData }) {
  if (figure.rows) {
    const [head = [], ...rows] = figure.rows
    return (
      <div className="mb-6 overflow-x-auto text-base" lang="en">
        <table className="w-full border-collapse text-left tabular-nums">
          <caption className="mb-3 text-left font-semibold">
            {figure.title}
          </caption>
          <thead className="border-b border-line">
            <tr>
              {head.map((cell, index) => (
                <th key={index} scope="col" className="px-3 py-2">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {rows.map((row, at) => (
              <tr key={at}>
                {row.map((cell, index) =>
                  index ? (
                    <td key={index} className="px-3 py-2">
                      {cell}
                    </td>
                  ) : (
                    <th key={index} scope="row" className="px-3 py-2">
                      {cell}
                    </th>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }
  const names =
    figure.shape === 'pie'
      ? figure.labels
      : figure.series.map(({ name }) => name)
  return (
    <figure
      lang="en"
      role="img"
      aria-label={`${figure.title}. ${figure.series
        .map(
          ({ name, values }) =>
            `${name}: ${values.map((v, i) => `${figure.labels[i]} ${v}`).join(', ')}`,
        )
        .join('. ')}. ${figure.unit}`}
      className="chart mb-6 text-base"
    >
      <figcaption className="mb-3 font-semibold">
        {figure.title}
        <span className="block text-sm font-normal text-ink-soft">
          {figure.unit}
        </span>
      </figcaption>
      {figure.shape === 'pie' ? (
        <div className="flex flex-wrap gap-4">
          {figure.series.map((pie) => (
            <Pie key={pie.name} {...pie} unit={figure.unit} />
          ))}
        </div>
      ) : (
        <Plot {...figure} />
      )}
      {names.length > 1 && (
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {names.map((name, index) => (
            <li key={name} className="flex items-center gap-2">
              <span
                className="size-3 rounded-sm"
                style={{ background: color(index) }}
              />
              {name}
            </li>
          ))}
        </ul>
      )}
    </figure>
  )
}
