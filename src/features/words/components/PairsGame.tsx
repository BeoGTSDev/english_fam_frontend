import { useState } from 'react'
import { focusRing } from '../../../shared/ui/ui'
import type { WordsCopy } from '../words.copy'
import type { Word } from '../words.types'

type Side = 'word' | 'meaning'

/** Tap a word and its meaning. A word counts as right when no try went wrong. */
export function PairsGame({
  words,
  meanings,
  onDone,
  c,
}: {
  words: Word[]
  /** The same words in another order. */
  meanings: Word[]
  onDone: (correct: number) => void
  c: WordsCopy
}) {
  const [picked, setPicked] = useState<Partial<Record<Side, string>>>({})
  const [wrong, setWrong] = useState(false)
  const [found, setFound] = useState<string[]>([])
  const [missed, setMissed] = useState<string[]>([])

  const pick = (side: Side, id: string) => {
    const now = { ...(wrong ? {} : picked), [side]: id }
    setWrong(false)
    setPicked(now)
    if (!now.word || !now.meaning) return
    if (now.word !== now.meaning) {
      setWrong(true)
      setMissed([...new Set([...missed, now.word])])
      return
    }
    const all = [...found, now.word]
    setFound(all)
    setPicked({})
    if (all.length === words.length) onDone(words.length - missed.length)
  }
  const column = (side: Side, items: Word[]) => (
    <ul aria-label={c.pairs[`${side}s`]} className="space-y-2">
      {items.map((item) => {
        const done = found.includes(item.id)
        const active = picked[side] === item.id
        return (
          <li key={item.id} className="h-19">
            <button
              type="button"
              lang={side === 'word' ? 'en' : 'vi'}
              aria-pressed={active}
              disabled={done}
              onClick={() => pick(side, item.id)}
              className={`flex h-full w-full items-center justify-center gap-2 rounded-xl border-2 px-2 text-center leading-tight transition-colors ${focusRing} ${
                done
                  ? 'border-success bg-success-soft text-success motion-safe:animate-vanish'
                  : active
                    ? wrong
                      ? 'border-danger bg-danger-soft motion-safe:animate-shake'
                      : 'border-action bg-brand-subtle'
                    : 'border-line bg-surface hover:border-action'
              } text-[17px] ${side === 'word' ? 'font-bold' : 'font-medium'}`}
            >
              <span className="min-w-0 break-words">
                {side === 'word' ? item.word : item.meaning}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
  return (
    <div className="max-w-3xl">
      <p className="mb-2 text-right text-sm font-semibold text-ink-soft">
        {c.pairs.found(found.length, words.length)}
      </p>
      <div className="grid grid-cols-2 gap-3">
        {column('word', words)}
        {column('meaning', meanings)}
      </div>
      <p
        role="status"
        className={`mt-4 min-h-6 text-center font-medium ${wrong ? 'text-danger' : 'text-success'}`}
      >
        {wrong
          ? c.pairs.wrong
          : found.length > 0 && !picked.word && !picked.meaning
            ? c.pairs.right
            : ''}
      </p>
    </div>
  )
}
