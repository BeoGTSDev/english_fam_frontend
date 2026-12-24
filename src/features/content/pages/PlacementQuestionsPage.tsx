import { useCallback, useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { Confirm } from '../../../shared/ui/Confirm'
import { Listen } from '../../../shared/ui/Speak'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  fieldClass,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { createContentApi } from '../api/content-api'
import { AnswerKey } from '../components/AnswerKey'
import { LevelFilter } from '../components/LevelFilter'
import { PlacementCard } from '../components/PlacementCard'
import { contentCopy, contentError } from '../content.copy'
import { areas, type Area } from '../content.types'

// The server accepts at most 100 questions at once.
const groupSize = 100

export function PlacementQuestionsPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = contentCopy(locale)
  const q = c.questions
  const language = languageOf(locale)
  const api = useMemo(() => createContentApi(request), [request])
  const [area, setArea] = useState<Area>('VOC')
  const [level, setLevel] = useState(0)
  const [waitingOnly, setWaitingOnly] = useState(true)
  const [asking, setAsking] = useState(false)
  const questions = useLoad(
    area,
    useCallback(
      (signal: AbortSignal) => api.placementQuestions(area, signal),
      [api, area],
    ),
  )
  const placement = useLoad('placement', api.placement)
  const command = useCommand((error) => contentError(error, c))
  const shown = questions.value
    ?.filter(
      (item) =>
        (level === 0 || item.level === level) &&
        (!waitingOnly || item.status === 'DRAFT'),
    )
    .sort((a, b) => (a.level ?? 0) - (b.level ?? 0))
  const drafts = shown?.filter((item) => item.status === 'DRAFT') ?? []
  const refresh = () => {
    questions.reload()
    placement.reload()
  }
  const approve = async () => {
    const ids = drafts.map((item) => item.versionId)
    const done = await command.run(
      'approve',
      ids,
      async () => {
        // Each group is complete by itself, so a stop in the middle loses nothing.
        for (let from = 0; from < ids.length; from += groupSize)
          await api.approveQuestions(
            ids.slice(from, from + groupSize),
            crypto.randomUUID(),
          )
      },
      q.approved(ids.length),
    )
    if (done) setAsking(false)
    refresh()
  }
  const filter =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value)
      setAsking(false)
    }

  return (
    <section aria-label={q.title} className="space-y-6">
      <PageHeader title={q.title} intro={q.intro} />
      <div className="sticky top-16 z-10 lg:top-4">
        {command.notice && <Alert tone="success">{command.notice}</Alert>}
        {command.error && <Alert tone="danger">{command.error}</Alert>}
      </div>
      {placement.value && (
        <PlacementCard
          c={c}
          setup={placement.value}
          busy={command.busy}
          onOpen={async () => {
            const done = await command.run(
              'open',
              null,
              () => api.openPlacement(),
              c.placement.done,
            )
            placement.reload()
            return done
          }}
        />
      )}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 [&>:first-child]:col-span-2 sm:[&>:first-child]:col-span-1">
        <Field label={q.area}>
          <select
            className={fieldClass}
            value={area}
            onChange={(event) => filter(setArea)(event.target.value as Area)}
          >
            {areas.map((item) => (
              <option key={item} value={item}>
                {c.area[item]}
              </option>
            ))}
          </select>
        </Field>
        <LevelFilter
          c={c}
          level={level}
          onLevel={filter(setLevel)}
          waitingOnly={waitingOnly}
          onWaitingOnly={filter(setWaitingOnly)}
        />
      </div>
      {shown ? (
        shown.length ? (
          <>
            <ol className="space-y-4">
              {shown.map((item) => (
                <li key={item.versionId}>
                  <Card>
                    <div className="mb-3 flex flex-wrap gap-2">
                      <Badge tone="info">
                        {c.level} {item.level}
                      </Badge>
                      <Badge
                        tone={
                          item.status === 'APPROVED' ? 'success' : 'warning'
                        }
                      >
                        {c.status[item.status]}
                      </Badge>
                      <span className="text-sm text-ink-soft">
                        {item.skills.map((skill) => skill[language]).join(', ')}
                      </span>
                    </div>
                    <p lang="en" className="font-medium whitespace-pre-line">
                      {item.text}
                    </p>
                    {item.listen && (
                      <Listen script={item.listen} language={language} reveal />
                    )}
                    <AnswerKey
                      options={item.options}
                      correct={item.correct}
                      label={c.answer}
                    />
                  </Card>
                </li>
              ))}
            </ol>
            {drafts.length > 0 && (
              <div className="sticky bottom-0 -mx-4 border-t border-line-soft bg-canvas/95 px-4 py-4 backdrop-blur sm:mx-0 sm:px-0">
                {asking ? (
                  <Confirm
                    question={q.confirm(drafts.length)}
                    yes={q.yes}
                    no={c.cancel}
                    busy={command.busy}
                    onCancel={() => setAsking(false)}
                    onConfirm={() => void approve()}
                  />
                ) : (
                  <Button
                    icon="check"
                    className="w-full sm:w-auto"
                    disabled={command.busy}
                    onClick={() => setAsking(true)}
                  >
                    {q.approve(drafts.length)}
                  </Button>
                )}
              </div>
            )}
          </>
        ) : (
          <EmptyState icon="check" title={q.none}>
            {q.noneHint}
          </EmptyState>
        )
      ) : questions.failed ? (
        <LoadFailed message={c.failed} retry={c.retry} onRetry={refresh} />
      ) : (
        <Loading label={c.loading} />
      )}
    </section>
  )
}
