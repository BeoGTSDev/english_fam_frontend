import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import {
  count,
  invalid,
  list,
  oneOf,
  record,
  text,
} from '../../shared/api/parse'
import type { ApprovalStatus } from '../../shared/approvals/ApprovalList'
import { AppError } from '../../shared/errors/app-error'
import { optionOf, type GivenAnswer } from '../../shared/question/answer'
import type { Both, Choice, Feedback } from '../learning'

export interface StoryTitle {
  id: string
  level: number
  title: Both
  picture: string
}
export interface Story extends StoryTitle {
  lines: Both[]
  questions: Choice[]
}
export type AdminStory = Omit<Story, 'questions'> & {
  status: ApprovalStatus
  questions: (Choice & { correct: string; explanation: Both })[]
}

const both = (row: Record<string, unknown>, name = ''): Both => ({
  en: text(row[`${name}en`]),
  vi: text(row[`${name}vi`]),
})
const flag = (value: unknown): boolean =>
  typeof value === 'boolean' ? value : invalid()
const heading = (value: unknown): StoryTitle => {
  const row = record(value)
  return {
    id: text(row.id),
    level: count(row.level),
    title: both(row, 'title_'),
    picture: text(row.picture),
  }
}
const question = (value: unknown): Choice => {
  const row = record(value)
  return {
    id: text(row.key),
    text: text(row.text),
    listen: null,
    open: null,
    options: list(row.options).map((item) => {
      const option = record(item)
      return { key: text(option.key), text: text(option.text) }
    }),
  }
}
const lines = (value: unknown) => list(value).map((item) => both(record(item)))

export function createStoriesApi(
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
    list: async () => {
      try {
        const answer = record(await get('student/stories'))
        return {
          level: count(answer.level),
          stories: list(answer.stories).map((item) => ({
            ...heading(item),
            read: flag(record(item).read),
          })),
        }
      } catch (error) {
        if (error instanceof AppError && error.code === 'ROADMAP_NOT_AVAILABLE')
          return null
        throw error
      }
    },
    story: async (id: string): Promise<Story> => {
      const row = record(await get(`student/stories/${encodeURIComponent(id)}`))
      return {
        ...heading(row),
        lines: lines(row.body),
        questions: list(row.questions).map(question),
      }
    },
    answer: async (
      id: string,
      questionKey: string,
      attemptId: string,
      given: GivenAnswer,
    ): Promise<Feedback> => {
      const row = record(
        await post(`student/stories/${encodeURIComponent(id)}/answers`, {
          attempt_id: attemptId,
          question_key: questionKey,
          option_key: optionOf(given),
        }),
      )
      return {
        correct: flag(row.correct),
        correctKey: text(row.correct_key),
        explanation: both(row, 'explanation_'),
      }
    },
    all: async (): Promise<AdminStory[]> =>
      list(await get('admin/stories')).map((item) => {
        const row = record(item)
        return {
          ...heading(row),
          lines: lines(row.body),
          status: oneOf(row.status, ['DRAFT', 'APPROVED', 'RETIRED']),
          questions: list(row.questions).map((value) => ({
            ...question(value),
            correct: text(record(value).correct),
            explanation: both(record(value), 'explanation_'),
          })),
        }
      }),
    approve: (ids: string[]) =>
      post('admin/story-approvals', { story_ids: ids }),
  }
}
