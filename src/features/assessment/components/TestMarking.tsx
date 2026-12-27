import { languageOf } from '../../../shared/i18n/language'
import { Icon } from '../../../shared/ui/Icon'
import { useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { AppError } from '../../../shared/errors/app-error'
import { List, Row } from '../../../shared/ui/List'
import { Segmented } from '../../../shared/ui/Segmented'
import {
  Alert,
  Badge,
  Button,
  buttonClass,
  Field,
  fieldClass,
} from '../../../shared/ui/ui'
import {
  createTestAdminApi,
  type Decision,
  type MarkedStudent,
  type SessionDetail,
  type StudentAction,
} from '../api/test-admin-api'
import type { TestAdminCopy } from '../test-admin.copy'
import type { Marks } from '../../../shared/question/answer'
import { CodeStep } from './LiveRoom'
import { MarkTask } from './LongTasks'
import { timeOf } from './TestWhen'
import { QuestionText } from './TestFormReview'

type Videos = Awaited<
  ReturnType<ReturnType<typeof createTestAdminApi>['recordings']>
>

function StudentVideos({
  request,
  id,
  student,
  c,
  locale,
}: {
  request: AuthorizedApiRequest
  id: string
  student: string
  c: TestAdminCopy
  locale: string
}) {
  const m = c.mark
  const [videos, setVideos] = useState<Videos | null>(null)
  const [codeNeeded, setCodeNeeded] = useState(false)
  const [error, setError] = useState('')
  const [at, setAt] = useState(0)
  const open = () => {
    setError('')
    createTestAdminApi(request)
      .recordings(id, student)
      .then(
        (items) => {
          setCodeNeeded(false)
          setVideos(items)
        },
        (failure: unknown) => {
          if (
            failure instanceof AppError &&
            failure.code === 'LIVE_CODE_NEEDED'
          )
            setCodeNeeded(true)
          else setError(c.error)
        },
      )
  }
  if (codeNeeded) return <CodeStep request={request} c={c} onOpen={open} />
  if (!videos)
    return (
      <>
        {error && <Alert tone="danger">{error}</Alert>}
        <Button kind="soft" icon="camera" onClick={open}>
          {m.play}
        </Button>
      </>
    )
  const video = videos[at]
  if (!video) return <p className="text-ink-soft">{m.noVideos}</p>
  return (
    <div className="space-y-2">
      <video
        key={video.url}
        src={video.url}
        className="aspect-video w-full rounded-xl bg-hover"
        controls
        autoPlay
        muted={video.kind !== 'VOICE'}
        onEnded={() => {
          // Goes on with the next minute of the same camera or screen.
          const next = videos.findIndex(
            (item, index) => index > at && item.kind === video.kind,
          )
          if (next >= 0) setAt(next)
        }}
      />
      <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
        {videos.map((item, index) => (
          <button
            key={item.url}
            type="button"
            aria-pressed={index === at}
            className={buttonClass(index === at ? 'primary' : 'soft')}
            onClick={() => setAt(index)}
          >
            {item.kind === 'CAMERA'
              ? c.live.camera
              : item.kind === 'VOICE'
                ? m.voice
                : c.live.screen}{' '}
            {timeOf(item.recorded_at, locale)}
          </button>
        ))}
      </div>
    </div>
  )
}

function StudentWork({
  student,
  session,
  c,
  skills,
  busy,
  locale,
  onMark,
}: {
  student: MarkedStudent
  session: SessionDetail
  busy: boolean
  locale: string
  onMark: (version_id: string, marks: Marks) => void
  c: TestAdminCopy
  skills: Record<string, string>
}) {
  const m = c.mark
  const form = session.forms.find((item) => item.id === student.form_id)
  const given = new Map(student.answers.map((a) => [a.version_id, a]))
  // What still needs the Admin comes first.
  const questions = (form?.questions ?? [])
    .map((question, index) => ({ question, index }))
    .sort((a, b) => Number(!a.question.task) - Number(!b.question.task))
  const [unfolded] = useState(
    () =>
      !session.published_at &&
      questions.some(
        ({ question }) =>
          question.task && given.get(question.version_id)?.marks === null,
      ),
  )
  return (
    <details className="group/fold" open={unfolded}>
      <summary className="flex min-h-11 list-none items-center gap-2 cursor-pointer [&::-webkit-details-marker]:hidden font-semibold">
        {m.answers}
        <Icon
          name="down"
          className="size-5 shrink-0 text-ink-soft transition-transform group-open/fold:rotate-180"
        />
      </summary>
      <ol className="space-y-4">
        {questions.map(({ question, index }) => {
          const answer = given.get(question.version_id)
          const said =
            answer?.words ||
            question.options.find((o) => o.key === answer?.option_key)?.text
          return (
            <li
              key={question.version_id}
              className="space-y-1 border-t border-line-soft pt-3"
            >
              <p className="text-sm text-ink-soft">
                {index + 1}. {skills[question.domain] ?? question.domain}
              </p>
              <QuestionText
                question={question}
                answered={answer?.correct === true}
                hideSample={question.task !== null}
                c={c}
              />
              <p
                className={`font-medium whitespace-pre-line ${answer?.correct ? 'text-success' : said && !question.task ? 'text-danger' : said ? '' : 'text-ink-soft'}`}
              >
                {m.given}: {said || m.empty}
              </p>
              {question.task && said && (
                <MarkTask
                  task={question.task}
                  marks={answer?.marks ?? null}
                  busy={busy}
                  language={languageOf(locale)}
                  onSave={
                    session.published_at
                      ? null
                      : (marks) => onMark(question.version_id, marks)
                  }
                />
              )}
            </li>
          )
        })}
      </ol>
    </details>
  )
}

function Decide({
  student,
  busy,
  c,
  onDecide,
}: {
  student: MarkedStudent
  busy: boolean
  c: TestAdminCopy
  onDecide: (decision: Decision, reason: string) => void
}) {
  const m = c.mark
  const [decision, setDecision] = useState<Decision | ''>('')
  const isComplete =
    student.domains.length > 0 && student.domains.every((d) => d.complete)
  const [reason, setReason] = useState('')
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (decision) onDecide(decision, reason.trim())
      }}
    >
      <Segmented
        label={m.decide}
        value={decision}
        options={(
          [
            // The server accepts a result only with a level for every skill.
            ...(isComplete ? (['verify'] as const) : []),
            'invalidate',
            'authorize-retest',
          ] as const
        ).map((value) => ({ value, text: m.decisions[value] }))}
        onChange={setDecision}
      />
      {!isComplete && <p className="text-sm text-ink-soft">{m.gaps}</p>}
      <Field label={m.reason}>
        <input
          className={fieldClass}
          required
          maxLength={500}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </Field>
      <Button
        type="submit"
        disabled={busy || !decision || reason.trim().length < 3}
      >
        {m.save}
      </Button>
    </form>
  )
}

/** One line for each student; it opens to the work, the videos and the decision. */
export function TestMarking({
  session,
  request,
  busy,
  c,
  skills,
  locale,
  onAct,
}: {
  session: SessionDetail
  request: AuthorizedApiRequest
  busy: boolean
  c: TestAdminCopy
  skills: Record<string, string>
  locale: string
  onAct: (student: string, action: StudentAction, done: string) => void
}) {
  const m = c.mark
  const [open, setOpen] = useState('')
  const longOnes = (student: MarkedStudent) =>
    session.forms
      .find((form) => form.id === student.form_id)
      ?.questions.filter((question) => question.task) ?? []
  const toMark = (student: MarkedStudent) =>
    student.answers.filter(
      (answer) =>
        !answer.marks &&
        longOnes(student).some((q) => q.version_id === answer.version_id),
    ).length
  return (
    <List>
      {session.students.map((student) => {
        const took = student.exam_session_id !== null
        const isWorking = student.status === 'ACTIVE'
        const isOpen = open === student.student_id
        return (
          <Row
            key={student.student_id}
            title={student.student_name}
            note={
              !took
                ? m.absent
                : isWorking
                  ? m.working
                  : m.score(
                      student.correct,
                      student.asked - longOnes(student).length,
                    )
            }
            end={
              <span className="flex flex-wrap justify-end gap-1.5">
                {!session.published_at && toMark(student) > 0 && (
                  <Badge tone="warning">{m.toMark(toMark(student))}</Badge>
                )}
                {student.warnings > 0 && (
                  <Badge tone="warning">
                    {c.live.warnings(student.warnings)}
                  </Badge>
                )}
                {student.decision && (
                  <Badge
                    tone={student.decision === 'verify' ? 'success' : 'neutral'}
                  >
                    {m.decided[student.decision] ?? student.decision}
                  </Badge>
                )}
              </span>
            }
            {...(took && !isWorking
              ? {
                  expanded: isOpen,
                  onClick: () => setOpen(isOpen ? '' : student.student_id),
                }
              : {})}
          >
            {isOpen && (
              <div className="space-y-5">
                <dl className="grid grid-cols-2 empty:hidden gap-x-4 gap-y-2 sm:grid-cols-4">
                  {student.domains.some((d) => d.level) &&
                    student.domains.map((d) => (
                      <div key={d.domain}>
                        <dt className="text-sm text-ink-soft">
                          {skills[d.domain] ?? d.domain}
                        </dt>
                        <dd className="font-semibold">
                          {d.complete && d.level
                            ? `${m.level} ${d.level}`
                            : '–'}
                        </dd>
                      </div>
                    ))}
                </dl>
                <StudentWork
                  student={student}
                  session={session}
                  c={c}
                  skills={skills}
                  busy={busy}
                  locale={locale}
                  onMark={(version_id, marks) =>
                    onAct(
                      student.student_id,
                      { action: 'mark', version_id, ...marks },
                      m.saved,
                    )
                  }
                />
                {!session.published_at && (
                  <StudentVideos
                    request={request}
                    id={session.id}
                    student={student.student_id}
                    c={c}
                    locale={locale}
                  />
                )}
                {student.decision ? (
                  student.decision_reason && (
                    <p>
                      {m.reason}: {student.decision_reason}
                    </p>
                  )
                ) : (
                  <Decide
                    student={student}
                    busy={busy}
                    c={c}
                    onDecide={(decision, reason) =>
                      onAct(
                        student.student_id,
                        { action: 'decide', decision, reason },
                        m.saved,
                      )
                    }
                  />
                )}
              </div>
            )}
          </Row>
        )
      })}
    </List>
  )
}
