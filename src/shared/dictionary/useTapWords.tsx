import { useCallback, useEffect, useState, type ReactNode } from 'react'
import type { AuthorizedApiRequest } from '../api/api-client'
import { languageOf } from '../i18n/language'
import { Icon } from '../ui/Icon'
import { Speak } from '../ui/Speak'
import { focusRing } from '../ui/ui'
import { WordLine, type Word } from '../ui/WordLine'
import { loadDictionary, lookUp } from './dictionary'
import { TapWords } from './TapWords'

const copy = {
  en: {
    region: 'Meaning of the word',
    close: 'Close',
    listen: 'Listen',
    loading: 'Looking it up…',
    unknown: 'No meaning for this word yet.',
    failed: 'The meaning could not be loaded. Tap the word again.',
  },
  vi: {
    region: 'Nghĩa của từ',
    close: 'Đóng',
    listen: 'Nghe',
    loading: 'Đang tìm nghĩa…',
    unknown: 'Từ này chưa có nghĩa.',
    failed: 'Chưa tải được nghĩa. Hãy chạm vào từ lần nữa.',
  },
}
type Chosen = { text: string; state: Word | 'loading' | 'unknown' | 'failed' }

/** Draws English text with words to tap, and the meaning at the bottom. */
export function useTapWords(request: AuthorizedApiRequest, locale: string) {
  const c = copy[languageOf(locale)]
  const [chosen, setChosen] = useState<Chosen | null>(null)
  // Ready before the first tap; a failure shows only after one.
  useEffect(() => void loadDictionary(request).catch(() => {}), [request])
  const open = chosen !== null
  useEffect(() => {
    if (!open) return
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setChosen(null)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [open])
  const onWord = useCallback(
    (words: string[], index: number) => {
      const next: Chosen = { text: words[index]!, state: 'loading' }
      setChosen(next)
      const settle = (state: Chosen['state']) =>
        // A slow answer never replaces a word tapped later.
        setChosen((now) => (now === next ? { ...next, state } : now))
      loadDictionary(request).then(
        (dictionary) => settle(lookUp(dictionary, words, index) ?? 'unknown'),
        () => settle('failed'),
      )
    },
    [request],
  )
  const state = chosen?.state
  // Put it at the end of a page: its space keeps what is above in reach.
  const panel: ReactNode = (
    <>
      {chosen && <div aria-hidden="true" className="h-28" />}
      <section
        aria-label={c.region}
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto lg:left-68 w-full max-w-md p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        {chosen && (
          <div className="pointer-events-auto flex items-center rounded-2xl border border-line bg-surface pr-1 shadow-panel">
            <ul className="min-w-0 grow">
              {typeof state === 'object' ? (
                <WordLine word={state} example listen={c.listen} />
              ) : (
                <li className="flex min-h-16 items-center gap-3 px-4 py-2.5">
                  <span className="min-w-0 grow">
                    <span lang="en" className="block text-xl font-bold">
                      {chosen.text}
                    </span>
                    <span className="block text-ink-soft">
                      {c[state ?? 'loading']}
                    </span>
                  </span>
                  <Speak text={chosen.text} label={c.listen} />
                </li>
              )}
            </ul>
            <button
              type="button"
              aria-label={c.close}
              className={`grid size-11 shrink-0 place-items-center rounded-xl text-ink-soft hover:bg-hover ${focusRing}`}
              onClick={() => setChosen(null)}
            >
              <Icon name="close" />
            </button>
          </div>
        )}
      </section>
    </>
  )
  return {
    english: (text: string) => <TapWords text={text} onWord={onWord} />,
    panel,
  }
}
