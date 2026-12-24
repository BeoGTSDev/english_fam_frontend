import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import {
  count,
  invalid,
  list,
  nullable,
  oneOf,
  record,
  text,
} from '../../../shared/api/parse'
import { AppError } from '../../../shared/errors/app-error'
import type { GivenAnswer } from '../../../shared/question/answer'
import {
  questionKinds,
  type AdminWord,
  type Game,
  type Word,
  type WordCard,
  type WordList,
} from '../words.types'

const flag = (value: unknown): boolean =>
  typeof value === 'boolean' ? value : invalid()
const word = (value: unknown): Word => {
  const row = record(value)
  return {
    id: text(row.id),
    word: text(row.word),
    meaning: text(row.meaning_vi),
    example: text(row.example_en),
    picture: nullable(row.picture, text),
  }
}

export function createWordsApi(
  request: AuthorizedApiRequest,
  signal?: AbortSignal,
) {
  const get = async (path: string) =>
    record(await request(path, { signal })).data
  const post = async (path: string, body: unknown) =>
    record(
      await request(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal,
      }),
    ).data
  return {
    /** Null while the Student may not learn yet, for example before placement. */
    list: async (): Promise<WordList | null> => {
      try {
        const answer = record(await get('student/words'))
        return {
          due: count(answer.due_count),
          words: list(answer.words).map((item) => ({
            ...word(item),
            stage: nullable(record(item).stage, count),
          })),
        }
      } catch (error) {
        if (error instanceof AppError && error.code === 'ROADMAP_NOT_AVAILABLE')
          return null
        throw error
      }
    },
    practice: async (): Promise<WordCard[]> =>
      list(record(await get('student/words/practice')).cards).map((item) => {
        const row = record(item)
        return {
          ...word(item),
          isNew: flag(row.is_new),
          question: oneOf(row.question, questionKinds),
          options: list(row.options).map((value) => {
            const option = record(value)
            return {
              id: text(option.id),
              word: text(option.word),
              meaning: text(option.meaning_vi),
            }
          }),
        }
      }),
    answer: async (id: string, attemptId: string, given: GivenAnswer) =>
      flag(
        record(
          await post(`student/words/${encodeURIComponent(id)}/answers`, {
            attempt_id: attemptId,
            ...('option_key' in given
              ? { choice: given.option_key }
              : // Saying "I do not know" still counts as an answer.
                { typed: ('typed' in given && given.typed.trim()) || '?' }),
          }),
        ).correct,
      ),
    gameWords: async (): Promise<Word[]> =>
      list(record(await get('student/word-games')).words).map(word),
    finishGame: (round: string, game: Game, words: number, correct: number) =>
      post('student/word-games', {
        round_id: round,
        game,
        word_count: words,
        correct_count: correct,
      }),
    adminWords: async (): Promise<AdminWord[]> =>
      list(await get('admin/words')).map((item) => {
        const row = record(item)
        return {
          ...word(item),
          lessonId: text(row.lesson_id),
          lesson: {
            en: text(row.lesson_title_en),
            vi: text(row.lesson_title_vi),
          },
          level: nullable(row.level, count),
          status: oneOf(row.status, ['DRAFT', 'APPROVED', 'RETIRED']),
        }
      }),
    approve: (ids: string[]) => post('admin/word-approvals', { word_ids: ids }),
  }
}
