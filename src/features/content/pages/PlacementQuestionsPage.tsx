import { useCallback, useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import {
  ApproveAll,
  NothingWaiting,
  useApprovals,
} from '../../../shared/approvals'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { Groups, Row } from '../../../shared/ui/List'
import { Select } from '../../../shared/ui/Select'
import {
  Alert,
  Button,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { createContentApi } from '../api/content-api'
import { AnswerKey } from '../components/AnswerKey'
import { LevelFilter } from '../components/LevelFilter'
import { PlacementCard } from '../components/PlacementCard'
import { contentCopy, contentError } from '../content.copy'
import { areas, type Area, type Question } from '../content.types'

// Small groups keep the count moving; the server accepts at most 100.
const groupSize = 16
const screenful = 30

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
  const [area, setArea] = useState<Area | 'ALL'>(areas[0])
  const [level, setLevel] = useState(0)
  const [waitingOnly, setWaitingOnly] = useState(true)
  const [length, setLength] = useState(screenful)
  const questions = useLoad(
    area,
    useCallback(
      (signal: AbortSignal) =>
        api.placementQuestions(area === 'ALL' ? null : area, signal),
      [api, area],
    ),
  )
  const placement = useLoad('placement', api.placement)
  const command = useCommand((error) => contentError(error, c))
  const approvals = useApprovals('question', (state) => {
    placement.reload()
    if (state.failed) questions.reload()
  })
  const isWaiting = (item: Question) =>
    item.status === 'DRAFT' && !approvals.sent.has(item.versionId)
  const isApproved = (item: Question) =>
    item.status === 'APPROVED' || approvals.done.has(item.versionId)
  const shown = questions.value
    ?.filter(
      (item) =>
        (level === 0 || item.level === level) &&
        (!waitingOnly || isWaiting(item)),
    )
    .sort((a, b) => (a.level ?? 0) - (b.level ?? 0))
  const drafts = shown?.filter(isWaiting) ?? []
  const refresh = () => {
    questions.reload()
    placement.reload()
  }
  const approve = () => {
    approvals.approve(
      drafts.map((item) => item.versionId),
      api.approveQuestions,
      { size: groupSize },
    )
  }

  return (
    <section aria-label={q.title} className="space-y-4">
      <PageHeader title={q.title} />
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
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 [&>:first-child]:col-span-2 sm:[&>:first-child]:col-span-1">
        <Select
          hideLabel
          label={q.area}
          options={(['ALL', ...areas] as const).map((item) => ({
            value: item,
            text: c.area[item] ?? item,
          }))}
          value={area}
          onChange={(value) => {
            setArea(value)
            setLength(screenful)
          }}
        />
        <LevelFilter
          c={c}
          level={level}
          onLevel={setLevel}
          waitingOnly={waitingOnly}
          onWaitingOnly={setWaitingOnly}
        />
      </div>
      {shown ? (
        shown.length ? (
          <>
            {drafts.length > 0 && (
              <ApproveAll
                label={q.approve(drafts.length)}
                question={q.confirm(drafts.length)}
                yes={q.yes}
                no={c.cancel}
                onApprove={approve}
              />
            )}
            <Groups
              items={shown.slice(0, length)}
              by={(item) => `${c.level} ${item.level}`}
            >
              {(item) => (
                <Row
                  key={item.versionId}
                  title={
                    <span lang="en" className="whitespace-pre-line">
                      {item.text}
                    </span>
                  }
                  note={[
                    ...item.skills.map((skill) => skill[language]),
                    ...(waitingOnly || isApproved(item)
                      ? []
                      : [c.status[item.status]]),
                  ].join(' · ')}
                >
                  <AnswerKey item={item} c={c} />
                </Row>
              )}
            </Groups>
            {shown.length > length && (
              <Button kind="soft" onClick={() => setLength(length + screenful)}>
                {c.more(Math.min(screenful, shown.length - length))}
              </Button>
            )}
          </>
        ) : (
          <NothingWaiting
            title={area === 'ALL' && !level ? q.allDone : q.none}
            seeAll={q.seeAll}
            onSeeAll={waitingOnly ? () => setWaitingOnly(false) : undefined}
          />
        )
      ) : questions.failed ? (
        <LoadFailed message={c.failed} retry={c.retry} onRetry={refresh} />
      ) : (
        <Loading label={c.loading} />
      )}
    </section>
  )
}
