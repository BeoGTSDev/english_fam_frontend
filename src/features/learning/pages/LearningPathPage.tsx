import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf, type AppLanguage } from '../../../shared/i18n/language'
import { Icon } from '../../../shared/ui/Icon'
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
import { learningCopy, type LearningCopy } from '../learning.copy'
import type { PathItem, PathLesson } from '../learning.types'
import { useOpenLesson } from '../useOpenLesson'

function Facts({
  item,
  language,
  c,
}: {
  item: PathLesson
  language: AppLanguage
  c: LearningCopy
}) {
  const area = progressCopy(language).areas[item.domain]
  return (
    <p className="text-sm text-ink-soft">
      {[area, item.level && `${c.level} ${item.level}`]
        .filter(Boolean)
        .join(' · ')}
    </p>
  )
}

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
  const [all, setAll] = useState(false)
  const [first, ...rest] = path.value?.items ?? []
  return (
    <div className="space-y-6">
      <PageHeader title={c.path.title} intro={c.path.intro} />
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
              <h3 className="text-xl font-semibold">{c.path.next}</h3>
              <Card className="border-l-4 border-l-action">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 basis-64 grow">
                    <p className="text-xl font-bold">{first.title[language]}</p>
                    <Facts item={first} language={language} c={c} />
                    {c.path.reasons[first.reason] && (
                      <p className="mt-2">{c.path.reasons[first.reason]}</p>
                    )}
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
              <h3 className="text-xl font-semibold">{c.path.later}</h3>
              <ol className="space-y-3">
                {(all ? rest : rest.slice(0, 5)).map((item, index) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center gap-4 rounded-2xl border border-line-soft bg-surface p-4 shadow-card"
                  >
                    <span
                      aria-hidden="true"
                      className={`grid size-10 shrink-0 place-items-center rounded-full font-semibold ${item.locked ? 'bg-hover text-ink-soft' : 'bg-brand-subtle text-action'}`}
                    >
                      {item.locked ? <Icon name="lock" /> : index + 2}
                    </span>
                    <div className="min-w-0 basis-40 grow">
                      <p className="font-semibold">{item.title[language]}</p>
                      <Facts item={item} language={language} c={c} />
                      {(item.locked || c.path.reasons[item.reason]) && (
                        <p className="text-sm text-ink-soft">
                          {item.locked
                            ? c.path.locked
                            : c.path.reasons[item.reason]}
                        </p>
                      )}
                    </div>
                    {!item.locked && (
                      <Button
                        kind="secondary"
                        aria-label={`${item.sessionId ? c.path.resume : c.path.start}: ${item.title[language]}`}
                        disabled={lesson.busy}
                        onClick={() => open(item)}
                      >
                        {item.sessionId ? c.path.resume : c.path.start}
                      </Button>
                    )}
                  </li>
                ))}
              </ol>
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
              <h3 className="text-xl font-semibold">{c.path.done}</h3>
              <ul className="space-y-3">
                {path.value.completed.map((item) => (
                  <li
                    key={item.skillId}
                    className="flex flex-wrap items-center gap-4 rounded-2xl border border-line-soft bg-surface p-4 shadow-card"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-success-soft text-success">
                      <Icon name="check" />
                    </span>
                    <div className="min-w-0 basis-40 grow">
                      <p className="font-semibold">{item.title[language]}</p>
                      <Facts item={item} language={language} c={c} />
                    </div>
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
                    <Button
                      kind="ghost"
                      aria-label={`${c.path.again}: ${item.title[language]}`}
                      onClick={() =>
                        void lesson.open({
                          sessionId: item.sessionId,
                          roadmapItemId: null,
                        })
                      }
                    >
                      {c.path.again}
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
