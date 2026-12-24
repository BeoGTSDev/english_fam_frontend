import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import type { AppLanguage } from '../../../shared/i18n/language'
import { List, Row } from '../../../shared/ui/List'
import { Listen } from '../../../shared/ui/Speak'
import { StartCard } from '../../../shared/ui/StartCard'
import { Button, EmptyState, LoadFailed, Loading } from '../../../shared/ui/ui'
import { createLearningApi } from '../api/learning-api'
import type { LearningCopy } from '../learning.copy'
import type { Mistake } from '../learning.types'
import { RightAnswer } from './ChoiceQuestion'
import { QuestionRun } from './QuestionRun'

/** One mistake: the question, and what is right once it is opened. */
function MistakeRow({
  mistake,
  language,
  c,
}: {
  mistake: Mistake
  language: AppLanguage
  c: LearningCopy
}) {
  const [open, setOpen] = useState(false)
  const chosen = mistake.options.find(
    (option) => option.key === mistake.feedback.selectedKey,
  )
  return (
    <Row
      // A long text comes before its question, and only the question is shown first.
      title={
        <span
          lang="en"
          className={open ? 'whitespace-pre-line' : 'line-clamp-2'}
        >
          {open ? mistake.text : mistake.text.split('\n\n').at(-1)}
        </span>
      }
      note={
        chosen && (
          <>
            {c.run.yours}: <span lang="en">{chosen.text}</span>
          </>
        )
      }
      expanded={open}
      onClick={() => setOpen(!open)}
    >
      {open && (
        <>
          {mistake.listen && (
            <Listen script={mistake.listen} language={language} reveal />
          )}
          <RightAnswer
            question={mistake}
            feedback={mistake.feedback}
            language={language}
            c={c}
          />
        </>
      )}
    </Row>
  )
}

/** The mistake notebook: read what went wrong, then put it right. */
export function MistakesPanel({
  request,
  language,
  c,
}: {
  request: AuthorizedApiRequest
  language: AppLanguage
  c: LearningCopy
}) {
  const [running, setRunning] = useState(false)
  const mistakes = useLoad(
    'mistakes',
    useCallback(
      (signal: AbortSignal) => createLearningApi(request, signal).mistakes(),
      [request],
    ),
  )
  if (mistakes.failed)
    return (
      <LoadFailed
        message={c.failed}
        retry={c.retry}
        onRetry={mistakes.reload}
      />
    )
  if (!mistakes.value) return <Loading label={c.loading} />
  const { total, items } = mistakes.value
  if (items.length === 0)
    return (
      <EmptyState icon="check" title={c.mistakes.empty}>
        {c.mistakes.emptyText}
      </EmptyState>
    )
  if (running)
    return (
      <QuestionRun
        questions={items}
        answer={(id, attempt, given) =>
          createLearningApi(request).answerPractice(
            items.find((item) => item.id === id)!.sessionId,
            id,
            attempt,
            given,
          )
        }
        language={language}
        c={c}
      >
        {() => (
          <Button
            onClick={() => {
              setRunning(false)
              mistakes.reload()
            }}
          >
            {c.mistakes.back}
          </Button>
        )}
      </QuestionRun>
    )
  return (
    <>
      <StartCard
        title={c.mistakes.redo(items.length)}
        text={
          total > items.length
            ? c.mistakes.rest(total - items.length)
            : undefined
        }
        action={c.path.start}
        onStart={() => setRunning(true)}
      />
      <List>
        {items.map((mistake) => (
          <MistakeRow
            key={mistake.id}
            mistake={mistake}
            language={language}
            c={c}
          />
        ))}
      </List>
    </>
  )
}
