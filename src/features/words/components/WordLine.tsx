import { Speak } from '../../../shared/ui/Speak'
import type { WordsCopy } from '../words.copy'
import type { Word } from '../words.types'

/** A word with its picture, meaning and sound; the example is optional. */
export function WordLine({
  word,
  example = false,
  c,
}: {
  word: Word
  example?: boolean
  c: WordsCopy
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
        label={c.listen}
      />
    </li>
  )
}
