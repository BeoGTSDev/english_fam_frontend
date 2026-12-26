import type { GivenAnswer, OpenPrompt } from '../../shared/question/answer'
import type { Word } from '../../shared/ui/WordLine'
import type { LessonScreen, LessonSection } from '../content'
import type { MasteryState } from '../progress'

export type Both = { en: string; vi: string }
export interface PathLesson {
  skillId: string
  domain: string
  level: number | null
  title: Both
  skill: Both
  mastery: MasteryState
  /** The last test of the lesson was passed. */
  passed: boolean
  sessionId: string | null
}
export interface PathItem extends PathLesson {
  id: string
  reason: string
  locked: boolean
}
export interface LearningPath {
  items: PathItem[]
  completed: PathLesson[]
}
export interface LessonSession {
  id: string
  finished: boolean
  title: Both
  summary: Both
  sections: LessonSection[]
  /** Empty for a lesson in the older, short form. */
  screens: LessonScreen[]
  /** Its words with a picture, to say at the end. */
  words: Word[]
}
export interface Choice {
  /** The activity in a lesson, or the review item in the review queue. */
  id: string
  text: string
  /** The English sentence the question is about. */
  about?: string | null
  listen: { text: string; rate: number } | null
  open: OpenPrompt | null
  options: { key: string; text: string }[]
  /** The question is in the language of the page, not in English. */
  textIn?: 'page'
  optionsIn?: 'vi'
}
export interface Feedback {
  correct: boolean
  correctKey: string
  explanation: Both | null
}
/** A question whose latest answer was wrong. */
export interface Mistake extends Choice {
  sessionId: string
  feedback: Feedback & { selectedKey: string }
}
export type Answers = Record<string, GivenAnswer>
export type TestKind = 'SHORT' | 'TERM'
export interface TestSummary {
  id: string
  kind: TestKind
  level: number
  questionCount: number
  /** Null until the test is finished. */
  correctCount: number | null
  finishedAt: string | null
  secondsLeft: number | null
}
export interface PracticeTest extends TestSummary {
  questions: (Choice & {
    domain: string
    given: GivenAnswer | null
    /** The lesson that teaches it comes along once the test is finished. */
    result: (Feedback & { skillId: string; title: Both }) | null
  })[]
}
export interface QuizSummary {
  questionCount: number
  correctCount: number
  passed: boolean
}
export interface Quiz {
  kind: 'QUIZ' | 'MASTERY_TEST'
  opensAt: string | null
  questions: Choice[]
  last: QuizSummary | null
}
export interface QuizResult extends QuizSummary {
  kind: 'QUIZ' | 'MASTERY_TEST'
  opensAt: string | null
  feedback: Record<string, Feedback & { selectedKey: string }>
}
