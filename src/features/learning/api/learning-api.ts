import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import {
  count,
  invalid,
  list,
  listeningScript,
  nullable,
  oneOf,
  record,
  text,
} from '../../../shared/api/parse'
import {
  givenAnswer,
  openPrompt,
  type GivenAnswer,
} from '../../../shared/question/answer'
import { parseWord } from '../../../shared/dictionary/dictionary'
import { AppError } from '../../../shared/errors/app-error'
import { lessonScreens, lessonSections } from '../../content'
import type {
  Answers,
  Both,
  Choice,
  Feedback,
  LearningPath,
  LessonSession,
  Mistake,
  PathLesson,
  PracticeTest,
  Quiz,
  QuizResult,
  QuizSummary,
  TestKind,
  TestSummary,
} from '../learning.types'

const both = (row: Record<string, unknown>, name: string): Both => ({
  en: text(row[`${name}_en`]),
  vi: text(row[`${name}_vi`]),
})
const flag = (value: unknown): boolean =>
  typeof value === 'boolean' ? value : invalid()
const quizKind = (value: unknown) => oneOf(value, ['QUIZ', 'MASTERY_TEST'])
const pathLesson = (value: unknown): PathLesson => {
  const row = record(value)
  return {
    skillId: text(row.skill_id),
    domain: text(row.domain),
    level: nullable(row.level, count),
    title: both(row, 'title'),
    skill: both(row, 'skill_name'),
    mastery: oneOf(row.mastery_state, [
      'NOT_LEARNED',
      'LEARNING',
      'NEEDS_REVIEW',
      'MASTERED',
    ]),
    passed: row.test_passed !== false,
    sessionId: nullable(row.session_id, text),
  }
}
const choice = (id: unknown, value: unknown): Choice => {
  const row = record(value)
  return {
    id: text(id),
    text: text(record(row.prompt).text),
    listen: listeningScript(record(row.prompt)),
    open: openPrompt(record(row.prompt)),
    options: list(row.options).map((item) => {
      const option = record(item)
      return { key: text(option.option_key), text: text(option.text) }
    }),
  }
}
const feedback = (value: unknown): Feedback => {
  const row = record(value)
  return {
    correct: flag(row.correct),
    correctKey: text(row.correct_option_key),
    explanation: nullable(row.explanation, (item) => {
      const words = record(item)
      return { en: text(words.en), vi: text(words.vi) }
    }),
  }
}
/** What was answered, together with what is right. */
const result = (row: Record<string, unknown>) => ({
  ...feedback(row),
  selectedKey: text(row.selected_option_key),
})
const testKind = (value: unknown): TestKind => oneOf(value, ['SHORT', 'TERM'])
const testSummary = (row: Record<string, unknown>): TestSummary => ({
  id: text(row.id),
  kind: testKind(row.kind),
  level: count(row.level),
  questionCount: count(row.question_count),
  correctCount: nullable(row.correct_count, count),
  finishedAt: nullable(row.finished_at, text),
  secondsLeft: nullable(row.seconds_left, count),
})
const practiceTest = (value: unknown): PracticeTest => {
  const row = record(value)
  return {
    ...testSummary(row),
    questions: list(row.questions).map((value) => {
      const item = record(value)
      return {
        ...choice(record(item.question).question_version_id, item.question),
        domain: text(item.domain),
        given: nullable(item.given, givenAnswer),
        result: nullable(item.result, (marked) => ({
          ...feedback(marked),
          skillId: text(record(marked).skill_id),
          title: both(record(marked), 'title'),
        })),
      }
    }),
  }
}
/** Null while the Student has no path yet, for example before placement. */
const withPath = async <T>(load: () => Promise<T>) => {
  try {
    return await load()
  } catch (error) {
    if (error instanceof AppError && error.code === 'ROADMAP_NOT_AVAILABLE')
      return null
    throw error
  }
}
/** Answers as the server takes them, each with the name of its question. */
const answerRows = (answers: Answers, name: string) =>
  Object.entries(answers).map(([id, answer]) => ({ [name]: id, ...answer }))
const quizSummary = (value: unknown): QuizSummary => {
  const row = record(value)
  return {
    questionCount: count(row.question_count),
    correctCount: count(row.correct_count),
    passed: flag(row.passed),
  }
}
const lessonSession = (value: unknown): LessonSession => {
  const row = record(value)
  const lesson = record(row.lesson)
  return {
    id: text(row.session_id),
    finished: oneOf(row.status, ['IN_PROGRESS', 'COMPLETED']) === 'COMPLETED',
    title: both(lesson, 'title'),
    summary: both(lesson, 'summary'),
    sections: lessonSections(lesson.content_payload),
    screens: lessonScreens(lesson.content_payload),
    // Missing while an older server answers.
    words: list(lesson.words ?? []).map(parseWord),
  }
}

export function createLearningApi(
  request: AuthorizedApiRequest,
  signal?: AbortSignal,
) {
  const get = async (path: string) =>
    record(await request(`student/${path}`, { signal })).data
  const post = async (path: string, body: unknown) =>
    record(
      await request(`student/${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal,
      }),
    ).data
  const session = (id: string) => `learning-sessions/${encodeURIComponent(id)}`
  const sendTest = (id: string, answers: Answers, finish: boolean) =>
    post(`practice-tests/${encodeURIComponent(id)}`, {
      finish,
      answers: answerRows(answers, 'question_version_id'),
    })
  return {
    path: async (): Promise<LearningPath | null> => {
      const found = await withPath(() => get('roadmap'))
      if (!found) return null
      const row = record(found)
      return {
        items: list(row.items).map((value) => {
          const item = record(value)
          return {
            ...pathLesson(value),
            id: text(item.id),
            reason: text(item.reason_code),
            locked: oneOf(item.status, ['READY', 'LOCKED']) === 'LOCKED',
          }
        }),
        completed: list(row.completed).map(pathLesson),
      }
    },
    start: async (roadmapItemId: string) =>
      lessonSession(
        await post('learning-sessions', { roadmap_item_id: roadmapItemId }),
      ),
    lesson: async (id: string) => lessonSession(await get(session(id))),
    finishLesson: async (id: string) => {
      await post(`${session(id)}/complete`, {})
    },
    practice: async (id: string): Promise<Choice[]> =>
      list(record(await get(`${session(id)}/practice`)).activities).map(
        (value) => {
          const row = record(value)
          return choice(row.activity_version_id, row.question)
        },
      ),
    answerPractice: async (
      id: string,
      activityId: string,
      attemptId: string,
      answer: GivenAnswer,
    ) =>
      feedback(
        await post(
          `${session(id)}/practice/${encodeURIComponent(activityId)}`,
          { attempt_id: attemptId, ...answer },
        ),
      ),
    reviews: async (): Promise<Choice[]> =>
      list(await get('review-queue?page_size=50')).map((value) => {
        const row = record(value)
        return choice(row.review_item_id, row.question)
      }),
    /** The newest mistakes, and how many there are in all. */
    mistakes: async (): Promise<{ total: number; items: Mistake[] }> => {
      const row = record(await get('mistakes'))
      return {
        total: count(row.total),
        items: list(row.items).map((value) => {
          const item = record(value)
          return {
            ...choice(item.activity_version_id, item.question),
            sessionId: text(item.session_id),
            feedback: result(item),
          }
        }),
      }
    },
    answerReview: async (
      reviewId: string,
      attemptId: string,
      answer: GivenAnswer,
    ) =>
      feedback(
        await post(`review-queue/${encodeURIComponent(reviewId)}/complete`, {
          attempt_id: attemptId,
          ...answer,
        }),
      ),
    tests: async () => {
      const found = await withPath(() => get('practice-tests'))
      if (!found) return null
      const row = record(found)
      return {
        level: count(row.level),
        kinds: list(row.kinds).map((value) => {
          const item = record(value)
          return {
            kind: testKind(item.kind),
            minutes: count(item.minutes),
            questionCount: count(item.question_count),
          }
        }),
        /** The newest first; at most one is still open. */
        items: list(row.tests).map((item) => testSummary(record(item))),
      }
    },
    startTest: async (kind: TestKind) =>
      practiceTest(await post('practice-tests', { kind })),
    test: async (id: string) =>
      practiceTest(await get(`practice-tests/${encodeURIComponent(id)}`)),
    /** Keeps these answers beside the earlier ones; says whether the test has ended. */
    saveTest: async (id: string, answers: Answers) =>
      testSummary(record(await sendTest(id, answers, false))).finishedAt !==
      null,
    finishTest: async (id: string, answers: Answers) =>
      practiceTest(await sendTest(id, answers, true)),
    quiz: async (id: string): Promise<Quiz> => {
      const row = record(await get(`${session(id)}/quiz`))
      return {
        kind: quizKind(row.kind),
        opensAt: nullable(row.mastery_test_opens_at, text),
        questions: list(row.questions).map((value) => {
          const item = record(value)
          return choice(item.activity_version_id, item.question)
        }),
        last: nullable(row.last_result, quizSummary),
      }
    },
    submitQuiz: async (
      id: string,
      submissionId: string,
      answers: Answers,
    ): Promise<QuizResult> => {
      const row = record(
        await post(`${session(id)}/quiz`, {
          submission_id: submissionId,
          answers: answerRows(answers, 'activity_version_id'),
        }),
      )
      return {
        ...quizSummary(row),
        kind: quizKind(row.kind),
        opensAt: nullable(row.mastery_test_opens_at, text),
        feedback: Object.fromEntries(
          list(row.results).map((value) => {
            const item = record(value)
            return [text(item.activity_version_id), result(item)]
          }),
        ),
      }
    },
  }
}
export type LearningApi = ReturnType<typeof createLearningApi>
