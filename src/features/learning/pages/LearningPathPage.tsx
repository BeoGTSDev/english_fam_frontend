import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { Icon } from '../../../shared/ui/Icon'
import { List, Row } from '../../../shared/ui/List'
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
import { progressCopy } from '../../progress'
import { createLearningApi } from '../api/learning-api'
import { learningCopy } from '../learning.copy'
import type { PathItem, PathLesson } from '../learning.types'
import { useOpenLesson } from '../useOpenLesson'

export function LearningPathPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = learningCopy(locale)
  const language = languageOf(locale)
  const states = progressCopy(locale).states
  const path = useLoad(
    'path',
    useCallback(
      (signal: AbortSignal) => createLearningApi(request, signal).path(),
      [request],
    ),
  )
  const lesson = useOpenLesson(request, locale)
  const open = (item: PathItem) =>
    void lesson.open({ sessionId: item.sessionId, roadmapItemId: item.id })
  const facts = (item: PathLesson) =>
    [
      progressCopy(locale).areas[item.domain],
      item.level && `${c.level} ${item.level}`,
    ]
      .filter(Boolean)
      .join(' · ')
  const [all, setAll] = useState(false)
  const [first, ...rest] = path.value?.items ?? []
  return (
    <div className="space-y-6">
      <PageHeader title={c.path.title} />
      {lesson.error && <Alert tone="danger">{lesson.error}</Alert>}
      {path.failed ? (
        <LoadFailed message={c.failed} retry={c.retry} onRetry={path.reload} />
      ) : path.value === undefined ? (
        <Loading label={c.loading} />
      ) : path.value === null ? (
        <EmptyState icon="flag" title={c.path.empty}>
          <p>{c.path.emptyText}</p>
          <Button
            className="mt-4"
            onClick={() => {
              window.location.hash = '/home'
            }}
          >
            {c.path.emptyLink}
          </Button>
        </EmptyState>
      ) : (
        <>
          {first ? (
            <section className="space-y-3">
              <h3 className="text-lg font-semibold">{c.path.next}</h3>
              <Card className="border-l-4 border-l-action p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 basis-64 grow">
                    <p className="text-lg font-bold">{first.title[language]}</p>
                    <p className="text-sm text-ink-soft">
                      {[facts(first), c.path.reasons[first.reason]]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <Button
                    className="w-full sm:w-auto"
                    disabled={lesson.busy || first.locked}
                    onClick={() => open(first)}
                  >
                    {first.sessionId ? c.path.resume : c.path.start}
                  </Button>
                </div>
              </Card>
            </section>
          ) : (
            <EmptyState icon="star" title={c.path.allDone}>
              {c.path.allDoneText}
            </EmptyState>
          )}
          {rest.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-lg font-semibold">{c.path.later}</h3>
              <List ordered>
                {(all ? rest : rest.slice(0, 5)).map((item, index) => (
                  <Row
                    key={item.id}
                    lead={
                      <span
                        aria-hidden="true"
                        className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold ${item.locked ? 'bg-hover text-ink-soft' : 'bg-brand-subtle text-action'}`}
                      >
                        {item.locked ? (
                          <Icon name="lock" className="size-4" />
                        ) : (
                          index + 2
                        )}
                      </span>
                    }
                    title={item.title[language]}
                    note={
                      item.locked
                        ? `${facts(item)} · ${c.path.locked}`
                        : facts(item)
                    }
                    {...(!item.locked && {
                      label: `${item.sessionId ? c.path.resume : c.path.start}: ${item.title[language]}`,
                      disabled: lesson.busy,
                      onClick: () => open(item),
                    })}
                  />
                ))}
              </List>
              {!all && rest.length > 5 && (
                <Button
                  kind="secondary"
                  icon="down"
                  onClick={() => setAll(true)}
                >
                  {c.path.all(rest.length)}
                </Button>
              )}
            </section>
          )}
          {path.value.completed.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-lg font-semibold">{c.path.done}</h3>
              <List>
                {path.value.completed.map((item) => (
                  <Row
                    key={item.skillId}
                    lead={
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-success-soft text-success">
                        <Icon name="check" className="size-4" />
                      </span>
                    }
                    title={item.title[language]}
                    note={facts(item)}
                    end={
                      <Badge
                        tone={
                          item.mastery === 'MASTERED'
                            ? 'success'
                            : item.mastery === 'NEEDS_REVIEW'
                              ? 'warning'
                              : 'info'
                        }
                      >
                        {states[item.mastery]}
                      </Badge>
                    }
                    label={`${c.path.again}: ${item.title[language]}, ${states[item.mastery]}`}
                    onClick={() =>
                      void lesson.open({
                        sessionId: item.sessionId,
                        roadmapItemId: null,
                      })
                    }
                  />
                ))}
              </List>
            </section>
          )}
        </>
      )}
    </div>
  )
}
