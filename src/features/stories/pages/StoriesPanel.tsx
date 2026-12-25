import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { ApprovalList } from '../../../shared/approvals'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { AnswerKey } from '../../content'
import { createStoriesApi } from '../stories-api'
import { storiesCopy } from '../stories.copy'

/** The administrator reads the stories with their questions and approves them. */
export function StoriesPanel({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = storiesCopy(locale)
  const language = languageOf(locale)
  const load = useLoad(
    'admin-stories',
    useCallback(
      (signal: AbortSignal) => createStoriesApi(request, signal).all(),
      [request],
    ),
  )
  return (
    <ApprovalList
      kind="story"
      label={c.admin.label}
      load={load}
      levelOf={(story) => story.level}
      note={(story) => story.title[language === 'vi' ? 'en' : 'vi']}
      send={createStoriesApi(request).approve}
      groupSize={6}
      locale={locale}
      language={language}
      c={{ ...c, ...c.admin }}
    >
      {(story) => (
        <>
          <div className="space-y-3">
            {story.lines.map((line) => (
              <div key={line.en}>
                <p lang="en">{line.en}</p>
                <p lang="vi" className="text-ink-soft">
                  {line.vi}
                </p>
              </div>
            ))}
          </div>
          <ol className="divide-y divide-line-soft border-t border-line-soft">
            {story.questions.map((question, index) => (
              <li key={question.id} className="space-y-2 py-4">
                <p lang="en" className="font-semibold">
                  {index + 1}. {question.text}
                </p>
                <AnswerKey item={{ ...question, answers: null }} c={c} />
                <p className="text-sm text-ink-soft">
                  {question.explanation[language]}
                </p>
              </li>
            ))}
          </ol>
        </>
      )}
    </ApprovalList>
  )
}
