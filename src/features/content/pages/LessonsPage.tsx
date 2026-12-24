import { useCallback, useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { Confirm } from '../../../shared/ui/Confirm'
import { Meter } from '../../../shared/ui/Meter'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { createContentApi } from '../api/content-api'
import { LessonPreview } from '../components/LessonPreview'
import { LevelFilter } from '../components/LevelFilter'
import { contentCopy, contentError } from '../content.copy'
import type { LessonSummary } from '../content.types'

// The server accepts at most 20 lessons at once.
const groupSize = 10

export function LessonsPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = contentCopy(locale)
  const l = c.lessons
  const language = languageOf(locale)
  const api = useMemo(() => createContentApi(request), [request])
  const lessons = useLoad(
    'lessons',
    useCallback((signal: AbortSignal) => api.lessons(signal), [api]),
  )
  const command = useCommand((error) => contentError(error, c))
  const [level, setLevel] = useState(0)
  const [waitingOnly, setWaitingOnly] = useState(true)
  const [reading, setReading] = useState<LessonSummary | null>(null)
  const [asking, setAsking] = useState(false)
  const [progress, setProgress] = useState('')
  const all = [...(lessons.value ?? [])].sort(
    (a, b) => (a.level ?? 0) - (b.level ?? 0) || (a.code < b.code ? -1 : 1),
  )
  const shown = all.filter(
    (item) =>
      (level === 0 || item.level === level) &&
      (!waitingOnly || item.status === 'DRAFT'),
  )
  const drafts = shown.filter((item) => item.status === 'DRAFT')

  const publish = async (item: LessonSummary) => {
    const next = drafts[drafts.indexOf(item) + 1] ?? null
    const done = await command.run(
      'publish',
      item.versionId,
      async (key) => void (await api.releaseLesson(item.versionId, key)),
      `${l.published} ${item.title[language]}. ${next ? l.next : ''}`.trim(),
    )
    if (done) setReading(next)
    lessons.reload()
  }
  const publishAll = async () => {
    const items = [...drafts]
    await command.run(
      'publish-all',
      items.map((item) => item.versionId),
      async () => {
        // Each group is complete by itself, so a stop in the middle loses nothing.
        for (let from = 0; from < items.length; from += groupSize) {
          const group = items.slice(from, from + groupSize)
          setProgress(l.progress(from + group.length, items.length))
          await api.releaseLessons(
            group.map((item) => item.versionId),
            crypto.randomUUID(),
          )
        }
      },
      l.allDone(items.length),
    )
    setProgress('')
    setAsking(false)
    lessons.reload()
  }

  return (
    <section aria-label={l.title} className="space-y-6">
      <PageHeader title={l.title} intro={l.intro} />
      <div className="sticky top-16 z-10 lg:top-4">
        {progress && (
          <p
            role="status"
            className="rounded-xl border border-line bg-surface p-4 font-medium shadow-card"
          >
            {progress}
          </p>
        )}
        {!reading && command.notice && (
          <Alert tone="success">{command.notice}</Alert>
        )}
        {!reading && command.error && (
          <Alert tone="danger">{command.error}</Alert>
        )}
      </div>
      {reading && (
        <LessonPreview
          key={reading.versionId}
          c={c}
          summary={reading}
          load={api.lesson}
          language={language}
          notice={command.notice}
          error={command.error}
          busy={command.busy}
          onPublish={() => void publish(reading)}
          onClose={() => {
            if (command.busy) return
            command.clear()
            setReading(null)
          }}
        />
      )}
      {lessons.value ? (
        <>
          <Card>
            <Meter
              label={l.done}
              value={all.filter((item) => item.status === 'PUBLISHED').length}
              max={all.length}
            />
          </Card>
          <div className="grid grid-cols-2 gap-4">
            <LevelFilter
              c={c}
              level={level}
              onLevel={(value) => {
                setLevel(value)
                setAsking(false)
              }}
              waitingOnly={waitingOnly}
              onWaitingOnly={(value) => {
                setWaitingOnly(value)
                setAsking(false)
              }}
            />
          </div>
          {shown.length ? (
            <ul className="space-y-3">
              {shown.map((item) => (
                <li
                  key={item.versionId}
                  className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-line-soft bg-surface p-4 shadow-card"
                >
                  <div className="min-w-0 grow basis-56">
                    <p className="font-semibold">{item.title[language]}</p>
                    <p className="text-sm text-ink-soft">
                      {item.skills.map((skill) => skill[language]).join(', ')}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="info">
                      {c.level} {item.level}
                    </Badge>
                    <Badge
                      tone={item.status === 'PUBLISHED' ? 'success' : 'warning'}
                    >
                      {c.status[item.status]}
                    </Badge>
                  </div>
                  <Button
                    kind="secondary"
                    icon="eye"
                    aria-label={`${item.status === 'DRAFT' ? l.read : l.view}: ${item.title[language]}`}
                    onClick={() => {
                      command.clear()
                      setReading(item)
                    }}
                  >
                    {item.status === 'DRAFT' ? l.read : l.view}
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="check" title={l.none}>
              {l.noneHint}
            </EmptyState>
          )}
          {drafts.length > 1 &&
            (asking ? (
              <Confirm
                question={l.allConfirm(drafts.length)}
                yes={l.allYes}
                no={c.cancel}
                busy={command.busy}
                onCancel={() => setAsking(false)}
                onConfirm={() => void publishAll()}
              />
            ) : (
              <Button
                kind="secondary"
                disabled={command.busy}
                onClick={() => setAsking(true)}
              >
                {l.all(drafts.length)}
              </Button>
            ))}
        </>
      ) : lessons.failed ? (
        <LoadFailed
          message={c.failed}
          retry={c.retry}
          onRetry={lessons.reload}
        />
      ) : (
        <Loading label={c.loading} />
      )}
    </section>
  )
}
