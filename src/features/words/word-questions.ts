import type { Choice, Feedback } from '../learning'
import type { WordsCopy } from './words.copy'
import type { Word, WordCard } from './words.types'

export const wordRate = 0.8
const plain = (word: Word) =>
  word.picture ? `${word.picture} ${word.meaning}` : word.meaning

/** The question of one word. Without an English voice nothing has to be heard. */
export function questionOf(
  card: WordCard,
  noVoice: boolean,
  c: WordsCopy,
): Choice {
  const kind = card.question === 'LISTEN' && noVoice ? 'WORD' : card.question
  const sound = noVoice ? null : { text: card.word, rate: wordRate }
  const meanings = kind === 'MEANING'
  return {
    id: card.id,
    text: {
      MEANING: c.ask.MEANING(card.word),
      WORD: c.ask.WORD(plain(card)),
      LISTEN: c.ask.LISTEN,
      TYPE: c.ask.TYPE(plain(card)),
    }[kind],
    textIn: 'page',
    listen: kind === 'MEANING' || kind === 'LISTEN' ? sound : null,
    open: kind === 'TYPE' ? { kind: 'write', exact: false } : null,
    options: card.options.map((option) => ({
      key: option.id,
      text: meanings ? option.meaning : option.word,
    })),
    ...(meanings ? { optionsIn: 'vi' as const } : {}),
  }
}

export const feedbackOf = (word: Word, correct: boolean): Feedback => {
  const line = `${word.word}: ${plain(word)}. ${word.example}`
  return {
    correct,
    correctKey: word.id,
    explanation: { en: line, vi: line },
  }
}
