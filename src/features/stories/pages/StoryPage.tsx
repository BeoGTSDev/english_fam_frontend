import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useTapWords } from '../../../shared/dictionary/useTapWords'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { Speak } from '../../../shared/ui/Speak'
import {
  BackLink,
  Button,
  Card,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { learningCopy, QuestionRun } from '../../learning'
import { createStoriesApi } from '../stories-api'
import { storiesCopy } from '../stories.copy'

/** One story to read, listen to and answer questions about. */
export function StoryPage({
  request,
  locale,
  param,
}: {
  request: AuthorizedApiRequest
  locale: string
  /** The story. */
  param: string
}) {
  const c = storiesCopy(locale)
  const load = useLoad(
    param,
    useCallback(
      (signal: AbortSignal) => createStoriesApi(request, signal).story(param),
      [request, param],
    ),
  )
  const words = useTapWords(request, locale)
  const [translated, setTranslated] = useState(false)
  /** Counts the rounds of questions; none was started yet at 0. */
  const [round, setRound] = useState(0)
  const [asking, setAsking] = useState(false)
  const story = load.value
  return (
    <div className="space-y-5">
      <div>
        <BackLink href="#/stories" text={c.back} />
        {story && <PageHeader title={`${story.picture} ${story.title.en}`} />}
      </div>
      {!story ? (
        load.failed ? (
          <LoadFailed
            message={c.failed}
            retry={c.retry}
            onRetry={load.reload}
          />
        ) : (
          <Loading label={c.loading} />
        )
      ) : (
        <>
          {/* Both stay in place, so looking back never loses an answer. */}
          <div hidden={asking} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <p className="text-ink-soft">{c.hint}</p>
              <label className="flex min-h-11 cursor-pointer items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  className="size-5 accent-action"
                  checked={translated}
                  onChange={(event) => setTranslated(event.target.checked)}
                />
                {c.translate}
              </label>
            </div>
            <Card className="space-y-3">
              {story.lines.map((line) => (
                <div key={line.en} className="flex items-start gap-3">
                  <div className="min-w-0 grow pt-1.5">
                    <p
                      lang="en"
                      className="max-w-prose text-lg leading-relaxed"
                    >
                      {words.english(line.en)}
                    </p>
                    {translated && (
                      <p lang="vi" className="max-w-prose text-ink-soft">
                        {line.vi}
                      </p>
                    )}
                  </div>
                  <Speak text={line.en} label={c.listen} />
                </div>
              ))}
            </Card>
            {words.panel}
            <Button
              className="w-full sm:w-auto"
              onClick={() => {
                if (round === 0) setRound(1)
                setAsking(true)
                window.scrollTo({ top: 0 })
              }}
            >
              {c.questions(story.questions.length)}
            </Button>
          </div>
          {round > 0 && (
            <div hidden={!asking} className="space-y-4">
              <QuestionRun
                key={round}
                questions={story.questions}
                answer={(id, attempt, given) =>
                  createStoriesApi(request).answer(param, id, attempt, given)
                }
                language={languageOf(locale)}
                c={learningCopy(locale)}
              >
                {() => (
                  <Button
                    onClick={() => {
                      window.location.hash = '/stories'
                    }}
                  >
                    {c.next}
                  </Button>
                )}
              </QuestionRun>
              <Button
                kind="soft"
                icon="story"
                onClick={() => {
                  setAsking(false)
                  window.scrollTo({ top: 0 })
                }}
              >
                {c.again}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
