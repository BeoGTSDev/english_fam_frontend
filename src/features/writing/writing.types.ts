/** The parent's questions about a text, in the order they are asked. */
export const checks = [
  'topic',
  'ideas',
  'sentences',
  'accuracy',
  'clear',
] as const
export type Check = (typeof checks)[number]
/** 0 = not yet, 1 = partly, 2 = well done. */
export type Marks = Record<Check, number>
export type PieceStatus = 'DRAFT' | 'SUBMITTED' | 'MARKED'
type Both = { en: string; vi: string }

export interface WritingTask {
  id: string
  grade: number
  title: Both
  skill: Both
  prompt: Both
  hints: Both[]
  minWords: number
  maxWords: number
}
export interface TaskSummary {
  id: string
  grade: number
  title: Both
  minWords: number
  maxWords: number
  status: PieceStatus | null
}
export interface Piece {
  id: string
  status: PieceStatus
  body: string
  marks: Marks | null
  comment: string | null
}
export interface TaskDetail {
  task: WritingTask
  hasMarker: boolean
  sampleAnswer: string | null
  /** The newest try first. */
  pieces: Piece[]
}
export interface PieceToMark extends Piece {
  studentName: string
  submittedAt: string
  task: WritingTask & { sampleAnswer: string }
}
export interface AdminTask extends WritingTask {
  sampleAnswer: string
  status: 'DRAFT' | 'APPROVED' | 'RETIRED'
}
