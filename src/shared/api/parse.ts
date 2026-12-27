import { AppError } from '../errors/app-error'

/** Checks for server answers. Anything unexpected becomes one safe error. */
export const invalid = (): never => {
  throw new AppError('unknown', 'The server response could not be verified.')
}
export const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : invalid()
export const list = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : invalid()
export const text = (value: unknown): string =>
  typeof value === 'string' && value ? value : invalid()
export const count = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : invalid()
export const nullable = <T>(
  value: unknown,
  parse: (value: unknown) => T,
): T | null => (value === null || value === undefined ? null : parse(value))
export const oneOf = <T extends string>(
  value: unknown,
  allowed: readonly T[],
): T => (allowed.includes(value as T) ? (value as T) : invalid())

/** Reads every page of a small list, up to a fixed bound. */
export async function readAll<T>(
  get: (path: string) => Promise<unknown>,
  path: string,
  parse: (value: unknown) => T,
): Promise<T[]> {
  const items: T[] = []
  const join = path.includes('?') ? '&' : '?'
  let cursor: string | null = null
  for (let page = 0; page < 200; page++) {
    const next: string = cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''
    const body = record(await get(`${path}${join}page_size=100${next}`))
    items.push(...list(body.data).map(parse))
    cursor = nullable(record(body.meta).next_cursor, text)
    if (!cursor) return items
  }
  return invalid()
}

/** The optional sound of a listening question. */
export const listeningScript = (prompt: Record<string, unknown>) => {
  if (prompt.listen === undefined) return null
  const script = record(prompt.listen)
  if (typeof script.rate !== 'number') return invalid()
  return { text: text(script.text), rate: script.rate }
}
