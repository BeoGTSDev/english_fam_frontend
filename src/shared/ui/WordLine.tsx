import { Speak } from './Speak'

export interface Word {
  id: string
  word: string
  meaning: string
  example: string
  picture: string | null
}

/** A word with its picture, meaning and sound; the example is optional. */
export function WordLine({
  word,
  example = false,
  listen,
}: {
  word: Word
  example?: boolean
  /** Names the button that reads it aloud. */
  listen: string
}) {
  return (
    <li className="flex items-center gap-3 px-[var(--row-x,1rem)] py-2.5">
      <span
        aria-hidden="true"
        className="w-10 shrink-0 text-center text-[2rem] leading-none"
      >
        {word.picture ?? (
          <span className="mx-auto grid size-10 place-items-center rounded-lg bg-hover text-base font-semibold text-ink-soft">
            {word.word[0]!.toUpperCase()}
          </span>
        )}
      </span>
      <span className="min-w-0 grow">
        <span
          lang="en"
          className={`block ${example ? 'text-xl font-bold' : 'font-semibold'}`}
        >
          {word.word}
        </span>
        <span
          lang="vi"
          className={`block ${example ? '' : 'text-sm text-ink-soft'}`}
        >
          {word.meaning}
        </span>
        {example && (
          <span lang="en" className="block text-[15px] text-ink-soft">
            {word.example}
          </span>
        )}
      </span>
      <Speak
        text={example ? `${word.word}. ${word.example}` : word.word}
        label={listen}
      />
    </li>
  )
}
