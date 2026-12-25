import {
  schoolGrades,
  type SchoolGrade,
} from '../../../shared/i18n/school-grade'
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
import {
  actionTypes,
  alertCodes,
  badgeCodes,
  masteryStates,
  nextSteps,
  placementStatuses,
  type Ability,
  type Activity,
  type AssignedStudent,
  type Both,
  type Coverage,
  type Homework,
  type HomeworkLesson,
  type LearningAlert,
  type Overview,
  type PlanAction,
  type Progress,
  type Results,
  type Rewards,
  type StudyDay,
  type Week,
} from '../progress.types'

const both = (row: Record<string, unknown>, name: string): Both => ({
  en: text(row[`${name}_en`]),
  vi: text(row[`${name}_vi`]),
})
const flag = (value: unknown): boolean =>
  typeof value === 'boolean' ? value : invalid()
const grade = (value: unknown) =>
  nullable(value, (item) => oneOf<SchoolGrade>(item, schoolGrades))
const day = (value: unknown): StudyDay => {
  const row = record(value)
  return {
    date: text(row.date),
    lessons: count(row.lessons_completed),
    answers: count(row.answers),
    correct: count(row.correct_answers),
    texts: count(row.texts_handed_in),
    words: count(row.words_answered),
    games: count(row.games_played),
    points: count(row.points),
    goal: count(row.goal),
    goalReached: flag(row.goal_reached),
  }
}
export const activity = (value: unknown): Activity => {
  const row = record(value)
  return {
    today: day(row.today),
    streak: count(row.streak_days),
    days: list(row.days).map(day),
    lastActiveOn: nullable(row.last_active_on, text),
  }
}
const rewards = (value: unknown): Rewards => {
  const row = record(value)
  return {
    stars: count(row.stars),
    // A badge that this version of the page does not know yet is left out.
    badges: list(row.badges).flatMap((item) => {
      const badge = record(item)
      const code = badgeCodes.find((name) => name === badge.code)
      if (!code) return []
      return {
        code,
        value: count(badge.value),
        target: count(badge.target),
        earned: flag(badge.earned),
      }
    }),
  }
}
const names = (value: unknown) =>
  list(value).map((item) => both(record(item), 'name'))
const week = (value: unknown): Week => {
  const row = record(value)
  return {
    startsOn: text(row.starts_on),
    endsOn: text(row.ends_on),
    studyDays: count(row.study_days),
    stars: count(row.stars),
    answers: count(row.answers),
    correct: count(row.correct_answers),
    texts: count(row.texts_handed_in),
    words: count(row.words_answered),
    days: list(row.days).map(day),
    lessons: list(row.lessons).map((item) => both(record(item), 'title')),
    strong: names(row.strong),
    toPractise: names(row.to_practise),
  }
}
const action = (value: unknown): PlanAction => {
  const row = record(value)
  return {
    id: text(row.id),
    type: oneOf(row.action_type, actionTypes),
    reason: text(row.reason_code),
    roadmapItemId: nullable(row.roadmap_item_id, text),
    sessionId: nullable(row.session_id, text),
    title: row.title_en === null ? null : both(row, 'title'),
    level: nullable(row.level, count),
    dueCount: nullable(row.due_count, count),
  }
}
export const overview = (value: unknown): Overview => {
  const row = record(value)
  const lessons = record(row.lessons)
  const mastery = record(row.mastery)
  return {
    studentId: text(row.student_id),
    name: typeof row.display_name === 'string' ? row.display_name : invalid(),
    grade: grade(row.school_grade),
    placementState: text(row.placement_state),
    nextStep: oneOf(row.next_step, nextSteps),
    plan: list(record(row.plan).actions).map(action),
    activity: activity(row.activity),
    rewards: rewards(row.rewards),
    wordsDue: count(row.words_due),
    reportDue: nullable(row.report_due, text),
    lessons: {
      completed: count(lessons.completed),
      available: count(lessons.available),
    },
    mastery: {
      learning: count(mastery.learning),
      needsReview: count(mastery.needs_review),
      mastered: count(mastery.mastered),
    },
  }
}
const progress = (value: unknown): Progress => {
  const row = record(value)
  return {
    activity: activity(row.activity),
    rewards: rewards(row.rewards),
    domains: list(row.domains).map((item) => {
      const domain = record(item)
      return {
        domain: text(domain.domain),
        total: count(domain.skill_count),
        withLesson: count(domain.lesson_count),
        counts: {
          MASTERED: count(domain.mastered),
          LEARNING: count(domain.learning),
          NEEDS_REVIEW: count(domain.needs_review),
          NOT_LEARNED: count(domain.not_learned),
        },
      }
    }),
    skills: list(row.skills).map((item) => {
      const skill = record(item)
      return {
        id: text(skill.skill_id),
        name: both(skill, 'name'),
        domain: text(skill.domain),
        state: oneOf(skill.state, masteryStates),
        accuracy: nullable(skill.recent_accuracy, count),
        observations: count(skill.observation_count),
      }
    }),
  }
}
const coverage = (value: unknown): Coverage => {
  const row = record(value)
  return {
    grade: grade(row.school_grade),
    grades: list(row.grades).map((item) => {
      const part = record(item)
      return {
        number: count(part.grade_number),
        total: count(part.outcome_count),
        inProgress: count(part.in_progress_count),
        mastered: count(part.mastered_count),
        outcomes: list(part.outcomes).map((entry) => {
          const outcome = record(entry)
          return {
            code: text(outcome.outcome_code),
            statement: both(outcome, 'statement'),
            status: oneOf(outcome.status, [
              'MASTERED',
              'IN_PROGRESS',
              'NOT_STARTED',
            ]),
            lessonAvailable: flag(outcome.lesson_available),
          }
        }),
      }
    }),
  }
}
const ability = (value: unknown): Ability => {
  const row = record(value)
  return {
    state: oneOf(row.state, [
      'NOT_ASSESSED',
      'PROCESSING',
      'VERIFIED',
      'RESTRICTED',
    ]),
    assessedAt: nullable(row.assessed_at, text),
    domains: list(row.domains).map((item) => {
      const domain = record(item)
      return {
        domain: text(domain.domain),
        band: nullable(domain.ability_band, text),
        confidence: oneOf(domain.confidence_status, ['HIGH', 'MEDIUM', 'LOW']),
        complete: flag(domain.coverage_complete),
      }
    }),
  }
}

const assigned = (value: unknown): AssignedStudent => {
  const row = record(value)
  return {
    id: text(row.student_id),
    name: typeof row.display_name === 'string' ? row.display_name : invalid(),
    grade: grade(row.school_grade),
    nextStep: oneOf(row.next_step, nextSteps),
    streak: count(row.streak_days),
    lastActiveOn: nullable(row.last_active_on, text),
    alertCount: count(row.alert_count) + count(row.failed_quiz_count),
    homework: count(row.open_homework_count),
    overdueHomework: count(row.overdue_homework_count),
    reportToRead: nullable(row.report_to_read, text),
  }
}
const lesson = (row: Record<string, unknown>) => ({
  lessonId: text(row.lesson_version_id),
  title: both(row, 'title'),
  domain: text(row.domain),
  level: nullable(row.level, count),
  locked: flag(row.locked),
})
const homework = (value: unknown): Homework => {
  const row = record(value)
  return {
    ...lesson(row),
    id: text(row.id),
    skillId: text(row.skill_id),
    dueOn: text(row.due_on),
    finishedAt: nullable(row.finished_at, text),
    late: flag(row.late),
    quiz: nullable(row.quiz, (item) => {
      const quiz = record(item)
      return {
        correct: count(quiz.correct_count),
        total: count(quiz.question_count),
      }
    }),
    roadmapItemId: nullable(row.roadmap_item_id ?? null, text),
    sessionId: nullable(row.session_id ?? null, text),
  }
}
const alert = (value: unknown): LearningAlert => {
  const row = record(value)
  return {
    code: oneOf(row.code, alertCodes),
    warning: oneOf(row.severity, ['INFO', 'WARNING']) === 'WARNING',
    days: nullable(row.days, count),
    count: nullable(row.count, count),
    skills: list(row.skills).map((item) => both(record(item), 'name')),
  }
}
const results = (value: unknown): Results => {
  const row = record(value)
  return {
    placements: list(row.placements).map((item) => {
      const placement = record(item)
      return {
        startedAt: text(placement.started_at),
        status: oneOf(placement.status, placementStatuses),
      }
    }),
    quizzes: list(row.quizzes).map((item) => {
      const quiz = record(item)
      return {
        kind: oneOf(quiz.kind, ['QUIZ', 'MASTERY_TEST']),
        title: both(quiz, 'title'),
        correct: count(quiz.correct_count),
        total: count(quiz.question_count),
        passed: flag(quiz.passed),
        at: text(quiz.submitted_at),
      }
    }),
    practiceTests: list(row.practice_tests).map((item) => {
      const test = record(item)
      return {
        kind: oneOf(test.kind, ['SHORT', 'TERM']),
        correct: count(test.correct_count),
        total: count(test.question_count),
        at: text(test.submitted_at),
      }
    }),
  }
}

export const assignedStudents = async (
  request: AuthorizedApiRequest,
  signal?: AbortSignal,
): Promise<AssignedStudent[]> =>
  list(record(await request('guardian/students', { signal })).data).map(
    assigned,
  )

/** The Student's own reads; a Guardian has the same shapes under another path. */
export function createProgressApi(
  request: AuthorizedApiRequest,
  signal?: AbortSignal,
  base = 'student',
) {
  const get = async (path: string) =>
    record(await request(`${base}/${path}`, { signal })).data
  const send = (path: string, body: object) =>
    request(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    })
  return {
    homework: async () => {
      const row = record(await get('homework'))
      return {
        open: list(row.open).map(homework),
        finished: list(row.finished).map(homework),
      }
    },
    /** What a Guardian can choose from, in the order of the path. */
    homeworkLessons: async (): Promise<HomeworkLesson[]> =>
      list(record(await get('homework/lessons')).lessons).map((item) => {
        const row = record(item)
        return {
          ...lesson(row),
          dueOn: nullable(row.homework, (set) => text(record(set).due_on)),
        }
      }),
    /** Setting a lesson again moves its date. */
    setHomework: (lessonIds: string[], dueOn: string) =>
      send(`${base}/homework`, {
        lesson_version_ids: lessonIds,
        due_on: dueOn,
      }),
    removeHomework: (id: string) =>
      send(`guardian/homework/${encodeURIComponent(id)}/remove`, {}),
    home: async () => overview(await get('home')),
    overview: async () => overview(await get('overview')),
    progress: async () => progress(await get('progress')),
    coverage: async () => coverage(await get('curriculum-coverage')),
    ability: async () => ability(await get('ability')),
    alerts: async () => list(record(await get('alerts')).alerts).map(alert),
    weeks: async () => list(record(await get('weeks')).weeks).map(week),
    reminder: async () => {
      const row = record(
        record(await request('student/reminder', { signal })).data,
      )
      return {
        time: nullable(row.time, text),
        followTimetable: row.follow_timetable === true,
        /** Fingerprints of the devices that ring. */
        devices: list(row.devices ?? []).map(text),
        publicKey: text(row.public_key),
      }
    },
    /** A time and the address of this device, or null to stop every reminder. */
    setReminder: async (
      reminder: {
        time: string
        follow_timetable: boolean
        endpoint: string
      } | null,
    ) => {
      await request('student/reminder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reminder ?? { time: null }),
      })
    },
    setGoal: async (points: number) => {
      await send(`${base}/daily-goal`, { points })
    },
    results: async () => results(await get('assessments')),
  }
}
