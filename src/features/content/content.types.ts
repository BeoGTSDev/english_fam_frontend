export type ContentStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'DEPRECATED'
export type Area = 'VOC' | 'GRM' | 'REA' | 'LIS' | 'PRO' | 'SPK' | 'WRI'
export const areas: readonly Area[] = [
  'VOC',
  'GRM',
  'REA',
  'LIS',
  'PRO',
  'SPK',
  'WRI',
]

export interface Skill {
  code: string
  en: string
  vi: string
}
export interface Option {
  key: string
  text: string
}
export interface Question {
  versionId: string
  code: string
  level: number | null
  status: ContentStatus
  text: string
  listen: { text: string; rate: number } | null
  /** The answers that count as right when the Student speaks or types. */
  answers: string[] | null
  options: Option[]
  correct: string | null
  skills: Skill[]
}
export interface LessonSection {
  heading: { en: string; vi: string }
  body: { en: string; vi: string }
  examples: { en: string; vi: string }[]
}
export interface LessonLine {
  who: string | null
  en: string
  vi: string
  picture: string | null
  /** The common mistake, shown crossed out above the right sentence. */
  wrong: string | null
  note: string | null
  paragraph: boolean
}
export interface StepQuestion {
  kind: 'choose' | 'type' | 'say'
  text: string
  english: string | null
  picture: string | null
  listen: { text: string; rate: number } | null
  options: { key: string; text: string; right: boolean; why: string | null }[]
  answers: string[]
  hint: string | null
  why: string
}
/** One small part of a lesson in the six-step form. */
export interface LessonScreen {
  step: 'warmup' | 'model' | 'idea' | 'practice' | 'own' | 'wrap'
  title: string | null
  text: string | null
  lines: LessonLine[]
  /** A reading text, also there to look back at under a question. */
  read: LessonLine[]
  /** What to remember, or what to check in one's own work. */
  points: string[]
  question: StepQuestion | null
  /** The same idea said more simply, after a second wrong answer. */
  again: LessonScreen | null
  own: { frame: string; sample: string; typed: boolean } | null
}
export interface LessonSummary {
  versionId: string
  code: string
  title: { en: string; vi: string }
  level: number | null
  status: ContentStatus
  skills: Skill[]
}
export interface LessonExercise {
  id: string
  type: string
  text: string
  listen: { text: string; rate: number } | null
  /** The answers that count as right when the Student speaks or types. */
  answers: string[] | null
  options: Option[]
  correct: string | null
  explanation: { en: string; vi: string } | null
}
export interface Lesson extends LessonSummary {
  summary: { en: string; vi: string }
  sections: LessonSection[]
  /** Empty for a lesson in the older, short form. */
  screens: LessonScreen[]
  exercises: LessonExercise[]
}
export interface PlacementSetup {
  ready: boolean
  areas: { area: string; approved: number; required: number }[]
  blueprintId: string | null
  draftVersionId: string | null
  open: boolean
}
export interface CurriculumVersion {
  versionId: string
  name: { en: string; vi: string }
  status: ContentStatus
  grades: {
    number: number | null
    title: { en: string; vi: string }
    outcomes: {
      code: string
      statement: { en: string; vi: string }
      skills: Skill[]
    }[]
  }[]
}
