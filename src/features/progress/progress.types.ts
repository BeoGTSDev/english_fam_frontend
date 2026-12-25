import type { SchoolGrade } from '../../shared/i18n/school-grade'
export type Both = { en: string; vi: string }
export const masteryStates = [
  'MASTERED',
  'LEARNING',
  'NEEDS_REVIEW',
  'NOT_LEARNED',
] as const
export type MasteryState = (typeof masteryStates)[number]

export interface StudyDay {
  date: string
  lessons: number
  answers: number
  correct: number
  texts: number
  words: number
  games: number
  points: number
  goal: number
  goalReached: boolean
}
export const badgeCodes = [
  'FIRST_LESSON',
  'STREAK_3',
  'FIRST_TEXT',
  'WORDS_50',
  'STREAK_7',
  'LESSONS_10',
  'STARS_10',
  'CORRECT_100',
  'WORDS_300',
  'STREAK_30',
  'STARS_50',
  'CORRECT_500',
] as const
export type BadgeCode = (typeof badgeCodes)[number]
export interface EarnedBadge {
  code: BadgeCode
  value: number
  target: number
  earned: boolean
}
export interface Rewards {
  stars: number
  badges: EarnedBadge[]
}
export interface Week {
  startsOn: string
  endsOn: string
  studyDays: number
  stars: number
  answers: number
  correct: number
  texts: number
  words: number
  days: StudyDay[]
  lessons: Both[]
  strong: Both[]
  toPractise: Both[]
}
export interface Activity {
  today: StudyDay
  streak: number
  days: StudyDay[]
  lastActiveOn: string | null
}
export const actionTypes = [
  'LESSON',
  'PRACTICE',
  'QUIZ',
  'MASTERY_TEST',
  'REVIEW',
] as const
export type ActionType = (typeof actionTypes)[number]
export interface PlanAction {
  id: string
  type: ActionType
  reason: string
  roadmapItemId: string | null
  sessionId: string | null
  title: Both | null
  level: number | null
  dueCount: number | null
}
export const nextSteps = [
  'PLACEMENT',
  'PLACEMENT_NOT_OPEN',
  'WAITING_RESULT',
  'UNDER_REVIEW',
  'NO_LESSONS',
  'LEARN',
] as const
export type NextStep = (typeof nextSteps)[number]
export interface Overview {
  studentId: string
  name: string
  grade: SchoolGrade | null
  placementState: string
  nextStep: NextStep
  plan: PlanAction[]
  activity: Activity
  rewards: Rewards
  /** Words waiting in the vocabulary review. */
  wordsDue: number
  /** The Monday of a weekly report that can be handed in now. */
  reportDue: string | null
  lessons: { completed: number; available: number }
  mastery: { learning: number; needsReview: number; mastered: number }
}
export interface DomainProgress {
  domain: string
  total: number
  withLesson: number
  counts: Record<MasteryState, number>
}
export interface SkillProgress {
  id: string
  name: Both
  domain: string
  state: MasteryState
  accuracy: number | null
  observations: number
}
export interface Progress {
  activity: Activity
  rewards: Rewards
  domains: DomainProgress[]
  skills: SkillProgress[]
}
export interface Outcome {
  code: string
  statement: Both
  status: 'MASTERED' | 'IN_PROGRESS' | 'NOT_STARTED'
  lessonAvailable: boolean
}
export interface Coverage {
  grade: SchoolGrade | null
  grades: {
    number: number
    total: number
    inProgress: number
    mastered: number
    outcomes: Outcome[]
  }[]
}
export interface AssignedStudent {
  id: string
  name: string
  grade: SchoolGrade | null
  nextStep: NextStep
  streak: number
  lastActiveOn: string | null
  /** Including quizzes that were not passed lately. */
  alertCount: number
  homework: number
  overdueHomework: number
  /** The Monday of a weekly report that waits for a comment. */
  reportToRead: string | null
}
/** A lesson of the child's path that a parent wants done by a day. */
export interface HomeworkLesson {
  lessonId: string
  title: Both
  domain: string
  level: number | null
  locked: boolean
  /** Null while it is not homework yet. */
  dueOn: string | null
}
export interface Homework extends HomeworkLesson {
  id: string
  skillId: string
  dueOn: string
  finishedAt: string | null
  late: boolean
  quiz: { correct: number; total: number } | null
  /** To open it; only the student gets these. */
  roadmapItemId: string | null
  sessionId: string | null
}
export const alertCodes = [
  'PLACEMENT_WAITING',
  'PLACEMENT_UNDER_REVIEW',
  'NOT_STARTED',
  'INACTIVE',
  'LOW_ACCURACY',
  'SKILLS_NEED_REVIEW',
  'REVIEWS_OVERDUE',
] as const
export interface LearningAlert {
  code: (typeof alertCodes)[number]
  warning: boolean
  days: number | null
  count: number | null
  skills: Both[]
}
export const placementStatuses = [
  'IN_PROGRESS',
  'PROCESSING',
  'COMPLETED',
  'UNDER_REVIEW',
  'NOT_COUNTED',
] as const
export interface Results {
  placements: {
    startedAt: string
    status: (typeof placementStatuses)[number]
  }[]
  quizzes: {
    kind: 'QUIZ' | 'MASTERY_TEST'
    title: Both
    correct: number
    total: number
    passed: boolean
    at: string
  }[]
  /** Tests at the school grade, which nobody passes or fails. */
  practiceTests: {
    kind: 'SHORT' | 'TERM'
    correct: number
    total: number
    at: string
  }[]
}
export interface Ability {
  state: 'NOT_ASSESSED' | 'PROCESSING' | 'VERIFIED' | 'RESTRICTED'
  assessedAt: string | null
  domains: {
    domain: string
    band: string | null
    confidence: 'HIGH' | 'MEDIUM' | 'LOW'
    complete: boolean
  }[]
}
