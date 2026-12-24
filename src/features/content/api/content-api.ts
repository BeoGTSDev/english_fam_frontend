import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { openAnswers } from '../../../shared/question/answer'
import {
  count,
  list,
  listeningScript,
  nullable,
  oneOf,
  readAll,
  record,
  text,
} from '../../../shared/api/parse'
import type {
  Area,
  ContentStatus,
  CurriculumVersion,
  Lesson,
  LessonExercise,
  LessonSummary,
  Option,
  PlacementSetup,
  Question,
  Skill,
} from '../content.types'
import { lessonSections } from '../lesson-content'

const status = (value: unknown): ContentStatus =>
  oneOf(value, [
    'DRAFT',
    'PENDING_REVIEW',
    'APPROVED',
    'PUBLISHED',
    'DEPRECATED',
  ])
const skill = (value: unknown): Skill => {
  const row = record(value)
  return {
    code: text(row.skill_code),
    en: text(row.name_en),
    vi: text(row.name_vi),
  }
}
const option = (value: unknown): Option => {
  const row = record(value)
  return { key: text(row.option_key), text: text(row.text) }
}
const question = (value: unknown): Question => {
  const row = record(value)
  return {
    versionId: text(row.version_id),
    code: text(row.question_code),
    level: nullable(row.difficulty, count),
    status: status(row.status),
    text: text(record(row.prompt_payload).text),
    listen: listeningScript(record(row.prompt_payload)),
    answers: openAnswers(record(row.prompt_payload)),
    options: list(row.options).map(option),
    correct: nullable(row.correct_option_key, text),
    skills: list(row.skills).map(skill),
  }
}
const lessonSummary = (value: unknown): LessonSummary => {
  const row = record(value)
  return {
    versionId: text(row.version_id),
    code: text(row.lesson_code),
    title: { en: text(row.title_en), vi: text(row.title_vi) },
    level: nullable(row.level, count),
    status: status(row.status),
    skills: list(row.skills).map(skill),
  }
}
const exercise = (value: unknown): LessonExercise => {
  const row = record(value)
  const prompt = record(row.prompt_payload)
  return {
    id: text(row.version_id),
    type: text(row.activity_type),
    text: text(prompt.text),
    listen: listeningScript(prompt),
    answers: openAnswers(prompt),
    options: list(row.options).map(option),
    correct: nullable(row.correct_option_key, text),
    explanation: nullable(prompt.explanation, (item) => {
      const both = record(item)
      return { en: text(both.en), vi: text(both.vi) }
    }),
  }
}
const lesson = (value: unknown): Lesson => {
  const row = record(value)
  return {
    ...lessonSummary(value),
    summary: { en: text(row.summary_en), vi: text(row.summary_vi) },
    sections: lessonSections(row.content_payload),
    exercises: list(row.activities).map(exercise),
  }
}
const placement = (value: unknown): PlacementSetup => {
  const row = record(value)
  const active = list(row.blueprints)
    .map(record)
    .find((item) => item.status === 'ACTIVE')
  const versions = active ? list(active.versions).map(record) : []
  return {
    ready: row.ready === true,
    areas: list(row.pool).map((item) => {
      const area = record(item)
      const levels = list(area.levels).map(record)
      const sum = (pick: (level: Record<string, unknown>) => number) =>
        levels.reduce((total, level) => total + pick(level), 0)
      return {
        area: text(area.domain),
        // Extra questions on one level cannot make up for a gap on another.
        approved: sum((level) =>
          Math.min(count(level.approved), count(level.required)),
        ),
        required: sum((level) => count(level.required)),
      }
    }),
    blueprintId: active ? text(active.id) : null,
    draftVersionId: nullable(
      versions.find((item) => item.status === 'DRAFT')?.id,
      text,
    ),
    open: versions.some((item) => item.status === 'APPROVED'),
  }
}
const curriculum = (value: unknown): CurriculumVersion => {
  const row = record(value)
  return {
    versionId: text(row.version_id),
    name: { en: text(row.name_en), vi: text(row.name_vi) },
    status: status(row.status),
    grades: list(row.grades).map((item) => {
      const grade = record(item)
      return {
        number: nullable(grade.grade_number, count),
        title: { en: text(grade.title_en), vi: text(grade.title_vi) },
        outcomes: list(grade.outcomes).map((entry) => {
          const outcome = record(entry)
          return {
            code: text(outcome.outcome_code),
            statement: {
              en: text(outcome.statement_en),
              vi: text(outcome.statement_vi),
            },
            skills: list(outcome.skills).map(skill),
          }
        }),
      }
    }),
  }
}

export function createContentApi(request: AuthorizedApiRequest) {
  const get = (path: string, signal?: AbortSignal) =>
    request<unknown>(path, { signal, cache: 'no-store' })
  const post = async (path: string, body: unknown, key: string) =>
    request<unknown>(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
  const readPlacement = async (signal?: AbortSignal) =>
    placement(record(await get('admin/assessment-blueprints', signal)).data)
  return {
    placementQuestions: (area: Area, signal?: AbortSignal) =>
      readAll(
        (path) => get(path, signal),
        `admin/questions?intended_use=HIGH_STAKES_ASSESSMENT&domain=${area}`,
        question,
      ),
    approveQuestions: (versionIds: string[], key: string) =>
      post('admin/question-approvals', { version_ids: versionIds }, key),
    placement: readPlacement,
    /** Continues from the server's state, so a repeated press finishes a half-done opening. */
    async openPlacement() {
      let setup = await readPlacement()
      if (setup.open) return
      if (!setup.blueprintId) {
        await post(
          'admin/assessment-blueprints',
          {
            blueprint_code: 'EFA-PLACEMENT-7-SKILLS',
            assessment_type: 'PLACEMENT',
          },
          crypto.randomUUID(),
        )
        setup = await readPlacement()
      }
      if (!setup.draftVersionId) {
        await post(
          `admin/assessment-blueprints/${text(setup.blueprintId)}/versions`,
          undefined,
          crypto.randomUUID(),
        )
        setup = await readPlacement()
      }
      await post(
        `admin/assessment-blueprint-versions/${text(setup.draftVersionId)}/approve`,
        undefined,
        crypto.randomUUID(),
      )
    },
    lessons: (signal?: AbortSignal) =>
      readAll((path) => get(path, signal), 'admin/lessons', lessonSummary),
    lesson: async (versionId: string, signal?: AbortSignal) =>
      lesson(
        record(
          await get(
            `admin/lesson-versions/${encodeURIComponent(versionId)}`,
            signal,
          ),
        ).data,
      ),
    releaseLesson: (versionId: string, key: string) =>
      post(
        `admin/lesson-versions/${encodeURIComponent(versionId)}/release`,
        undefined,
        key,
      ),
    /** All of these lessons are published, or none. */
    releaseLessons: (versionIds: string[], key: string) =>
      post('admin/lesson-releases', { version_ids: versionIds }, key),
    curricula: async (signal?: AbortSignal) =>
      list(
        record(record(await get('admin/curriculum/versions', signal)).data)
          .versions,
      ).map(curriculum),
    approveCurriculum: (versionId: string, key: string) =>
      post(
        `admin/curriculum/versions/${encodeURIComponent(versionId)}/approve`,
        undefined,
        key,
      ),
  }
}
