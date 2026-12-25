import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { FirstFew, List, Row } from '../../../shared/ui/List'
import {
  Badge,
  Button,
  EmptyState,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { createStoriesApi } from '../stories-api'
import { storiesCopy } from '../stories.copy'

/** The student's own level first, then easier and harder ones, nearest first. */
export function StoriesPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = storiesCopy(locale)
  const load = useLoad(
    'stories',
    useCallback(
      (signal: AbortSignal) => createStoriesApi(request, signal).list(),
      [request],
    ),
  )
  const { value } = load
  const stories = value?.stories ?? []
  const own = value?.level ?? 0
  const groups = [
    [c.own, stories.filter(({ level }) => level === own)],
    [
      c.easier,
      stories
        .filter(({ level }) => level < own)
        .sort((a, b) => b.level - a.level),
    ],
    [c.harder, stories.filter(({ level }) => level > own)],
  ] as const
  return (
    <div className="space-y-6">
      <PageHeader title={c.title} />
      {load.failed ? (
        <LoadFailed message={c.failed} retry={c.retry} onRetry={load.reload} />
      ) : value === undefined ? (
        <Loading label={c.loading} />
      ) : value === null ? (
        <EmptyState icon="story" title={c.early}>
          <Button
            className="mt-4"
            onClick={() => {
              window.location.hash = '/home'
            }}
          >
            {c.earlyLink}
          </Button>
        </EmptyState>
      ) : stories.length === 0 ? (
        <EmptyState icon="story" title={c.none}>
          {c.noneText}
        </EmptyState>
      ) : (
        groups.map(
          ([title, items]) =>
            items.length > 0 && (
              <section key={title} className="space-y-3">
                <h3 className="text-lg font-semibold">{title}</h3>
                <FirstFew items={items} few={3} more={c.more}>
                  {(shown) => (
                    <List>
                      {shown.map((story) => (
                        <Row
                          key={story.id}
                          lead={
                            <span
                              aria-hidden="true"
                              className="w-10 shrink-0 text-center text-[2rem] leading-none"
                            >
                              {story.picture}
                            </span>
                          }
                          title={<span lang="en">{story.title.en}</span>}
                          note={[
                            ...(story.level === own
                              ? []
                              : [c.level(story.level)]),
                            story.title.vi,
                          ].join(' · ')}
                          end={
                            story.read && <Badge tone="success">{c.read}</Badge>
                          }
                          href={`#/story/${story.id}`}
                        />
                      ))}
                    </List>
                  )}
                </FirstFew>
              </section>
            ),
        )
      )}
    </div>
  )
}
