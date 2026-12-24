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
import {
  checks,
  type AdminTask,
  type Marks,
  type Piece,
  type PieceToMark,
  type TaskDetail,
  type TaskSummary,
  type WritingTask,
} from '../writing.types'

const both = (row: Record<string, unknown>, name: string) => ({
  en: text(row[`${name}_en`]),
  vi: text(row[`${name}_vi`]),
})
const pieceStatus = (value: unknown) =>
  oneOf(value, ['DRAFT', 'SUBMITTED', 'MARKED'])
const task = (value: unknown): WritingTask => {
  const row = record(value)
  return {
    id: text(row.id),
    grade: count(row.school_grade),
    title: both(row, 'title'),
    skill: both(row, 'skill_name'),
    prompt: both(row, 'prompt'),
    hints: list(row.hints).map((item) => {
      const hint = record(item)
      return { en: text(hint.en), vi: text(hint.vi) }
    }),
    minWords: count(row.min_words),
    maxWords: count(row.max_words),
  }
}
const piece = (value: unknown): Piece => {
  const row = record(value)
  return {
    id: text(row.id),
    status: pieceStatus(row.status),
    body: text(row.body),
    marks: nullable(row.marks, (item) => {
      const marks = record(item)
      return Object.fromEntries(
        checks.map((check) => [check, count(marks[check])]),
      ) as Marks
    }),
    comment: nullable(row.comment, text),
  }
}
const detail = (value: unknown): TaskDetail => {
  const row = record(value)
  return {
    task: task(row.task),
    hasMarker: typeof row.has_marker === 'boolean' ? row.has_marker : invalid(),
    sampleAnswer: nullable(row.sample_answer, text),
    pieces: list(row.pieces).map(piece),
  }
}

export function createWritingApi(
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
  const own = (id: string) => `student/writing/${encodeURIComponent(id)}`
  return {
    /** Null while the Student may not learn yet, for example before placement. */
    tasks: async (): Promise<{
      grade: number
      tasks: TaskSummary[]
    } | null> => {
      try {
        const answer = record(await get('student/writing'))
        return {
          grade: count(answer.school_grade),
          tasks: list(answer.tasks).map((value) => {
            const row = record(value)
            return {
              id: text(row.id),
              grade: count(row.school_grade),
              title: both(row, 'title'),
              minWords: count(row.min_words),
              maxWords: count(row.max_words),
              status: nullable(row.status, pieceStatus),
            }
          }),
        }
      } catch (error) {
        if (error instanceof AppError && error.code === 'ROADMAP_NOT_AVAILABLE')
          return null
        throw error
      }
    },
    task: async (id: string) => detail(await get(own(id))),
    save: async (id: string, body: string, submit: boolean) =>
      detail(await post(own(id), { body, submit })),
    /** Texts of linked children: waiting ones first, then marked ones. */
    childrenPieces: async (): Promise<PieceToMark[]> =>
      list(await get('guardian/writing')).map((value) => {
        const row = record(value)
        return {
          ...piece(value),
          studentName: text(row.student_name),
          submittedAt: text(row.submitted_at),
          task: {
            ...task(row.task),
            sampleAnswer: text(record(row.task).sample_answer),
          },
        }
      }),
    mark: (id: string, marks: Marks, comment: string) =>
      post(`guardian/writing/${encodeURIComponent(id)}/marks`, {
        marks,
        comment: comment.trim() || null,
      }),
    adminTasks: async (): Promise<AdminTask[]> =>
      list(await get('admin/writing-tasks')).map((value) => {
        const row = record(value)
        return {
          ...task(value),
          sampleAnswer: text(row.sample_answer),
          status: oneOf(row.status, ['DRAFT', 'APPROVED', 'RETIRED']),
        }
      }),
    approve: (ids: string[]) =>
      post('admin/writing-task-approvals', { task_ids: ids }),
  }
}
