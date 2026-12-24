import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { List } from '../../../shared/ui/List'
import { useNoEnglishVoice } from '../../../shared/ui/speech'
import {
  Button,
  EmptyState,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { learningCopy, QuestionRun } from '../../learning'
import { createWordsApi } from '../api/words-api'
import { BackLink } from '../components/BackLink'
import { WordLine } from '../components/WordLine'
import { feedbackOf, questionOf } from '../word-questions'
import { wordsCopy } from '../words.copy'

/** New words are read first; then every waiting word gets one question. */
export function WordPracticePage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = wordsCopy(locale)
  const noVoice = useNoEnglishVoice()
  const load = useLoad(
    'word-practice',
    useCallback(
      (signal: AbortSignal) => createWordsApi(request, signal).practice(),
      [request],
    ),
  )
  const cards = load.value
  const round = cards?.map((card) => card.id).join() ?? ''
  const [readRound, setReadRound] = useState('')
  const fresh = cards?.filter((card) => card.isNew) ?? []
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <BackLink text={c.back} />
      {load.failed ? (
        <LoadFailed message={c.failed} retry={c.retry} onRetry={load.reload} />
      ) : !cards ? (
        <Loading label={c.loading} />
      ) : !cards.length ? (
        <EmptyState icon="check" title={c.done}>
          {c.doneText}
        </EmptyState>
      ) : fresh.length > 0 && readRound !== round ? (
        <>
          <PageHeader title={c.newWords} intro={c.newText} />
          <List>
            {fresh.map((card) => (
              <WordLine key={card.id} word={card} example c={c} />
            ))}
          </List>
          <Button
            className="w-full sm:w-auto"
            onClick={() => {
              setReadRound(round)
              window.scrollTo({ top: 0 })
            }}
          >
            {c.ready}
          </Button>
        </>
      ) : (
        <QuestionRun
          key={round}
          questions={cards.map((card) => questionOf(card, noVoice, c))}
          answer={async (id, attempt, given) =>
            feedbackOf(
              cards.find((card) => card.id === id)!,
              await createWordsApi(request).answer(id, attempt, given),
            )
          }
          language={languageOf(locale)}
          c={learningCopy(locale)}
        >
          {() => (
            <>
              <Button kind="secondary" onClick={load.reload}>
                {c.more}
              </Button>
              <Button
                onClick={() => {
                  window.location.hash = '/words'
                }}
              >
                {c.play}
              </Button>
            </>
          )}
        </QuestionRun>
      )}
    </div>
  )
}
