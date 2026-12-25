import type { AuthorizedApiRequest } from '../api/api-client'
import { list, nullable, record, text } from '../api/parse'
import type { Word } from '../ui/WordLine'

export const parseWord = (value: unknown): Word => {
  const row = record(value)
  return {
    id: text(row.id),
    word: text(row.word),
    meaning: text(row.meaning_vi),
    example: text(row.example_en),
    picture: nullable(row.picture, text),
  }
}
export type Dictionary = ReadonlyMap<string, Word>

/** One download for each sign-in, shared by every page. */
const loaded = new WeakMap<AuthorizedApiRequest, Promise<Dictionary>>()
export function loadDictionary(request: AuthorizedApiRequest) {
  const known = loaded.get(request)
  if (known) return known
  const loading = request('student/dictionary').then((answer) => {
    const words = list(record(record(answer).data).words).map(parseWord)
    return new Map(words.map((item) => [item.word.toLowerCase(), item]))
  })
  loaded.set(request, loading)
  // A failure is not kept, so the next tap tries again.
  loading.catch(() => loaded.delete(request))
  return loading
}

const endings: readonly (readonly [string, readonly string[]])[] = [
  ["'s", ['']],
  ['ies', ['y']],
  ['ied', ['y']],
  ['ily', ['y']],
  ['ier', ['y']],
  ['iest', ['y']],
  ['ves', ['f', 'fe']],
  ['s', ['']],
  ['es', ['']],
  ['ed', ['', 'e']],
  ['ing', ['', 'e']],
  ['est', ['', 'e']],
  ['er', ['', 'e']],
  ['ly', ['']],
]

/** The word itself, then what it may come from: "stopped" from "stop". */
export function baseForms(word: string): string[] {
  const forms = [word]
  for (const [ending, starts] of endings) {
    if (!word.endsWith(ending) || word.length < ending.length + 2) continue
    const stem = word.slice(0, -ending.length)
    forms.push(...starts.map((start) => stem + start))
    if (/([a-z])\1$/.test(stem)) forms.push(stem.slice(0, -1))
  }
  return forms
}

/** The longest entry around the tapped word: "ice cream" before "ice". */
export function lookUp(
  dictionary: Dictionary,
  words: readonly string[],
  index: number,
): Word | undefined {
  const plain = words.map((word) => word.toLowerCase().replaceAll('’', "'"))
  for (let size = 3; size > 0; size--)
    for (let from = index - size + 1; from <= index; from++) {
      if (from < 0 || from + size > plain.length) continue
      const [first = '', ...rest] = plain.slice(from, from + size)
      // Only the first or the last word of a phrase changes its form.
      const last = rest.pop()
      const phrases = last
        ? [
            ...baseForms(first).map((form) => [form, ...rest, last]),
            ...baseForms(last).map((form) => [first, ...rest, form]),
          ]
        : baseForms(first).map((form) => [form])
      for (const phrase of phrases) {
        const found = dictionary.get(phrase.join(' '))
        if (found) return found
      }
    }
  return undefined
}
