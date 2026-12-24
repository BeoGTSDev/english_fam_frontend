import type { Both } from '../learning'

export interface Word {
  id: string
  word: string
  meaning: string
  example: string
  picture: string | null
}
/** The stage is null until the student has answered the word once. */
export type LearnedWord = Word & { stage: number | null }
export interface WordList {
  due: number
  words: LearnedWord[]
}
export const questionKinds = ['MEANING', 'WORD', 'LISTEN', 'TYPE'] as const
export interface WordCard extends Word {
  isNew: boolean
  question: (typeof questionKinds)[number]
  options: { id: string; word: string; meaning: string }[]
}
export const games = ['PAIRS', 'LETTERS', 'LISTEN'] as const
export type Game = (typeof games)[number]
export type AdminWord = Word & {
  lessonId: string
  lesson: Both
  level: number | null
  status: 'DRAFT' | 'APPROVED' | 'RETIRED'
}
