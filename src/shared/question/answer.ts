import { count, invalid, list, record, text } from '../api/parse'

/** A chosen option, what the browser heard, or what was typed. */
export type GivenAnswer =
  | { option_key: string }
  | { heard: string[] }
  | { typed: string }

/** A question that is answered by speaking or typing instead of choosing. */
export type OpenPrompt =
  | { kind: 'speak'; words: string | null }
  | { kind: 'write'; exact: boolean }
  /** A longer text or talk, which a person marks. */
  | {
      kind: 'long'
      talk: boolean
      prepare: number
      seconds: number
      least: number
    }

const both = (r: Record<string, unknown>, name = '') => ({
  en: text(r[`${name}en`]),
  vi: text(r[`${name}vi`]),
})
/** What an Admin gives for each part of the guide of a long task. */
export type Marks = { points: number[]; comment: string }
export const givenMarks = (value: unknown): Marks => {
  const { points, comment } = record(value)
  return { points: list(points).map(count), comment: String(comment ?? '') }
}
export const guideOf = (value: unknown) =>
  list(value).map((item) => {
    const r = record(item)
    return {
      name: both(r, 'criterion_'),
      max: count(r.max),
      marks: list(r.marks).map((mark) => {
        const m = record(mark)
        return { from: count(m.from), text: both(m) }
      }),
    }
  })
/** For Admins only: how a long task is marked. */
export const longTask = (value: unknown) => {
  const r = record(value)
  return { guide: guideOf(r.guide), sample: text(r.sample) }
}
export type LongTask = ReturnType<typeof longTask>

/** Reads an answer back from the server. */
export const givenAnswer = (value: unknown): GivenAnswer => {
  const { option_key, heard, typed } = record(value)
  if (option_key !== undefined) return { option_key: text(option_key) }
  if (heard !== undefined) return { heard: list(heard).map(String) }
  return typeof typed === 'string' ? { typed } : invalid()
}

export const optionOf = (answer: GivenAnswer | null) =>
  answer && 'option_key' in answer ? answer.option_key : ''

export const openPrompt = (
  prompt: Record<string, unknown>,
): OpenPrompt | null => {
  if (prompt.speak !== undefined) {
    const words = record(prompt.speak).text
    return { kind: 'speak', words: words === null ? null : text(words) }
  }
  if (prompt.write !== undefined) {
    const { exact } = record(prompt.write)
    return typeof exact === 'boolean' ? { kind: 'write', exact } : invalid()
  }
  if (prompt.long !== undefined) {
    const long = record(prompt.long)
    return {
      kind: 'long',
      talk: long.kind === 'TALK',
      prepare: count(long.prepare_seconds),
      seconds: count(long.seconds),
      least: count(long.min_words),
    }
  }
  return null
}

/** For Admins only: every answer that counts as right, or null for a choice. */
export const openAnswers = (
  prompt: Record<string, unknown>,
): string[] | null => {
  if (prompt.long !== undefined) return [longTask(prompt.long).sample]
  const target = prompt.speak ?? prompt.write
  if (target === undefined) return null
  const { text: main, accept } = record(target)
  return [text(main), ...(accept === undefined ? [] : list(accept).map(text))]
}

/** An answer that is only a picture, such as an emoji, is shown larger. */
export const isPicture = (text: string) =>
  /\p{Extended_Pictographic}/u.test(text) && !/[\p{L}\d]/u.test(text)
