import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { timeLeft } from '../../../shared/hooks/useCountdown'
import { languageOf, type AppLanguage } from '../../../shared/i18n/language'
import { optionOf } from '../../../shared/question/answer'
import { Choices } from '../../../shared/ui/Choices'
import { Dialog } from '../../../shared/ui/Dialog'
import { Icon, type IconName } from '../../../shared/ui/Icon'
import { OpenAnswer } from '../../../shared/ui/OpenAnswer'
import { Figure } from '../../../shared/ui/Figure'
import { Listen } from '../../../shared/ui/Speak'
import { Alert, Button, Card, focusRing } from '../../../shared/ui/ui'
import type { Paper, PaperAnswer, PaperQuestion } from '../api/test-api'
import type { useAnswers } from '../hooks/useAnswers'
import type { BrowserEventType } from '../assessment.types'
import type { TestCopy } from '../test.copy'

/** How often a listening text may be played; that of a whole set only once. */
const mostPlays = (question: PaperQuestion) => (question.group ? 1 : 2)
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
const parted = ({ text, group, open }: PaperQuestion) => {
  // A longer task of a set is read on the left and answered on the right.
  if (group && open?.kind === 'long') return { passage: text, text: '' }
  const cut = text.lastIndexOf('\n\n')
  return cut > 160
    ? { passage: text.slice(0, cut), text: text.slice(cut + 2) }
    : { passage: null, text }
}

function Numbers({
  questions,
  answers,
  current,
  part,
  onOpen,
  c,
}: {
  questions: PaperQuestion[]
  answers: ReadonlyMap<string, PaperAnswer>
  current: number | null
  /** Only the questions of this part. */
  part?: string | null
  onOpen: (index: number) => void
  c: TestCopy
}) {
  return questions.map(({ id, domain }, index) => {
    if (part && domain !== part) return null
    const answer = answers.get(id)
    const [done, flagged] = [isDone(answer), answer?.later]
    return (
      <button
        key={id}
        type="button"
        aria-current={index === current ? 'step' : undefined}
        aria-label={`${c.question(index + 1)}, ${done ? c.done : c.open}${flagged ? `, ${c.flagged}` : ''}`}
        onClick={() => onOpen(index)}
        className={`grid size-9 place-items-center rounded-lg border font-semibold tabular-nums ${focusRing} ${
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

function Item({
  question,
  number,
  before,
  onUse,
  state: { answers, unsaved, change },
  busy,
  onRecord,
  language,
  c,
  children,
}: {
  question: PaperQuestion
  number: number
  /** The question above it, whose instruction is not repeated. */
  before?: PaperQuestion
  onUse: () => void
  state: ReturnType<typeof useAnswers>
  busy: boolean
  onRecord?: () => void
  language: AppLanguage
  c: TestCopy
  children: ReactNode
}) {
  const answer = answers.get(question.id)
  const { text } = parted(question)
  const instruction = text.slice(0, text.indexOf('\n') + 1)
  const isRepeated =
    instruction && before && parted(before).text.startsWith(instruction)
  return (
    <section onFocus={onUse}>
      <div className="mb-4 flex min-h-11 items-center justify-between gap-4 text-base">
        <p className="font-semibold text-ink-soft">
          {c.question(number)}
          <span role="status" className="ml-3 text-success">
            {isDone(answer) && !unsaved.has(question.id) && c.saved}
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
        id={`question-${question.id}`}
        tabIndex={-1}
        aria-label={text ? undefined : c.question(number)}
        className="mb-6 scroll-mt-20 text-[1.3em] leading-snug font-semibold whitespace-pre-wrap outline-none"
      >
        {isRepeated ? text.slice(instruction.length) : text}
      </h2>
      {children}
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
          onRecord={onRecord}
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
    </section>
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
  onRecord,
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
  /** Records the voice, in the speaking part of a whole set only. */
  onRecord: () => void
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
  const question = questions[at]!
  // What a group shares is counted at its first question.
  const together = question.group
    ? questions.filter(({ group }) => group === question.group)
    : [question]
  const first = together[0]!
  const plays = answers.get(first.id)?.plays ?? 0
  const { passage } = parted(first)
  const language = languageOf(locale)
  useEffect(() => {
    onQuestion(at + 1)
    const heading = document.getElementById(`question-${question.id}`)
    // Somebody who already works on this question stays where they are.
    if (!heading?.parentElement?.contains(document.activeElement))
      heading?.focus()
  }, [at, question.id, onQuestion])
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
      part={current !== null && question.group ? question.domain : null}
      onOpen={open}
      c={c}
    />
  )
  const played = () => change(first.id, { plays: plays + 1 })
  const listen = question.listen && (
    <Listen
      script={question.listen}
      language={language}
      left={Math.max(0, mostPlays(first) - plays)}
      // The only play of a set counts when it was heard to the end, so a lost
      // connection or camera does not cost a whole part.
      {...(question.group ? { onEnd: played } : { onPlay: played })}
    />
  )
  return createPortal(
    <div
      lang={language}
      className="fixed inset-0 z-50 flex flex-col bg-surface text-ink [&_:is(h1,h2)]:font-sans [&_:is(h1,h2)]:text-inherit"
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
              {first.figure && <Figure figure={first.figure} />}
              <Passage text={passage} hint={c.listenHint} />
            </div>
          )}
          <div
            key={question.group ?? question.id}
            className="overflow-y-auto p-8 lg:p-10"
          >
            <div className="mx-auto max-w-2xl space-y-12">
              {question.group && question.listen && listen}
              {together.map((item, index) => (
                <Item
                  key={item.id}
                  question={item}
                  before={together[index - 1]}
                  onUse={() => setAt(questions.indexOf(item))}
                  number={questions.indexOf(item) + 1}
                  state={state}
                  busy={busy}
                  onRecord={
                    item.group && item.domain === 'SPEAKING'
                      ? onRecord
                      : undefined
                  }
                  language={language}
                  c={c}
                >
                  {!item.group && listen}
                </Item>
              ))}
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
          className="flex max-h-32 grow flex-wrap gap-1 overflow-y-auto p-1"
        >
          {question.group && (
            <ul className="flex w-full gap-1">
              {[...new Set(questions.map(({ domain }) => domain))].map(
                (domain) => (
                  <li key={domain}>
                    <button
                      type="button"
                      aria-current={domain === question.domain || undefined}
                      onClick={() =>
                        open(questions.findIndex((q) => q.domain === domain))
                      }
                      className={`rounded-lg px-3 py-1.5 text-sm font-semibold capitalize ${focusRing} ${domain === question.domain ? 'bg-brand-subtle text-action-hover' : 'text-ink-soft hover:bg-hover'}`}
                    >
                      {domain.toLowerCase()}
                    </button>
                  </li>
                ),
              )}
            </ul>
          )}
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
