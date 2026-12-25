import { list, record, text } from '../../shared/api/parse'
import type { LessonSection } from './content.types'

const pair = (row: Record<string, unknown>, name: string) => ({
  en: text(row[`${name}_en`]),
  vi: text(row[`${name}_vi`]),
})

/** The lesson format shared by the Admin preview and the Student page. */
export const lessonSections = (payload: unknown): LessonSection[] =>
  list(record(payload).sections ?? []).map((value) => {
    const row = record(value)
    return {
      heading: pair(row, 'heading'),
      body: pair(row, 'body'),
      examples: list(row.examples).map((example) => {
        const item = record(example)
        return { en: text(item.en), vi: text(item.vi) }
      }),
    }
  })
