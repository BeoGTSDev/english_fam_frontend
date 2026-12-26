import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Alert, Button, Card, fieldClass } from '../../../shared/ui/ui'
import type { AppLanguage } from '../../../shared/i18n/language'
import type { GivenAnswer } from '../../../shared/question/answer'
import {
  ScreenBody,
  stepNames,
  type LessonScreen,
  type StepQuestion,
} from '../../content'
import type { LearningCopy } from '../learning.copy'
import type { Choice, Feedback } from '../learning.types'
import { ChoiceQuestion } from './ChoiceQuestion'

/** `later` holds the missed words, which come back once at the very end. */
type Place = { index: number; weak: string[]; later: number[] }

const plain = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[.,!?;:"“”]/g, '')
    .replace(/[\s-]+/g, ' ')
    .trim()

/** Nobody can hear whether "I'm" or "I am" was meant, and a browser may write 4 for four. */
const spoken = (text: string) =>
  plain(text)
    .replace(/\bcan't\b|\bcannot\b/g, 'can not')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/n't\b/g, ' not')
    .replace(/\bi'm\b/g, 'i am')
    .replace(/'re\b/g, ' are')
    .replace(/'ll\b/g, ' will')
    .replace(/'ve\b/g, ' have')
    .replace(/\b(he|she|it|that|there|what|where|who|how)'s\b/g, '$1 is')
    .replace(/\b([1-9]|1[0-2])(?!\d)/g, (number) => numbers[+number]!)
const numbers =
  'zero one two three four five six seven eight nine ten eleven twelve'.split(
    ' ',
  )

/** These checks only help the Student to learn, so the page itself marks them. */
export const isRight = (question: StepQuestion, given: GivenAnswer) => {
  if ('option_key' in given)
    return question.options.some(
      (option) => option.right && option.key === given.option_key,
    )
  if ('typed' in given)
    return question.answers.map(plain).includes(plain(given.typed))
  return given.heard.some((guess) =>
    question.answers.some((answer) =>
      ` ${spoken(guess)} `.includes(` ${spoken(answer)} `),
    ),
  )
}
const gaveUp = (given: GivenAnswer) =>
  'heard' in given ? !given.heard[0] : 'typed' in given && !given.typed.trim()

const choice = (id: string, question: StepQuestion): Choice => ({
  id,
  text: question.text,
  textIn: 'page',
  about: question.kind === 'say' ? null : question.english,
  listen: question.listen,
  open:
    question.kind === 'say'
      ? // Without the English words the student says it from memory.
        { kind: 'speak', words: question.english }
      : question.kind === 'type'
        ? { kind: 'write', exact: false }
        : null,
  options: question.options,
})

const saved = (key: string): Place => {
  try {
    const place = JSON.parse(window.localStorage.getItem(key) ?? '') as Place
    if (Number.isInteger(place.index) && Array.isArray(place.weak))
      return { ...place, later: place.later ?? [] }
  } catch {
    // Nothing kept, or this browser keeps nothing: start at the beginning.
  }
  return { index: 0, weak: [], later: [] }
}
const keep = (key: string, place: Place | null) => {
  try {
    if (place) window.localStorage.setItem(key, JSON.stringify(place))
    else window.localStorage.removeItem(key)
  } catch {
    // The lesson works without it.
  }
}

/** A lesson in six steps: one small thing on each screen. */
export function LessonRun({
  id,
  screens: lesson,
  words,
  language,
  english,
  c,
  children,
}: {
  id: string
  screens: LessonScreen[]
  /** Asked after the lesson; a missed one is asked again. */
  words: LessonScreen[]
  language: AppLanguage
  english: (text: string) => ReactNode
  c: LearningCopy
  /** The button after the last screen; it forgets the place in the lesson. */
  children: (forget: () => void) => ReactNode
}) {
  const key = `efa.lesson.${id}`
  const screens = [...lesson, ...words]
  const [{ index, weak, later }, setPlace] = useState(() => saved(key))
  const [again, setAgain] = useState(false)
  const [given, setGiven] = useState<GivenAnswer | null>(null)
  const [misses, setMisses] = useState<string[]>([])
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const top = useRef<HTMLParagraphElement>(null)
  const next = useRef<HTMLDivElement>(null)
  const moved = useRef(false)
  useEffect(() => {
    if (moved.current) {
      top.current?.focus({ preventScroll: true })
      window.scrollTo({ top: 0 })
    }
    moved.current = true
  }, [index, again])
  useEffect(() => {
    if (feedback)
      next.current?.querySelector('button')?.focus({ preventScroll: true })
  }, [feedback])

  const clear = () => {
    setGiven(null)
    setMisses([])
    setFeedback(null)
  }
  const move = (place: Place) => {
    keep(key, place)
    setPlace(place)
  }
  const go = (to: number) => {
    move({ index: to, weak, later })
    setAgain(false)
    clear()
  }
  const planned = screens[index] ?? screens[later[index - screens.length]!]
  if (!planned)
    return (
      <Card className="space-y-4">
        <p
          ref={top}
          tabIndex={-1}
          className="text-xl font-semibold outline-none"
        >
          {weak.length ? c.steps.weak : c.steps.strong}
        </p>
        {weak.length > 0 && (
          <ul className="list-disc space-y-1 pl-5">
            {weak.map((title) => (
              <li key={title}>{title}</li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-3">
          {children(() => keep(key, null))}
          <Button
            kind="secondary"
            icon="repeat"
            onClick={() => move({ index: 0, weak: [], later: [] })}
          >
            {c.steps.restart}
          </Button>
        </div>
      </Card>
    )

  const screen = again && planned.again ? planned.again : planned
  const question = screen.question
  const at = stepNames.indexOf(screen.step)
  const step = screens.filter((item) => item.step === screen.step)
  const answer = () => {
    if (!question || !given) return
    const correct = isRight(question, given)
    if (!correct && !gaveUp(given) && misses.length === 0) {
      const chosen =
        'option_key' in given
          ? question.options.find((item) => item.key === given.option_key)?.why
          : null
      setMisses([chosen ?? question.hint ?? c.steps.lookAgain])
      setGiven(null)
      return
    }
    if (!correct && planned.again && !again && question.kind !== 'say') {
      const title = planned.again.title!
      move({ index, weak: [...new Set([...weak, title])], later })
      setAgain(true)
      return clear()
    }
    if (!correct && index >= lesson.length && index < screens.length)
      move({ index, weak, later: [...new Set([...later, index])] })
    setFeedback({
      correct,
      correctKey: question.options.find((item) => item.right)?.key ?? '',
      explanation: { en: question.why, vi: question.why },
    })
  }
  return (
    <Card>
      <div aria-hidden="true" className="mb-3 grid grid-cols-6 gap-1.5">
        {stepNames.map((name, order) => (
          <div key={name} className="h-2 overflow-hidden rounded-full bg-track">
            <div
              className="h-full rounded-full bg-action transition-[width]"
              style={{
                width: `${order < at ? 100 : order > at ? 0 : ((step.indexOf(planned) + 1) / step.length) * 100}%`,
              }}
            />
          </div>
        ))}
      </div>
      <p
        ref={top}
        tabIndex={-1}
        className="mb-5 text-sm font-semibold text-ink-soft outline-none"
      >
        {c.steps.place(at + 1, c.steps.names[at]!)}
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (question && !feedback) answer()
          else go(index + 1)
        }}
      >
        <div aria-live="polite" className="live space-y-5">
          {again && <p className="font-semibold">{c.steps.simpler}</p>}
          <ScreenBody screen={screen} listen={c.listen} english={english} />
          {screen.own?.typed && (
            <label className="block font-medium">
              {c.steps.write}
              <textarea lang="en" rows={6} className={fieldClass} />
            </label>
          )}
          {question && (
            <div className="space-y-4">
              {question.picture && (
                <p aria-hidden="true" className="text-center text-6xl">
                  {question.picture}
                </p>
              )}
              <ChoiceQuestion
                key={`${index}${again}`}
                question={choice(`${id}-${index}${again}`, question)}
                selected={given}
                onSelect={setGiven}
                feedback={feedback}
                language={language}
                c={c}
              />
              {!feedback && question.hint && (
                <p className="text-ink-soft">
                  {c.steps.hint} {question.hint}
                </p>
              )}
              {!feedback && misses[0] && (
                <div className="rounded-xl bg-warning-soft p-4">
                  <p className="font-semibold text-warning">{c.steps.retry}</p>
                  <p className="mt-1 text-ink-soft">{misses[0]}</p>
                </div>
              )}
              {feedback && !feedback.correct && question.answers[0] && (
                <Alert tone="success">
                  {c.run.answer} <span lang="en">{question.answers[0]}</span>
                </Alert>
              )}
            </div>
          )}
        </div>
        <div
          ref={next}
          className="mt-3 flex gap-3 bg-surface py-3 max-sm:sticky max-sm:bottom-0 max-sm:-mb-4 max-sm:pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-0"
        >
          <Button
            type="submit"
            className="grow sm:grow-0"
            disabled={Boolean(question) && !feedback && !given}
          >
            {question && !feedback ? c.run.check : c.steps.next}
          </Button>
          {index > 0 && (
            <Button kind="secondary" onClick={() => go(index - 1)}>
              {c.steps.previous}
            </Button>
          )}
        </div>
      </form>
    </Card>
  )
}
