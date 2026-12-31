import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { Icon } from '../../../shared/ui/Icon'
import { FirstFew, List, Row } from '../../../shared/ui/List'
import { StartCard } from '../../../shared/ui/StartCard'
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import {
  createProgressApi,
  dueText,
  lessonFacts,
  progressCopy,
} from '../../progress'
import { createLearningApi } from '../api/learning-api'
import { learningCopy } from '../learning.copy'
import type { PathItem, PathLesson } from '../learning.types'
import { useOpenLesson } from '../useOpenLesson'

const byLevel = <T extends PathLesson>(items: T[]) =>
  [...items].sort((a, b) => (a.level ?? 0) - (b.level ?? 0))

export function LearningPathPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = learningCopy(locale)
  const language = languageOf(locale)
  const words = progressCopy(locale)
  const { states } = words
  const path = useLoad(
    'path',
    useCallback(
      async (signal: AbortSignal) => {
        const [found, homework] = await Promise.all([
          createLearningApi(request, signal).path(),
          createProgressApi(request, signal).homework(),
        ])
        return (
          found && {
            ...found,
            homework: new Map(
              homework.open.map((item) => [item.skillId, item]),
            ),
          }
        )
      },
      [request],
    ),
  )
  const lesson = useOpenLesson(request, locale)
  const open = (item: PathItem) =>
    void lesson.open({ sessionId: item.sessionId, roadmapItemId: item.id })
  const facts = (item: PathLesson) => {
    const homework = path.value?.homework.get(item.skillId)
    return [
      lessonFacts(item, words),
      homework &&
        `${words.homework.one}, ${dueText(homework, locale, words).replace(/^./, (first) => first.toLowerCase())}`,
    ]
      .filter(Boolean)
      .join(' · ')
  }
  const [first, ...rest] = path.value?.items ?? []
  return (
    <div className="space-y-6">
      <PageHeader title={c.path.title} />
      {lesson.error && <Alert tone="danger">{lesson.error}</Alert>}
      {path.failed ? (
        <LoadFailed message={c.failed} retry={c.retry} onRetry={path.reload} />
      ) : path.value === undefined ? (
        <Loading label={c.loading} shape="start" heading={c.path.later} />
      ) : path.value === null ? (
        <EmptyState title={c.path.empty}>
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
            <StartCard
              title={first.title[language]}
              text={[facts(first), c.path.reasons[first.reason]]
                .filter(Boolean)
                .join(' · ')}
              action={first.sessionId ? c.path.resume : c.path.start}
              disabled={lesson.busy || first.locked}
              who={['an', 'wave']}
              onStart={() => open(first)}
            />
          ) : (
            <EmptyState happy title={c.path.allDone}>
              {c.path.allDoneText}
            </EmptyState>
          )}
          {rest.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-lg font-semibold">{c.path.later}</h3>
              <FirstFew items={rest} few={5} more={c.path.more}>
                {(shown) => (
                  <List ordered>
                    {shown.map((item) => (
                      <Row
                        key={item.id}
                        title={
                          <span
                            className={
                              item.locked ? 'font-normal text-ink-soft' : ''
                            }
                          >
                            {item.title[language]}
                          </span>
                        }
                        note={item.locked ? c.path.locked : facts(item)}
                        end={
                          item.locked && (
                            <span className="text-ink-soft">
                              <Icon name="lock" className="size-5" />
                            </span>
                          )
                        }
                        {...(!item.locked && {
                          label: `${item.sessionId ? c.path.resume : c.path.start}: ${item.title[language]}`,
                          disabled: lesson.busy,
                          onClick: () => open(item),
                        })}
                      />
                    ))}
                  </List>
                )}
              </FirstFew>
            </section>
          )}
          {path.value.completed.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-lg font-semibold">{c.path.done}</h3>
              <FirstFew
                items={byLevel(path.value.completed)}
                few={3}
                more={c.path.more}
              >
                {(shown) => (
                  <List>
                    {shown.map((item) => (
                      <Row
                        key={item.skillId}
                        lead={
                          <span
                            className={`grid size-8 shrink-0 place-items-center rounded-full ${item.passed ? 'bg-success-soft text-success' : 'bg-warning-soft text-warning'}`}
                          >
                            <Icon
                              name={item.passed ? 'check' : 'repeat'}
                              className="size-4"
                            />
                          </span>
                        }
                        title={item.title[language]}
                        note={facts(item)}
                        end={
                          (item.mastery === 'NEEDS_REVIEW' || !item.passed) && (
                            <Badge tone="warning">
                              {item.passed
                                ? states[item.mastery]
                                : c.path.notPassed}
                            </Badge>
                          )
                        }
                        label={`${c.path.again}: ${item.title[language]}, ${item.passed ? states[item.mastery] : c.path.notPassed}`}
                        onClick={() =>
                          void lesson.open({
                            sessionId: item.sessionId,
                            roadmapItemId: null,
                          })
                        }
                      />
                    ))}
                  </List>
                )}
              </FirstFew>
            </section>
          )}
        </>
      )}
    </div>
  )
}
