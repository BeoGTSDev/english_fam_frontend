import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { ApprovalList } from '../../../shared/approvals'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { createWritingApi } from '../api/writing-api'
import { EnglishText, TaskText } from '../components/TaskText'
import { writingCopy } from '../writing.copy'

/** The administrator reads the writing tasks and approves them. */
export function WritingTasksPanel({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = writingCopy(locale)
  const language = languageOf(locale)
  const load = useLoad(
    'writing-tasks',
    useCallback(
      (signal: AbortSignal) => createWritingApi(request, signal).adminTasks(),
      [request],
    ),
  )
  return (
    <ApprovalList
      kind="task"
      label={c.admin.tasks}
      load={load}
      levelOf={(task) => task.grade}
      note={(task) => task.skill[language]}
      send={createWritingApi(request).approve}
      groupSize={6}
      locale={locale}
      language={language}
      c={{ ...c, ...c.admin, level: c.grade }}
    >
      {(task) => (
        <>
          <p className="text-sm text-ink-soft">
            {[
              c.grade(task.grade),
              task.skill[language],
              c.words(task.minWords, task.maxWords),
            ].join(' · ')}
          </p>
          <TaskText task={task} language={language} c={c} />
          <EnglishText title={c.sample} text={task.sampleAnswer} />
        </>
      )}
    </ApprovalList>
  )
}
