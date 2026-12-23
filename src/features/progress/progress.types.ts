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
  grade: number | null
  placementState: string
  nextStep: NextStep
  plan: PlanAction[]
  activity: Activity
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
  grade: number | null
  grades: {
    number: number
    total: number
    inProgress: number
    mastered: number
    outcomes: Outcome[]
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
