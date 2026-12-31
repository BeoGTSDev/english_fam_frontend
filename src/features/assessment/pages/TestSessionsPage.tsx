import { Icon } from '../../../shared/ui/Icon'
import { useCallback, useMemo, useState, type ReactNode } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { AppError } from '../../../shared/errors/app-error'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { useNow } from '../../../shared/hooks/useNow'
import { Confirm } from '../../../shared/ui/Confirm'
import { FirstFew, List, Row } from '../../../shared/ui/List'
import { MoreMenu, type MoreAction } from '../../../shared/ui/MoreMenu'
import {
  Alert,
  BackLink,
  Badge,
  Button,
  EmptyState,
  LoadFailed,
  Loading,
  PageHeader,
  type Tone,
} from '../../../shared/ui/ui'
import {
  createTestAdminApi,
  type SessionDetail,
  type SessionSummary,
  type StudentAction,
} from '../api/test-admin-api'
import { assessmentCopy } from '../assessment.copy'
import { LiveRoom } from '../components/LiveRoom'
import { TestFormReview } from '../components/TestFormReview'
import { TestMarking } from '../components/TestMarking'
import { TestPlanForm } from '../components/TestPlanForm'
import { dayTime, timeOf } from '../components/TestWhen'
import { testAdminCopy, type TestAdminCopy } from '../test-admin.copy'

type Stage = keyof TestAdminCopy['stages']
const tones: Record<Stage, Tone> = {
  draft: 'neutral',
  ready: 'info',
  open: 'success',
  marking: 'warning',
  published: 'success',
  cancelled: 'neutral',
}
type Times = Pick<
  SessionSummary,
  'locked_at' | 'cancelled_at' | 'published_at' | 'opens_at' | 'last_entry_at'
>
/** It is open while somebody works on it, or can still begin. */
const stageOf = (
  s: Times,
  running: boolean,
  everybodyDone: boolean,
  now: number,
): Stage =>
  s.published_at
    ? 'published'
    : s.cancelled_at
      ? 'cancelled'
      : !s.locked_at
        ? 'draft'
        : now < Date.parse(s.opens_at)
          ? 'ready'
          : running || (!everybodyDone && now <= Date.parse(s.last_entry_at))
            ? 'open'
            : 'marking'

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-3" aria-label={title}>
    <h3 className="text-xl font-bold">{title}</h3>
    {children}
  </section>
)

type Question = {
  text: string
  yes: string
  danger?: boolean
  run: () => void
}

function Session({
  session,
  request,
  c,
  skills,
  locale,
  command,
  onChanged,
  onEdit,
  onCopy,
}: {
  session: SessionDetail
  request: AuthorizedApiRequest
  c: TestAdminCopy
  skills: Record<string, string>
  locale: string
  command: ReturnType<typeof useCommand>
  onChanged: () => void
  onEdit: () => void
  onCopy: () => void
}) {
  const api = useMemo(() => createTestAdminApi(request), [request])
  const now = useNow().getTime()
  const [question, setQuestion] = useState<Question | null>(null)
  const { busy } = command
  const stage = stageOf(
    session,
    session.students.some((student) => student.status === 'ACTIVE'),
    session.students.every((student) => student.exam_session_id !== null),
    now,
  )
  const step = async (name: string, body: unknown, done: string) => {
    setQuestion(null)
    const input = [session.id, name, body]
    if (
      await command.run(
        name,
        input,
        (key) => api.step(session.id, name, body, key),
        done,
      )
    )
      onChanged()
  }
  const act = async (student: string, body: StudentAction, done: string) => {
    const input = [session.id, student, body]
    if (
      await command.run(
        body.action,
        input,
        (key) => api.act(session.id, student, body, key),
        done,
      )
    )
      onChanged()
  }
  const undecided = session.students.filter(
    (student) => student.exam_session_id && !student.decision,
  ).length
  const isComplete =
    session.forms.length > 0 &&
    session.forms.every((form) => form.questions.length)
  const actions: MoreAction[] = [
    ...(stage === 'draft'
      ? [{ icon: 'pencil' as const, text: c.edit, onSelect: onEdit }]
      : []),
    ...(stage === 'ready'
      ? [
          { icon: 'calendar' as const, text: c.move, onSelect: onEdit },
          {
            icon: 'lock' as const,
            text: c.unlock,
            disabled: busy,
            onSelect: () =>
              void step('lock', { locked: false }, c.form.unlocked),
          },
        ]
      : []),
    { icon: 'plus', text: c.copy, onSelect: onCopy },
    ...(stage === 'draft' || stage === 'ready'
      ? [
          {
            icon: 'trash' as const,
            text: c.cancel,
            danger: true,
            disabled: busy,
            onSelect: () =>
              setQuestion({
                text: c.cancelAsk,
                yes: c.yesCancel,
                danger: true,
                run: () => void step('cancel', {}, c.stages.cancelled),
              }),
          },
        ]
      : []),
  ]
  const nameOf = (id: string | null) =>
    session.students.find((student) => student.student_id === id)?.student_name
  const form = (
    <TestFormReview
      session={session}
      editable={stage === 'draft'}
      busy={busy}
      c={c}
      skills={skills}
      onStep={(name, body, done) => void step(name, body, done)}
    />
  )
  return (
    <>
      <PageHeader
        title={session.name}
        intro={`${dayTime(session.opens_at, locale)} · ${c.plan.minutes(session.duration_minutes)} · ${c.people(session.students.length)}`}
        action={
          <span className="flex items-center gap-2">
            <Badge tone={tones[stage]}>{c.stages[stage]}</Badge>
            <MoreMenu label={c.more} actions={actions} />
          </span>
        }
      />
      {command.error && <Alert tone="danger">{command.error}</Alert>}
      {command.notice && <Alert tone="success">{command.notice}</Alert>}
      {question ? (
        <Confirm
          question={question.text}
          yes={question.yes}
          no={c.no}
          danger={question.danger}
          busy={busy}
          onConfirm={question.run}
          onCancel={() => setQuestion(null)}
        />
      ) : (
        <>
          {stage === 'draft' && isComplete && (
            <Button
              disabled={busy}
              onClick={() =>
                setQuestion({
                  text: c.form.lockAsk,
                  yes: c.form.yesLock,
                  run: () => void step('lock', { locked: true }, c.form.locked),
                })
              }
            >
              {c.form.lock}
            </Button>
          )}
          {stage === 'marking' &&
            (undecided ? (
              <p className="text-ink-soft">{c.mark.waiting(undecided)}</p>
            ) : (
              <Button
                disabled={busy}
                onClick={() =>
                  setQuestion({
                    text: c.mark.publishAsk,
                    yes: c.mark.yesPublish,
                    run: () => void step('publish', {}, c.mark.published),
                  })
                }
              >
                {c.mark.publish}
              </Button>
            ))}
        </>
      )}
      {stage === 'published' && (
        <p className="text-ink-soft">{c.history.closed}</p>
      )}
      {(stage === 'ready' || stage === 'open') && (
        <Part title={c.live.title}>
          <LiveRoom
            request={request}
            id={session.id}
            busy={busy}
            c={c}
            onAct={(student, body, done) => void act(student, body, done)}
          />
        </Part>
      )}
      {stage === 'draft' && <Part title={c.form.title}>{form}</Part>}
      {(stage === 'marking' ||
        stage === 'published' ||
        (stage === 'open' &&
          session.students.some(
            (student) => student.status !== null && student.status !== 'ACTIVE',
          ))) && (
        <Part title={c.mark.title}>
          <TestMarking
            session={session}
            request={request}
            busy={busy}
            c={c}
            skills={skills}
            locale={locale}
            onAct={(student, body, done) => void act(student, body, done)}
          />
        </Part>
      )}
      {stage !== 'draft' && session.forms.length > 0 && (
        <details className="group/fold">
          <summary className="flex min-h-11 list-none items-center gap-2 cursor-pointer [&::-webkit-details-marker]:hidden text-xl font-bold">
            {c.form.title}
            <Icon
              name="down"
              className="size-5 shrink-0 text-ink-soft transition-transform group-open/fold:rotate-180"
            />
          </summary>
          {form}
        </details>
      )}
      {session.log.length > 0 && (
        <Part title={c.history.title}>
          <FirstFew
            items={[...session.log].reverse()}
            few={6}
            more={c.moreItems}
          >
            {(shown) => (
              <List>
                {shown.map((entry, index) => (
                  <Row
                    key={index}
                    detail
                    title={[
                      timeOf(entry.at, locale),
                      entry.actor_name !== nameOf(entry.student_id) &&
                        c.history.by(entry.actor_name),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    note={[
                      c.history.kinds[entry.kind] ??
                        (
                          assessmentCopy(locale).events as Record<
                            string,
                            string
                          >
                        )[entry.kind] ??
                        entry.kind,
                      entry.minutes && c.plan.minutes(entry.minutes),
                      nameOf(entry.student_id),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  />
                ))}
              </List>
            )}
          </FirstFew>
        </Part>
      )}
    </>
  )
}

/** Plans, watches, marks and publishes tests, and keeps their history. */
export function TestSessionsPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = testAdminCopy(locale)
  const { skills } = assessmentCopy(locale)
  const api = useMemo(() => createTestAdminApi(request), [request])
  const now = useNow().getTime()
  const [id, setId] = useState('')
  const [plan, setPlan] = useState<{
    id: string | null
    from: SessionDetail | null
    timesOnly?: boolean
  } | null>(null)
  const command = useCommand((error) =>
    error instanceof AppError && error.code
      ? (c.errors[error.code] ?? c.error)
      : c.error,
  )
  const all = useLoad(
    'sessions',
    useCallback(
      (signal: AbortSignal) => createTestAdminApi(request, signal).sessions(),
      [request],
    ),
  )
  const one = useLoad(
    `session:${id}`,
    useCallback(
      async (signal: AbortSignal) =>
        id ? createTestAdminApi(request, signal).session(id) : null,
      [id, request],
    ),
  )
  const open = (next: string) => {
    command.clear()
    setId(next)
    if (!next) all.reload()
  }
  const planForm = plan && (
    <TestPlanForm
      {...plan}
      api={api}
      busy={command.busy}
      error={command.error}
      c={c}
      skills={skills}
      locale={locale}
      onClose={() => {
        command.clear()
        setPlan(null)
      }}
      onSave={(input) =>
        void command.run(
          'save',
          [plan.id, input],
          async (key) => {
            const saved =
              plan.id && plan.timesOnly
                ? await api.move(plan.id, input, key)
                : await api.save(plan.id, input, key)
            setPlan(null)
            if (saved === id) one.reload()
            else setId(saved)
          },
          plan.timesOnly ? c.moved : '',
        )
      }
    />
  )
  const start = (next: typeof plan) => {
    command.clear()
    setPlan(next)
  }
  if (id)
    return (
      <section className="max-w-4xl space-y-5" aria-label={c.title}>
        <BackLink
          href="#/test-sessions"
          text={c.back}
          onClick={() => open('')}
        />
        {one.value ? (
          <Session
            key={id}
            session={one.value}
            request={request}
            c={c}
            skills={skills}
            locale={locale}
            command={command}
            onChanged={one.reload}
            onEdit={() =>
              start({
                id,
                from: one.value ?? null,
                timesOnly: Boolean(one.value?.locked_at),
              })
            }
            onCopy={() => start({ id: null, from: one.value ?? null })}
          />
        ) : one.failed ? (
          <LoadFailed message={c.failed} retry={c.retry} onRetry={one.reload} />
        ) : (
          <Loading label={c.loading} />
        )}
        {planForm}
      </section>
    )
  const mb = (bytes: number) => String(Math.round(bytes / 1_048_576))
  return (
    <section className="max-w-4xl space-y-5" aria-label={c.title}>
      <PageHeader
        title={c.title}
        action={
          <Button icon="plus" onClick={() => start({ id: null, from: null })}>
            {c.add}
          </Button>
        }
      />
      {all.value ? (
        <>
          {all.value.items.length ? (
            <FirstFew items={all.value.items} few={10} more={c.moreItems}>
              {(shown) => (
                <List>
                  {shown.map((session) => {
                    const stage = stageOf(
                      session,
                      session.running > 0,
                      session.begun === session.students,
                      now,
                    )
                    return (
                      <Row
                        key={session.id}
                        title={session.name}
                        note={`${dayTime(session.opens_at, locale)} · ${c.people(session.students)}`}
                        end={
                          <Badge tone={tones[stage]}>{c.stages[stage]}</Badge>
                        }
                        onClick={() => open(session.id)}
                      />
                    )
                  })}
                </List>
              )}
            </FirstFew>
          ) : (
            <EmptyState icon="clipboard" title={c.none}>
              {c.noneText}
            </EmptyState>
          )}
          {all.value.space.used > 0 && (
            <p className="text-sm text-ink-soft">
              {c.space(mb(all.value.space.used), mb(all.value.space.all))}
            </p>
          )}
        </>
      ) : all.failed ? (
        <LoadFailed message={c.failed} retry={c.retry} onRetry={all.reload} />
      ) : (
        <Loading label={c.loading} />
      )}
      {planForm}
    </section>
  )
}
