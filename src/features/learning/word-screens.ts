import { canRecognise } from '../../shared/ui/recognition'
import type { Word } from '../../shared/ui/WordLine'
import type { LessonScreen } from '../content'

/** One screen for each word: see the picture, say the word. Without speech recognition, choose it. */
export const wordScreens = (
  words: Word[],
  ask: (meaning: string) => string,
): LessonScreen[] => {
  const kind = canRecognise() || words.length < 2 ? 'say' : 'choose'
  return words.map((word, index) => ({
    step: 'wrap',
    title: null,
    text: null,
    lines: [],
    read: [],
    points: [],
    again: null,
    own: null,
    question: {
      kind,
      text: ask(word.meaning),
      english: null,
      picture: word.picture,
      listen: null,
      options:
        kind === 'say'
          ? []
          : words
              .filter(
                (_, other) => (other - index + words.length) % words.length < 3,
              )
              .map(({ id, word: name }) => ({
                key: id,
                text: name,
                right: id === word.id,
                why: null,
              })),
      answers: [word.word],
      hint: null,
      why: `${word.word}: ${word.meaning}. ${word.example}`,
    },
  }))
}
