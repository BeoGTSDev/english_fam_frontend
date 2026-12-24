import { useEffect, useRef, useState } from 'react'
import { Speak } from '../../../shared/ui/Speak'
import { Button, focusRing } from '../../../shared/ui/ui'
import type { WordsCopy } from '../words.copy'
import type { Word } from '../words.types'

const tile = `grid h-12 w-10 place-items-center rounded-xl border-2 text-xl font-bold transition-colors ${focusRing}`

/** Tap the letters in order. The word counts as right on the first try. */
export function LettersGame({
  word,
  letters,
  last,
  onDone,
  c,
}: {
  word: Word
  /** The letters of the word in another order. */
  letters: string[]
  last: boolean
  onDone: (correct: boolean) => void
  c: WordsCopy
}) {
  const [placed, setPlaced] = useState<number[]>([])
  const [missed, setMissed] = useState(false)
  const [state, setState] = useState<'play' | 'wrong' | 'right' | 'shown'>(
    'play',
  )
  const next = useRef<HTMLDivElement>(null)
  const over = state === 'right' || state === 'shown'
  useEffect(() => {
    if (over) next.current?.querySelector('button')?.focus()
  }, [over])
  const place = (index: number) => {
    const now = [...placed, index]
    setState('play')
    if (now.length < letters.length) return setPlaced(now)
    if (now.map((item) => letters[item]).join('') === word.word) {
      setPlaced(now)
      setState('right')
    } else {
      setPlaced([])
      setMissed(true)
      setState('wrong')
    }
  }
  const shown =
    state === 'shown' ? [...word.word] : placed.map((item) => letters[item]!)
  return (
    <div className="text-center">
      {word.picture && (
        <p aria-hidden="true" className="text-5xl">
          {word.picture}
        </p>
      )}
      <div className="mt-2 flex items-center justify-center gap-3">
        <p lang="vi" className="text-xl font-semibold">
          {word.meaning}
        </p>
        <Speak text={word.word} label={c.listen} />
      </div>
      <ol
        aria-label={c.letters.answer}
        className={`mt-5 flex flex-wrap justify-center gap-1.5 ${state === 'wrong' ? 'motion-safe:animate-shake' : ''}`}
      >
        {letters.map((_, position) => {
          const letter = shown[position]
          return (
            <li key={position}>
              {letter && !over ? (
                <button
                  type="button"
                  aria-label={`${c.letters.remove} ${letter}`}
                  className={`${tile} border-action bg-brand-subtle`}
                  onClick={() =>
                    setPlaced(placed.filter((_, index) => index !== position))
                  }
                >
                  {letter}
                </button>
              ) : (
                <span
                  className={`${tile} ${state === 'right' ? 'border-success bg-success-soft text-success motion-safe:animate-pop' : letter ? 'border-line bg-canvas' : 'border-dashed border-line'}`}
                >
                  {letter}
                </span>
              )}
            </li>
          )
        })}
      </ol>
      <p
        role="status"
        className={`mt-3 min-h-6 font-medium ${state === 'right' ? 'text-success' : 'text-danger'}`}
      >
        {state === 'right' && c.letters.right}
        {state === 'wrong' && c.letters.wrong}
        {state === 'shown' && (
          <span className="text-ink-soft">
            {c.letters.shown} <strong lang="en">{word.word}</strong>.
          </span>
        )}
      </p>
      {over ? (
        <div ref={next} className="mt-4">
          <Button
            className="w-full sm:w-auto"
            onClick={() => onDone(state === 'right' && !missed)}
          >
            {last ? c.finish : c.next}
          </Button>
        </div>
      ) : (
        <>
          <ul
            aria-label={c.letters.tiles}
            className="mt-3 flex flex-wrap justify-center gap-1.5"
          >
            {letters.map((letter, index) => (
              <li key={index}>
                <button
                  type="button"
                  lang="en"
                  disabled={placed.includes(index)}
                  className={`${tile} border-line bg-surface shadow-card hover:border-action disabled:opacity-30`}
                  onClick={() => place(index)}
                >
                  {letter}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex min-h-11 justify-center gap-2">
            {placed.length > 0 && (
              <Button kind="soft" onClick={() => setPlaced([])}>
                {c.letters.clear}
              </Button>
            )}
            {missed && (
              <Button kind="soft" onClick={() => setState('shown')}>
                {c.letters.show}
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
