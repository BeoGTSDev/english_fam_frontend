import type { Word } from '../../shared/ui/WordLine'
import type { Both } from '../learning'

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
  /** Null for an everyday word that no lesson teaches. */
  lessonId: string | null
  lesson: Both | null
  level: number | null
  status: 'DRAFT' | 'APPROVED' | 'RETIRED'
}
export type { Word }
