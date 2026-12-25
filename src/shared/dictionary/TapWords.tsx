import { useState, type KeyboardEvent } from 'react'
import { focusRing } from '../ui/ui'

const wordPattern = /([A-Za-z]+(?:['’-][A-Za-z]+)*)/

/**
 * English text whose words can be tapped. It reads as plain text for screen
 * readers; with the keyboard, the arrow keys choose a word and Enter opens it.
 */
export function TapWords({
  text,
  onWord,
}: {
  text: string
  onWord: (words: string[], index: number) => void
}) {
  // Every second part is a word, because the pattern keeps what it splits at.
  const parts = text.split(wordPattern)
  const words = parts.filter((_, index) => index % 2 === 1)
  const [active, setActive] = useState(0)
  /** The word the arrow keys reached, said by a screen reader. */
  const [spoken, setSpoken] = useState('')
  const press = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (step) {
      const next = Math.min(words.length - 1, Math.max(0, active + step))
      setActive(next)
      setSpoken(words[next]!)
    } else if (event.key === 'Enter' || event.key === ' ') onWord(words, active)
    else return
    event.preventDefault()
  }
  return (
    <span
      role="group"
      tabIndex={0}
      className={`group rounded ${focusRing}`}
      onKeyDown={press}
      onClick={(event) => {
        const place = (event.target as HTMLElement).dataset.word
        if (place === undefined) return
        setActive(Number(place))
        onWord(words, Number(place))
      }}
    >
      {parts.map((part, index) => {
        const place = (index - 1) / 2
        return index % 2 ? (
          <span
            key={index}
            data-word={place}
            className={`cursor-pointer rounded hover:bg-action/12 ${place === active ? 'group-focus:bg-action/20' : ''}`}
          >
            {part}
          </span>
        ) : (
          part
        )
      })}
      <span className="sr-only" aria-live="polite">
        {spoken}
      </span>
    </span>
  )
}
