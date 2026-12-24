import { useCallback, useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import {
  ApproveAll,
  NothingWaiting,
  useApprovals,
} from '../../../shared/approvals'
import { useLoad } from '../../../shared/hooks/useLoad'
import { useReadAhead } from '../../../shared/hooks/useReadAhead'
import { languageOf } from '../../../shared/i18n/language'
import { Groups, Row } from '../../../shared/ui/List'
import { Meter } from '../../../shared/ui/Meter'
import { Badge, LoadFailed, Loading } from '../../../shared/ui/ui'
import { createContentApi } from '../api/content-api'
import { LessonPreview } from '../components/LessonPreview'
import { LevelFilter } from '../components/LevelFilter'
import { contentCopy } from '../content.copy'
import type { LessonSummary } from '../content.types'

// Small groups keep the count moving; the server accepts at most 20.
const groupSize = 4

export function LessonsPanel({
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
  const approvals = useApprovals('lesson', (state) => {
    if (state.failed) lessons.reload()
  })
  const [level, setLevel] = useState(0)
  const [waitingOnly, setWaitingOnly] = useState(true)
  const [reading, setReading] = useState<LessonSummary | null>(null)
  const [notice, setNotice] = useState('')
  const isWaiting = (item: LessonSummary) =>
    item.status === 'DRAFT' && !approvals.sent.has(item.versionId)
  const isPublished = (item: LessonSummary) =>
    item.status === 'PUBLISHED' || approvals.done.has(item.versionId)
  const all = [...(lessons.value ?? [])].sort(
    (a, b) => (a.level ?? 0) - (b.level ?? 0) || (a.code < b.code ? -1 : 1),
  )
  const shown = all.filter(
    (item) =>
      (level === 0 || item.level === level) &&
      (!waitingOnly || isWaiting(item)),
  )
  const drafts = shown.filter(isWaiting)
  const read = useReadAhead(
    api.lesson,
    drafts[reading ? drafts.indexOf(reading) + 1 : 0]?.versionId,
  )

  const approve = (items: LessonSummary[], quiet: boolean) =>
    approvals.approve(
      items.map((item) => item.versionId),
      api.releaseLessons,
      { size: groupSize, quiet },
    )

  return (
    <section aria-label={l.title} className="space-y-4">
      {reading && (
        <LessonPreview
          key={reading.versionId}
          c={c}
          summary={reading}
          load={read}
          locale={locale}
          notice={notice}
          waiting={isWaiting(reading)}
          onPublish={() => {
            const next = drafts[drafts.indexOf(reading) + 1] ?? null
            approve([reading], true)
            setNotice(
              `${l.published} ${reading.title[language]}. ${next ? l.next : ''}`.trim(),
            )
            setReading(next)
          }}
          onClose={() => setReading(null)}
        />
      )}
      {lessons.value ? (
        <>
          <Meter
            label={l.done}
            value={all.filter(isPublished).length}
            max={all.length}
          />
          <div className="grid grid-cols-2 gap-3">
            <LevelFilter
              c={c}
              level={level}
              onLevel={(value) => {
                setLevel(value)
              }}
              waitingOnly={waitingOnly}
              onWaitingOnly={(value) => {
                setWaitingOnly(value)
              }}
            />
          </div>
          {drafts.length > 1 && (
            <ApproveAll
              label={l.all(drafts.length)}
              question={l.allConfirm(drafts.length)}
              yes={l.allYes}
              no={c.cancel}
              onApprove={() => approve(drafts, false)}
            />
          )}
          {shown.length ? (
            <Groups items={shown} by={(item) => `${c.level} ${item.level}`}>
              {(item) => {
                const title = item.title[language]
                const skills = item.skills
                  .map((skill) => skill[language])
                  .filter((name) => name !== title)
                return (
                  <Row
                    key={item.versionId}
                    title={title}
                    note={skills.join(' · ')}
                    end={
                      !waitingOnly && (
                        <Badge tone={isPublished(item) ? 'success' : 'warning'}>
                          {
                            c.status[
                              isPublished(item) ? 'PUBLISHED' : item.status
                            ]
                          }
                        </Badge>
                      )
                    }
                    label={`${isWaiting(item) ? l.read : l.view}: ${title}`}
                    onClick={() => {
                      setNotice('')
                      setReading(item)
                    }}
                  />
                )
              }}
            </Groups>
          ) : (
            <NothingWaiting
              title={l.none}
              seeAll={l.seeAll}
              onSeeAll={waitingOnly ? () => setWaitingOnly(false) : undefined}
            />
          )}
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
