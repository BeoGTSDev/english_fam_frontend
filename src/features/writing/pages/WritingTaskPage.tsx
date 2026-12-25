import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useTapWords } from '../../../shared/dictionary/useTapWords'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import {
  Alert,
  BackLink,
  Button,
  Card,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { createWritingApi } from '../api/writing-api'
import { MarksList } from '../components/MarksList'
import { EnglishText, TaskText } from '../components/TaskText'
import { WritingEditor } from '../components/WritingEditor'
import { writingCopy } from '../writing.copy'
import type { TaskDetail } from '../writing.types'

export function WritingTaskPage({
  request,
  locale,
  param,
}: {
  request: AuthorizedApiRequest
  locale: string
  param: string
}) {
  const c = writingCopy(locale)
  const s = c.student
  const language = languageOf(locale)
  const loaded = useLoad(
    param,
    useCallback(
      (signal: AbortSignal) => createWritingApi(request, signal).task(param),
      [request, param],
    ),
  )
  const [changed, setChanged] = useState<TaskDetail | null>(null)
  const words = useTapWords(request, locale)
  const [again, setAgain] = useState(false)
  const detail =
    changed?.task.id === loaded.value?.task.id
      ? (changed ?? loaded.value)
      : loaded.value
  const latest = detail?.pieces[0]
  const writing = !latest || latest.status === 'DRAFT' || again
  const marked = detail?.pieces.find((piece) => piece.status === 'MARKED')
  return (
    <div className="space-y-5">
      <div>
        <BackLink href="#/writing" text={s.back} />
        {detail && <PageHeader title={detail.task.title[language]} />}
      </div>
      {!detail ? (
        loaded.failed ? (
          <LoadFailed
            message={c.failed}
            retry={c.retry}
            onRetry={loaded.reload}
          />
        ) : (
          <Loading label={c.loading} />
        )
      ) : (
        <>
          {!writing && latest.status === 'SUBMITTED' && detail.hasMarker && (
            <Alert tone="success">{s.waiting}</Alert>
          )}
          <Card>
            <TaskText
              brief={!writing}
              task={detail.task}
              language={language}
              english={words.english}
              c={c}
            />
            {words.panel}
          </Card>
          {!detail.hasMarker && latest?.status !== 'MARKED' && (
            <p className="rounded-2xl bg-warning-soft px-4 py-3">
              {s.noMarker}
            </p>
          )}
          {writing ? (
            <WritingEditor
              detail={detail}
              start={latest?.body ?? ''}
              save={(body, submit) =>
                createWritingApi(request).save(param, body, submit)
              }
              onSubmitted={(result) => {
                setAgain(false)
                setChanged(result)
              }}
              c={c}
            />
          ) : (
            latest.status === 'SUBMITTED' && (
              <Card>
                <EnglishText title={s.label} text={latest.body} />
              </Card>
            )
          )}
          {marked?.marks && (
            <Card className="space-y-5">
              {marked.comment && (
                <section>
                  <h3 className="mb-2 font-semibold">{c.comment}</h3>
                  <p className="break-words whitespace-pre-line">
                    {marked.comment}
                  </p>
                </section>
              )}
              {!writing && latest.status === 'MARKED' && (
                <EnglishText title={s.label} text={marked.body} />
              )}
              <section>
                <h3 className="font-semibold">{s.marks}</h3>
                <MarksList marks={marked.marks} c={c} />
              </section>
              {detail.sampleAnswer && (
                <EnglishText title={c.sample} text={detail.sampleAnswer} />
              )}
              {!writing && latest.status === 'MARKED' && (
                <Button
                  kind="secondary"
                  icon="pencil"
                  onClick={() => setAgain(true)}
                >
                  {s.again}
                </Button>
              )}
            </Card>
          )}
        </>
      )}
    </div>
  )
}
