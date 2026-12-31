import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import {
  count,
  list,
  nullable,
  oneOf,
  record,
  text,
} from '../../../shared/api/parse'

import {
  givenMarks,
  longTask,
  type Marks,
} from '../../../shared/question/answer'

export type FormRules = {
  /** `IELTS` is one whole set in the style of that test. */
  kind: 'GRADE' | 'GENERAL' | 'IELTS'
  counts: Record<string, number>
  easier: number
  harder: number
  per_topic: number
  skip_met: boolean
  /** One longer text and one longer talk, marked by the Admin. */
  long: boolean
}
export type TestPlan = {
  name: string
  opens_at: string
  last_entry_at: string
  duration_minutes: number
  rejoin_minutes: number
  form_rules: FormRules
  student_ids: string[]
}
export type Decision = 'verify' | 'invalidate' | 'authorize-retest'
export type StudentAction =
  | { action: 'let-in' | 'end' }
  | { action: 'add-time'; minutes: number }
  | ({ action: 'mark'; version_id: string } & Marks)
  | { action: 'decide'; decision: Decision; reason: string }

const shared = (r: Record<string, unknown>) => ({
  id: text(r.id),
  name: text(r.name),
  opens_at: text(r.opens_at),
  last_entry_at: text(r.last_entry_at),
  duration_minutes: count(r.duration_minutes),
  rejoin_minutes: count(r.rejoin_minutes),
  locked_at: nullable(r.locked_at, text),
  cancelled_at: nullable(r.cancelled_at, text),
  published_at: nullable(r.published_at, text),
})
const summary = (value: unknown) => {
  const r = record(value)
  return {
    ...shared(r),
    students: count(r.students),
    begun: count(r.begun),
    running: count(r.running),
  }
}
export type SessionSummary = ReturnType<typeof summary>

const rules = (value: unknown): FormRules => {
  const r = record(value)
  return {
    kind: oneOf(r.kind, ['GRADE', 'GENERAL', 'IELTS']),
    counts: Object.fromEntries(
      Object.entries(record(r.counts)).map(([key, n]) => [key, count(n)]),
    ),
    easier: count(r.easier),
    harder: count(r.harder),
    per_topic: count(r.per_topic),
    skip_met: r.skip_met === true,
    long: r.long === true,
  }
}
const question = (value: unknown) => {
  const r = record(value)
  return {
    version_id: text(r.version_id),
    domain: text(r.domain),
    level: count(r.level),
    text: text(r.text),
    script: nullable(r.script, text),
    options: list(r.options).map((item) => {
      const o = record(item)
      return { key: text(o.option_key), text: text(o.text) }
    }),
    right: list(r.right).map(text),
    task: r.task ? longTask(r.task) : null,
  }
}
export type FormQuestion = ReturnType<typeof question>
const form = (value: unknown) => {
  const r = record(value)
  return {
    id: text(r.id),
    base_level: count(r.base_level),
    minutes: count(r.minutes),
    questions: list(r.questions).map(question),
    shortages: list(r.shortages).map((item) => {
      const s = record(item)
      return {
        domain: text(s.domain),
        level: count(s.level),
        missing: count(s.missing),
      }
    }),
  }
}
export type TestForm = ReturnType<typeof form>
const progress = (value: unknown) => {
  const r = record(value)
  return {
    student_id: text(r.student_id),
    student_name: text(r.student_name),
    form_id: nullable(r.form_id, text),
    exam_session_id: nullable(r.exam_session_id, text),
    status: nullable(r.status, text),
    expires_at: nullable(r.expires_at, text),
    answered: count(r.answered),
    correct: count(r.correct),
    asked: count(r.asked),
    at_question: nullable(r.at_question, count),
    warnings: count(r.warnings),
    decision: nullable(r.decision, text),
    decision_reason: nullable(r.decision_reason, text),
  }
}
export type Progress = ReturnType<typeof progress>
const marked = (value: unknown) => {
  const r = record(value)
  return {
    ...progress(value),
    clean: r.clean === true,
    domains: list(r.domains).map((item) => {
      const d = record(item)
      return {
        domain: text(d.domain),
        level: nullable(d.difficulty_level, count),
        complete: d.coverage_complete === true,
      }
    }),
    answers: list(r.answers).map((item) => {
      const a = record(item)
      return {
        version_id: text(a.version_id),
        option_key: nullable(a.option_key, text),
        // Empty words mean "I don't know".
        words: nullable(a.words, String),
        marks: a.marks ? givenMarks(a.marks) : null,
        correct: a.correct === null ? null : a.correct === true,
      }
    }),
  }
}
export type MarkedStudent = ReturnType<typeof marked>
const detail = (value: unknown) => {
  const r = record(value)
  return {
    ...shared(r),
    form_rules: rules(r.form_rules),
    forms: list(r.forms).map(form),
    // An erased account leaves an empty place in a published record.
    students: list(r.students)
      .filter((item) => record(item).erased !== true)
      .map(marked),
    log: list(r.log).map((item) => {
      const l = record(item)
      return {
        kind: text(l.kind),
        at: text(l.at),
        minutes: nullable(l.minutes, count),
        student_id: nullable(l.student_id, text),
        actor_name: text(l.actor_name),
      }
    }),
  }
}
export type SessionDetail = ReturnType<typeof detail>
const candidate = (value: unknown) => {
  const r = record(value)
  return {
    id: text(r.student_id),
    name: text(r.student_name),
    grade: nullable(r.school_grade, text),
    household: nullable(r.household_name, text),
    planned: r.planned === true,
  }
}
export type Candidate = ReturnType<typeof candidate>
const watched = (value: unknown) => {
  const r = record(value)
  return {
    ...progress(value),
    shared: nullable(r.shared, (item) => {
      const s = record(item)
      return {
        camera: s.camera_on === true,
        screen: s.screen_on === true,
        second: s.second_screen === true,
      }
    }),
    offer: nullable(r.offer, text),
    camera: nullable(r.camera, text),
    screen: nullable(r.screen, text),
  }
}
export type WatchedStudent = ReturnType<typeof watched>

/** Planning, watching, marking and publishing tests: Admin only. */
export function createTestAdminApi(
  request: AuthorizedApiRequest,
  signal?: AbortSignal,
) {
  const send = async (
    path: string,
    body?: unknown,
    key?: string,
    method = 'POST',
  ) =>
    record(
      record(
        await request<unknown>(
          `admin/test-sessions${path}`,
          body === undefined
            ? { signal, cache: 'no-store' }
            : {
                method,
                signal,
                headers: {
                  'Content-Type': 'application/json',
                  ...(key ? { 'Idempotency-Key': key } : {}),
                },
                body: JSON.stringify(body),
              },
        ),
      ).data,
    )
  const at = (id: string) => `/${encodeURIComponent(id)}`
  const save = async (id: string | null, plan: TestPlan, key: string) =>
    text((await send(id ? at(id) : '', plan, key, id ? 'PUT' : 'POST')).id)
  const step = (id: string, name: string, body: unknown, key: string) =>
    send(`${at(id)}/${name}`, body, key)
  return {
    sessions: async () => {
      const r = await send('')
      const space = record(r.space)
      return {
        items: list(r.items).map(summary),
        space: { used: count(space.used), all: count(space.all) },
      }
    },
    candidates: async (except: string | null) =>
      list(
        (await send(`/candidates${except ? `?except=${except}` : ''}`)).items,
      ).map(candidate),
    session: async (id: string) => detail(await send(at(id))),
    save,
    /** New times for a locked session. It is locked again even when they are refused. */
    move: async (id: string, plan: TestPlan, key: string) => {
      await step(id, 'lock', { locked: false }, crypto.randomUUID())
      try {
        return await save(id, plan, key)
      } finally {
        await step(id, 'lock', { locked: true }, crypto.randomUUID())
      }
    },
    /** One step of the whole session, such as `lock` or `publish`. */
    step,
    act: (id: string, student: string, body: StudentAction, key: string) =>
      send(`${at(id)}/students/${encodeURIComponent(student)}`, body, key),
    unlock: (code: string) => send('/unlock', { code }),
    live: async (
      id: string,
      body: {
        viewer: string
        answers: { viewer: string; sdp: string }[]
        pictures: string[]
      },
    ) => list((await send(`${at(id)}/live`, body)).students).map(watched),
    recordings: async (id: string, student: string) =>
      list(
        (
          await send(
            `${at(id)}/students/${encodeURIComponent(student)}/recordings`,
          )
        ).items,
      ).map((item) => {
        const r = record(item)
        return {
          kind: text(r.kind),
          recorded_at: text(r.recorded_at),
          url: text(r.url),
        }
      }),
  }
}
export type TestAdminApi = ReturnType<typeof createTestAdminApi>
