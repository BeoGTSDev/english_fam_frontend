import { useEffect, useMemo, useRef, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { AppError } from '../../../shared/errors/app-error'
import { useNow } from '../../../shared/hooks/useNow'
import { CodeField } from '../../../shared/ui/CodeField'
import { Confirm } from '../../../shared/ui/Confirm'
import { Dialog } from '../../../shared/ui/Dialog'
import {
  Alert,
  Badge,
  Button,
  Card,
  focusRing,
  Loading,
} from '../../../shared/ui/ui'
import {
  createTestAdminApi,
  type StudentAction,
  type WatchedStudent,
} from '../api/test-admin-api'
import { useLiveRoom } from '../hooks/useLiveRoom'
import type { TestAdminCopy } from '../test-admin.copy'

type Act = (student: string, action: StudentAction, done: string) => void

/** The code opens the live view and the videos on this device. */
export function CodeStep({
  request,
  c,
  onOpen,
}: {
  request: AuthorizedApiRequest
  c: TestAdminCopy
  onOpen: () => void
}) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <Card>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          setBusy(true)
          setError('')
          createTestAdminApi(request)
            .unlock(code)
            .then(onOpen, (failure: unknown) => {
              const isWrong =
                failure instanceof AppError &&
                failure.status !== undefined &&
                failure.status < 500
              setError(isWrong ? c.live.wrong : c.error)
              setCode('')
            })
            .finally(() => setBusy(false))
        }}
      >
        <CodeField
          label={c.live.code}
          digitLabel={c.live.digit}
          value={code}
          onChange={setCode}
          disabled={busy}
        />
        {error && <Alert tone="danger">{error}</Alert>}
        <p className="text-sm text-ink-soft">{c.live.noCode}</p>
        <Button type="submit" disabled={busy || code.length < 6}>
          {c.live.open}
        </Button>
      </form>
    </Card>
  )
}

function Picture({
  stream,
  still,
  label,
  empty,
  className = '',
}: {
  stream: MediaStream | null
  still: string | null
  label: string
  empty: string
  className?: string
}) {
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (video.current) video.current.srcObject = stream
  }, [stream])
  const look = `size-full bg-hover object-contain ${className}`
  if (stream)
    return (
      <video
        ref={video}
        className={look}
        aria-label={label}
        autoPlay
        muted
        playsInline
      />
    )
  // Only a picture made by the student's browser is shown.
  return still?.startsWith('data:image/jpeg;base64,') ? (
    <img src={still} alt={label} className={look} />
  ) : (
    <p
      className={`grid size-full place-items-center bg-hover p-2 text-center text-sm text-ink-soft ${className}`}
    >
      {empty}
    </p>
  )
}

function LiveStudent({
  student,
  streams,
  large = false,
  c,
}: {
  student: WatchedStudent
  streams: MediaStream[] | null
  large?: boolean
  c: TestAdminCopy
}) {
  const l = c.live
  const now = useNow().getTime()
  const isOver = student.status !== null && student.status !== 'ACTIVE'
  const { shared } = student
  const state = isOver
    ? l.over
    : !shared
      ? student.status
        ? l.away
        : l.waiting
      : !shared.camera || !shared.screen
        ? l.off
        : student.status
          ? null
          : l.ready
  const isBad = state === l.away || state === l.off
  return (
    <>
      <div className="relative aspect-video overflow-hidden rounded-t-xl">
        <Picture
          stream={(shared && streams?.[1]) || null}
          still={student.screen}
          label={`${l.screen}: ${student.student_name}`}
          empty={shared?.screen ? l.connecting : (state ?? l.off)}
        />
        {shared?.camera && (
          <div
            className={`absolute right-2 bottom-2 aspect-4/3 overflow-hidden rounded-lg border-2 border-surface ${large ? 'w-1/5' : 'w-1/4'}`}
          >
            <Picture
              stream={streams?.[0] ?? null}
              still={student.camera}
              label={`${l.camera}: ${student.student_name}`}
              empty="…"
              className="object-cover"
            />
          </div>
        )}
      </div>
      <div className="p-3">
        <p className="flex items-center justify-between gap-2 font-semibold">
          <span className="truncate">{student.student_name}</span>
          {student.status === 'ACTIVE' && student.expires_at && (
            <span className="shrink-0 tabular-nums">
              {l.left(
                Math.max(
                  0,
                  Math.ceil((Date.parse(student.expires_at) - now) / 60_000),
                ),
              )}
            </span>
          )}
        </p>
        <p className="text-sm text-ink-soft">
          {student.status === 'ACTIVE'
            ? [
                student.at_question &&
                  l.question(student.at_question, student.asked),
                l.answered(student.answered),
              ]
                .filter(Boolean)
                .join(' · ')
            : state}
        </p>
        <p className="mt-1.5 flex flex-wrap gap-1.5 empty:hidden">
          {isBad && student.status === 'ACTIVE' && shared?.screen && (
            <Badge tone="danger">{state}</Badge>
          )}
          {shared?.second && <Badge tone="warning">{l.second}</Badge>}
          {student.warnings > 0 && (
            <Badge tone="warning">{l.warnings(student.warnings)}</Badge>
          )}
        </p>
      </div>
    </>
  )
}

/** Everybody at once; a tile opens large, with what can be done for that student. */
export function LiveRoom({
  request,
  id,
  busy,
  c,
  onAct,
}: {
  request: AuthorizedApiRequest
  id: string
  busy: boolean
  c: TestAdminCopy
  onAct: Act
}) {
  const l = c.live
  const room = useLiveRoom(request, id)
  const [open, setOpen] = useState('')
  const [ending, setEnding] = useState(false)
  const chosen = useMemo(
    () => room.students?.find((student) => student.student_id === open),
    [open, room.students],
  )
  const close = () => {
    setOpen('')
    setEnding(false)
  }
  if (room.codeNeeded)
    return <CodeStep request={request} c={c} onOpen={room.retry} />
  if (!room.students) return <Loading label={c.loading} />
  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {room.students.map((student) => (
          <li key={student.student_id}>
            <button
              type="button"
              aria-label={`${l.enlarge}: ${student.student_name}`}
              className={`block w-full rounded-xl border border-line bg-surface text-left hover:border-action ${focusRing}`}
              onClick={() => setOpen(student.student_id)}
            >
              <LiveStudent
                student={student}
                streams={room.direct(student.student_id)}
                c={c}
              />
            </button>
          </li>
        ))}
      </ul>
      {chosen && (
        <Dialog
          wide
          title={chosen.student_name}
          closeLabel={l.close}
          onClose={close}
        >
          <LiveStudent
            large
            student={chosen}
            streams={room.direct(chosen.student_id)}
            c={c}
          />
          {ending ? (
            <Confirm
              danger
              question={l.endAsk(chosen.student_name)}
              yes={l.yesEnd}
              no={c.no}
              busy={busy}
              onCancel={() => setEnding(false)}
              onConfirm={() => {
                setEnding(false)
                onAct(chosen.student_id, { action: 'end' }, l.ended)
              }}
            />
          ) : (
            <div className="flex flex-wrap gap-3">
              {(chosen.status === null || chosen.status === 'ACTIVE') && (
                <Button
                  kind="secondary"
                  disabled={busy}
                  onClick={() =>
                    onAct(chosen.student_id, { action: 'let-in' }, l.letInDone)
                  }
                >
                  {l.letIn}
                </Button>
              )}
              {chosen.status === 'ACTIVE' && (
                <>
                  <Button
                    kind="secondary"
                    disabled={busy}
                    onClick={() =>
                      onAct(
                        chosen.student_id,
                        { action: 'add-time', minutes: 10 },
                        l.timeDone,
                      )
                    }
                  >
                    {l.time}
                  </Button>
                  <Button
                    kind="secondary"
                    disabled={busy}
                    onClick={() => setEnding(true)}
                  >
                    {l.end}
                  </Button>
                </>
              )}
            </div>
          )}
        </Dialog>
      )}
    </>
  )
}
