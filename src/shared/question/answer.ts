import { invalid, list, record, text } from '../api/parse'

/** A chosen option, what the browser heard, or what was typed. */
export type GivenAnswer =
  | { option_key: string }
  | { heard: string[] }
  | { typed: string }

/** A question that is answered by speaking or typing instead of choosing. */
export type OpenPrompt =
  | { kind: 'speak'; words: string | null }
  | { kind: 'write'; exact: boolean }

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
  return null
}

/** For Admins only: every answer that counts as right, or null for a choice. */
export const openAnswers = (
  prompt: Record<string, unknown>,
): string[] | null => {
  const target = prompt.speak ?? prompt.write
  if (target === undefined) return null
  const { text: main, accept } = record(target)
  return [text(main), ...(accept === undefined ? [] : list(accept).map(text))]
}

/** An answer that is only a picture, such as an emoji, is shown larger. */
export const isPicture = (text: string) =>
  /\p{Extended_Pictographic}/u.test(text) && !/[\p{L}\d]/u.test(text)
