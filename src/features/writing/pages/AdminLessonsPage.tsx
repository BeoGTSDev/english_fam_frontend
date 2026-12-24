import { useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { Segmented } from '../../../shared/ui/Segmented'
import { PageHeader } from '../../../shared/ui/ui'
import { LessonsPanel } from '../../content'
import { WordsPanel } from '../../words'
import { writingCopy } from '../writing.copy'
import { WritingTasksPanel } from './WritingTasksPanel'

/** Everything the administrator approves for learning, on one page. */
export function AdminLessonsPage(context: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const a = writingCopy(context.locale).admin
  const [tab, setTab] = useState<'lessons' | 'tasks' | 'words'>('lessons')
  return (
    <div className="space-y-4">
      <PageHeader title={a.title} />
      <Segmented
        hideLabel
        label={a.show}
        options={[
          { value: 'lessons', text: a.lessons },
          { value: 'tasks', text: a.tasks },
          { value: 'words', text: a.words },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'lessons' ? (
        <LessonsPanel {...context} />
      ) : tab === 'tasks' ? (
        <WritingTasksPanel {...context} />
      ) : (
        <WordsPanel {...context} />
      )}
    </div>
  )
}
