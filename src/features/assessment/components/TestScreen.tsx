import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { timeLeft } from '../../../shared/hooks/useCountdown'
import { languageOf } from '../../../shared/i18n/language'
import { optionOf } from '../../../shared/question/answer'
import { Choices } from '../../../shared/ui/Choices'
import { Dialog } from '../../../shared/ui/Dialog'
import { Icon, type IconName } from '../../../shared/ui/Icon'
import { OpenAnswer } from '../../../shared/ui/OpenAnswer'
import { Listen } from '../../../shared/ui/Speak'
import { Alert, Button, Card, focusRing } from '../../../shared/ui/ui'
import type { Paper, PaperAnswer, PaperQuestion } from '../api/test-api'
import type { useAnswers } from '../hooks/useAnswers'
import type { BrowserEventType } from '../assessment.types'
import type { TestCopy } from '../test.copy'

/** How often a listening text may be played. */
const mostPlays = 2
const typingPause = 800
const sizes = ['text-lg', 'text-xl', 'text-2xl']

const isDone = (answer: PaperAnswer | undefined) => {
  const response = answer?.response
  return Boolean(
    response &&
      ('option_key' in response ||
        ('typed' in response ? response.typed : response.heard[0])),
  )
}
/** A long text stands beside its question, which is the last part of it. */
const parted = (text: string) => {
  const cut = text.lastIndexOf('\n\n')
  return cut > 160
    ? { passage: text.slice(0, cut), text: text.slice(cut + 2) }
    : { passage: null, text }
}

function Numbers({
  questions,
  answers,
  current,
  onOpen,
  c,
}: {
  questions: PaperQuestion[]
  answers: ReadonlyMap<string, PaperAnswer>
  current: number | null
  onOpen: (index: number) => void
  c: TestCopy
}) {
  return questions.map(({ id }, index) => {
    const answer = answers.get(id)
    const [done, flagged] = [isDone(answer), answer?.later]
    return (
      <button
        key={id}
        type="button"
        aria-current={index === current ? 'step' : undefined}
        aria-label={`${c.question(index + 1)}, ${done ? c.done : c.open}${flagged ? `, ${c.flagged}` : ''}`}
        onClick={() => onOpen(index)}
        className={`grid size-10 place-items-center rounded-lg border font-semibold tabular-nums ${focusRing} ${
          flagged
            ? 'border-danger bg-danger text-on-action'
            : done
              ? 'border-success bg-success text-on-action'
              : 'border-line bg-surface hover:bg-hover'
        } ${index === current ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : ''}`}
      >
        {index + 1}
      </button>
    )
  })
}

/** Each sentence can be marked with a click, as with a pen on paper. */
function Passage({ text, hint }: { text: string; hint: string }) {
  const [marked, setMarked] = useState<ReadonlySet<string>>(new Set())
  const toggle = (key: string) =>
    setMarked((before) => {
      const next = new Set(before)
      if (!next.delete(key)) next.add(key)
      return next
    })
  return (
    <article className="space-y-4 leading-relaxed">
      <p className="text-sm text-ink-soft">{hint}</p>
      {text.split('\n').map((line, row) => (
        <p key={row} lang="en">
          {(line.match(/[^.!?]+[.!?]*["”’]?\s*|[.!?]+\s*/g) ?? []).map(
            (part, at) => {
              const key = `${row}-${at}`
              return (
                <mark
                  key={key}
                  onClick={() => toggle(key)}
                  className={`cursor-pointer rounded-sm text-inherit ${marked.has(key) ? 'bg-warning-soft' : 'bg-transparent hover:bg-brand-subtle'}`}
                >
                  {part}
                </mark>
              )
            },
          )}
        </p>
      ))}
    </article>
  )
}

/** What stands in the way of the questions, with what helps. */
export type Barrier = {
  icon: IconName
  title: string
  text: string
  action?: { label: string; onClick: () => void }
}

/** The whole screen of a running test. */
export function TestScreen({
  paper,
  state,
  left,
  busy,
  error,
  barrier,
  onQuestion,
  onEvent,
  onHandIn,
  c,
  locale,
}: {
  paper: Paper
  state: ReturnType<typeof useAnswers>
  left: number | null
  busy: boolean
  error: string | null
  barrier: Barrier | null
  onQuestion: (number: number) => void
  onEvent: (type: BrowserEventType) => void
  onHandIn: () => void
  c: TestCopy
  locale: string
}) {
  const { questions } = paper
  const { answers, change } = state
  const [at, setAt] = useState(() =>
    Math.max(
      0,
      questions.findIndex(
        ({ id }) => !isDone(paper.answers.find((answer) => answer.id === id)),
      ),
    ),
  )
  const [size, setSize] = useState(0)
  const [checking, setChecking] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const question = questions[at]!
  const answer = answers.get(question.id)
  const { passage, text } = parted(question.text)
  const language = languageOf(locale)
  useEffect(() => {
    onQuestion(at + 1)
    heading.current?.focus()
  }, [at, onQuestion])
  // Nothing of the app behind can be reached meanwhile.
  useEffect(() => {
    const app = document.getElementById('root')
    app?.setAttribute('inert', '')
    return () => app?.removeAttribute('inert')
  }, [])
  const open = (index: number) => {
    setAt(index)
    setChecking(false)
  }
  const last = at === questions.length - 1
  const missing = questions.filter(({ id }) => !isDone(answers.get(id))).length
  const numbers = (current: number | null): ReactNode => (
    <Numbers
      questions={questions}
      answers={answers}
      current={current}
      onOpen={open}
      c={c}
    />
  )
  return createPortal(
    <div
      lang={language}
      className="fixed inset-0 z-50 flex flex-col bg-surface text-ink"
    >
      <header className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line px-5 py-2">
        <h1 className="grow font-semibold">{paper.name}</h1>
        <span className="flex items-center gap-2 text-sm text-ink-soft">
          <span aria-hidden="true" className="size-2 rounded-full bg-danger" />
          {c.recording}
        </span>
        <Button
          kind="secondary"
          aria-label={c.size}
          onClick={() => setSize((size + 1) % sizes.length)}
        >
          A+
        </Button>
        <span
          role="timer"
          aria-label={c.timeLeft}
          className={`rounded-xl px-3 py-1 text-xl font-bold tabular-nums ${left !== null && left <= 300 ? 'bg-warning-soft text-warning' : 'bg-canvas'}`}
        >
          {left === null ? '—' : timeLeft(left, c.minutes)}
        </span>
        <Button
          kind="secondary"
          disabled={busy || barrier !== null}
          onClick={() => setChecking(true)}
        >
          {c.handIn}
        </Button>
      </header>
      {state.failed && (
        <p
          role="status"
          className="flex items-center gap-3 bg-warning-soft px-5 py-2.5 font-medium text-warning"
        >
          <Icon name="alert" />
          {c.offline}
        </p>
      )}
      {barrier ? (
        <div className="grid grow place-items-center p-5">
          <div role="alert">
            <Card className="max-w-lg space-y-3 p-8! text-center">
              <Icon
                name={barrier.icon}
                className="mx-auto size-11 text-danger"
              />
              <h2 className="text-2xl font-bold">{barrier.title}</h2>
              <p className="text-ink-soft">{barrier.text}</p>
              {barrier.action && (
                <Button className="mt-3" onClick={barrier.action.onClick}>
                  {barrier.action.label}
                </Button>
              )}
            </Card>
          </div>
        </div>
      ) : (
        <main
          className={`grid min-h-0 grow ${sizes[size]} ${passage ? 'grid-cols-[1.15fr_1fr]' : ''}`}
          onCopy={(event) => {
            event.preventDefault()
            onEvent('CLIPBOARD_COPY_ATTEMPT')
          }}
          onPaste={(event) => {
            event.preventDefault()
            onEvent('CLIPBOARD_PASTE_ATTEMPT')
          }}
        >
          {passage && (
            <div
              tabIndex={0}
              key={passage}
              className={`overflow-y-auto border-r border-line p-8 lg:p-10 ${focusRing}`}
            >
              <Passage text={passage} hint={c.listenHint} />
            </div>
          )}
          <div key={question.id} className="overflow-y-auto p-8 lg:p-10">
            <div className="mx-auto max-w-2xl">
              <div className="mb-4 flex min-h-11 items-center justify-between gap-4 text-base">
                <p className="font-semibold text-ink-soft">
                  {c.question(at + 1)}
                  <span role="status" className="ml-3 text-success">
                    {isDone(answer) &&
                      !state.unsaved.has(question.id) &&
                      c.saved}
                  </span>
                </p>
                <Button
                  kind={answer?.later ? 'dangerFinal' : 'secondary'}
                  icon="flag"
                  aria-pressed={answer?.later ?? false}
                  onClick={() => change(question.id, { later: !answer?.later })}
                >
                  {c.flag}
                </Button>
              </div>
              <h2
                ref={heading}
                tabIndex={-1}
                className="mb-6 text-[1.3em] leading-snug font-semibold whitespace-pre-wrap outline-none"
              >
                {text}
              </h2>
              {question.listen && (
                <Listen
                  script={question.listen}
                  language={language}
                  left={Math.max(0, mostPlays - (answer?.plays ?? 0))}
                  onPlay={() =>
                    change(question.id, { plays: (answer?.plays ?? 0) + 1 })
                  }
                />
              )}
              {question.open ? (
                <OpenAnswer
                  id={question.id}
                  open={question.open}
                  value={answer?.response ?? null}
                  onChange={(response) =>
                    change(
                      question.id,
                      { response },
                      response && 'typed' in response ? typingPause : 0,
                    )
                  }
                  disabled={busy}
                  language={language}
                />
              ) : (
                <Choices
                  name={question.id}
                  options={question.options}
                  chosen={optionOf(answer?.response ?? null)}
                  onChoose={(option_key) =>
                    change(question.id, { response: { option_key } })
                  }
                />
              )}
            </div>
          </div>
        </main>
      )}
      <footer className="flex items-center gap-3 border-t border-line px-5 py-2.5">
        <Button
          kind="secondary"
          icon="back"
          disabled={at === 0 || barrier !== null}
          onClick={() => open(at - 1)}
        >
          {c.previous}
        </Button>
        <nav
          inert={barrier !== null}
          className="flex max-h-26 grow flex-wrap justify-center gap-1.5 overflow-y-auto p-1"
        >
          {numbers(at)}
        </nav>
        <Button
          disabled={barrier !== null}
          onClick={() => (last ? setChecking(true) : open(at + 1))}
        >
          {last ? c.review : c.next}
          <Icon name={last ? 'check' : 'next'} />
        </Button>
      </footer>
      {checking && !barrier && (
        <Dialog
          title={c.left(missing)}
          closeLabel={c.keepGoing}
          onClose={() => setChecking(false)}
          short
          footer={
            <div className="flex justify-end gap-3">
              <Button kind="secondary" onClick={() => setChecking(false)}>
                {c.keepGoing}
              </Button>
              <Button disabled={busy} onClick={onHandIn}>
                {c.handIn}
              </Button>
            </div>
          }
        >
          <p className="mb-4 text-ink-soft">{c.reviewText}</p>
          <div className="flex flex-wrap gap-2 p-1">{numbers(null)}</div>
          <ul className="mt-4 flex flex-wrap gap-5 text-sm text-ink-soft">
            {(
              [
                [c.done, 'border-success bg-success'],
                [c.open, 'border-line'],
                [c.flagged, 'border-danger bg-danger'],
              ] as const
            ).map(([label, look]) => (
              <li key={label} className="flex items-center gap-2">
                <span className={`size-4 rounded border ${look}`} />
                {label}
              </li>
            ))}
          </ul>
          {error && (
            <div className="mt-4">
              <Alert tone="danger">{error}</Alert>
            </div>
          )}
        </Dialog>
      )}
    </div>,
    document.body,
  )
}
