import { useCallback, useState, type ReactNode } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import {
  Alert,
  Button,
  Card,
  EmptyState,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { learningCopy, QuestionRun, Score } from '../../learning'
import { createWordsApi } from '../api/words-api'
import { BackLink } from '../components/BackLink'
import { LettersGame } from '../components/LettersGame'
import { PairsGame } from '../components/PairsGame'
import { shuffled } from '../shuffle'
import { feedbackOf, wordRate } from '../word-questions'
import { wordsCopy, type WordsCopy } from '../words.copy'
import { games, type Game, type Word } from '../words.types'

const wordsInRound = 5
/** Short single words fit on one or two lines of letters. */
const fitsLetters = ({ word }: Word) => /^[a-z]{3,10}$/i.test(word)

type Play = {
  words: Word[]
  /** Called once, when the last word is done. */
  onDone: (correct: number, total: number) => void
  locale: string
  c: WordsCopy
}

function Pairs({ words, onDone, c }: Play) {
  const [items] = useState(() => words.slice(0, wordsInRound))
  const [meanings] = useState(() => shuffled(items))
  return (
    <PairsGame
      words={items}
      meanings={meanings}
      onDone={(correct) => onDone(correct, items.length)}
      c={c}
    />
  )
}

function Letters({ words, onDone, c }: Play) {
  const [items] = useState(() =>
    words
      .filter(fitsLetters)
      .slice(0, wordsInRound)
      .map((word) => ({ word, letters: shuffled([...word.word]) })),
  )
  const [index, setIndex] = useState(0)
  const [correct, setCorrect] = useState(0)
  const item = items[index]
  if (!item) return <p className="text-center">{c.letters.empty}</p>
  return (
    <Card>
      <p className="mb-4 text-sm font-semibold text-ink-soft">
        {c.progress(index + 1, items.length)}
      </p>
      <LettersGame
        key={item.word.id}
        word={item.word}
        letters={item.letters}
        last={index + 1 === items.length}
        onDone={(right) => {
          const total = correct + (right ? 1 : 0)
          setCorrect(total)
          if (index + 1 === items.length) onDone(total, items.length)
          else setIndex(index + 1)
        }}
        c={c}
      />
    </Card>
  )
}

function ListenAndChoose({
  words,
  onDone,
  locale,
  c,
  end,
}: Play & { end: ReactNode }) {
  const [questions] = useState(() =>
    words.slice(0, wordsInRound).map((word) => ({
      id: word.id,
      text: c.ask.LISTEN,
      textIn: 'page' as const,
      listen: { text: word.word, rate: wordRate },
      open: null,
      optionsIn: 'vi' as const,
      options: shuffled([
        word,
        ...shuffled(words.filter((item) => item !== word)).slice(0, 3),
      ]).map((item) => ({
        key: item.id,
        text: `${item.picture ?? ''} ${item.meaning}`.trim(),
      })),
    })),
  )
  const [right, setRight] = useState<string[]>([])
  const [answered, setAnswered] = useState(0)
  return (
    <QuestionRun
      questions={questions}
      answer={async (id, _attempt, given) => {
        const correct = 'option_key' in given && given.option_key === id
        const all = correct ? [...right, id] : right
        setRight(all)
        setAnswered(answered + 1)
        if (answered + 1 === questions.length)
          onDone(all.length, questions.length)
        return feedbackOf(words.find((word) => word.id === id)!, correct)
      }}
      language={languageOf(locale)}
      c={learningCopy(locale)}
    >
      {() => end}
    </QuestionRun>
  )
}

/** A short round with words the student has met. It never changes the review plan. */
export function WordGamePage({
  request,
  locale,
  param,
}: {
  request: AuthorizedApiRequest
  locale: string
  param: string
}) {
  const c = wordsCopy(locale)
  const texts = learningCopy(locale).run
  const game: Game = games.find((name) => name === param) ?? 'PAIRS'
  const [round, setRound] = useState(() => crypto.randomUUID())
  const [score, setScore] = useState<{ correct: number; total: number }>()
  const command = useCommand(() => c.notSaved)
  const load = useLoad(
    round,
    useCallback(
      (signal: AbortSignal) => createWordsApi(request, signal).gameWords(),
      [request],
    ),
  )
  const save = (correct: number, total: number) => {
    setScore({ correct, total })
    void command.run(
      'round',
      round,
      () => createWordsApi(request).finishGame(round, game, total, correct),
      '',
    )
  }
  const end = (
    <>
      <Button
        kind="secondary"
        onClick={() => {
          setScore(undefined)
          setRound(crypto.randomUUID())
          window.scrollTo({ top: 0 })
        }}
      >
        {c.again}
      </Button>
      <Button
        onClick={() => {
          window.location.hash = '/words'
        }}
      >
        {c.back}
      </Button>
    </>
  )
  const play = { words: load.value ?? [], onDone: save, locale, c }
  const share = score ? score.correct / score.total : 0
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <BackLink text={c.back} />
      <PageHeader title={c.games[game][0]} intro={c.games[game][1]} />
      {command.error && score && (
        <div className="space-y-3">
          <Alert tone="danger">{command.error}</Alert>
          <Button
            kind="secondary"
            disabled={command.busy}
            onClick={() => save(score.correct, score.total)}
          >
            {c.save}
          </Button>
        </div>
      )}
      {load.failed ? (
        <LoadFailed message={c.failed} retry={c.retry} onRetry={load.reload} />
      ) : !load.value ? (
        <Loading label={c.loading} />
      ) : !load.value.length ? (
        <EmptyState icon="letters" title={c.none}>
          {c.noneText}
        </EmptyState>
      ) : game === 'LISTEN' ? (
        <ListenAndChoose key={round} {...play} end={end} />
      ) : score ? (
        <Score
          good={share >= 0.8}
          title={
            share >= 0.8 ? texts.great : share >= 0.5 ? texts.good : texts.more
          }
          score={texts.score(score.correct, score.total)}
        >
          {end}
        </Score>
      ) : game === 'PAIRS' ? (
        <Pairs key={round} {...play} />
      ) : (
        <Letters key={round} {...play} />
      )}
    </div>
  )
}
