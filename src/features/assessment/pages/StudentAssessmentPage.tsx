import { languageOf } from '../../../shared/i18n/language'
import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { AppError } from '../../../shared/errors/app-error'
import { useLoad } from '../../../shared/hooks/useLoad'
import {
  Alert,
  buttonClass,
  Card,
  EmptyState,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { createAssessmentApi } from '../api/assessment-api'
import { createTestApi, type Paper } from '../api/test-api'
import { assessmentCopy } from '../assessment.copy'
import { SkillLevels } from '../components/AssessmentParts'
import { MarkedTasks } from '../components/LongTasks'
import { RunningTest } from '../components/RunningTest'
import { TestWhen } from '../components/TestWhen'
import { WaitingRoom } from '../components/WaitingRoom'
import { enterFullscreen, leaveFullscreen } from '../hooks/useFullscreen'
import { useRoom } from '../hooks/useRoom'
import { onComputer, useSharing } from '../hooks/useSharing'
import { testCopy } from '../test.copy'

/** The room opens this long before the test, to try everything out. */
const early = 60 * 60_000

export function StudentAssessmentPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = testCopy(locale)
  const texts = assessmentCopy(locale)
  const load = useCallback(
    async (signal: AbortSignal) => {
      const api = createAssessmentApi(request, signal)
      const [[test], current] = await Promise.all([
        createTestApi(request, signal).upcoming(),
        api.current(),
      ])
      const result =
        !test && current.session_id
          ? await api.result(current.session_id)
          : null
      return { test: test ?? null, current, result }
    },
    [request],
  )
  const { value, failed, reload } = useLoad('placement', load)
  const devices = useSharing()
  const { stop } = devices
  const [paper, setPaper] = useState<Paper | null>(null)
  const [over, setOver] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const test = value?.test ?? null
  const near =
    test !== null &&
    (test.running ||
      Date.parse(test.opens_at) - Date.parse(test.server_time) < early)
  const room = useRoom(
    request,
    devices,
    onComputer() && !over && (paper !== null || near),
  )
  const finished = useCallback(() => {
    stop()
    leaveFullscreen()
    setPaper(null)
    setOver(true)
  }, [stop])

  const enter = async () => {
    if (!test) return
    enterFullscreen()
    setBusy(true)
    setError(null)
    try {
      // The server lets in who shares, so it hears of that first.
      const { running } = await room.tell()
      if (!running) {
        const { current } = value!
        await createAssessmentApi(request).start(
          crypto.randomUUID(),
          current.status === 'RETEST_REQUIRED' && current.session_id
            ? current.session_id
            : undefined,
        )
      }
      const next = await createTestApi(request).paper()
      room.forget()
      setPaper(next)
    } catch (cause) {
      leaveFullscreen()
      setError(
        (cause instanceof AppError && c.errors[cause.code ?? '']) || c.error,
      )
    } finally {
      setBusy(false)
    }
  }

  if (paper)
    return (
      <RunningTest
        request={request}
        paper={paper}
        room={room}
        devices={devices}
        onOver={finished}
        c={c}
        locale={locale}
      />
    )
  if (over)
    return (
      <div className="mx-auto max-w-lg space-y-5 text-center">
        <EmptyState happy title={c.handed}>
          {c.handedText}
        </EmptyState>
        <a href="#/home" className={buttonClass()}>
          {c.home}
        </a>
      </div>
    )
  if (failed)
    return (
      <div className="space-y-5">
        <PageHeader title={c.title} />
        <LoadFailed message={c.error} retry={c.retry} onRetry={reload} />
      </div>
    )
  if (!value) return <Loading label={c.working} />
  const { result, current } = value
  if (test && onComputer() && near)
    return (
      <WaitingRoom
        test={test}
        devices={devices}
        busy={busy}
        error={error}
        onEnter={() => void enter()}
        c={c}
        locale={locale}
      />
    )
  return (
    <div className="space-y-5">
      <PageHeader title={result ? texts.result : c.title} />
      {test ? (
        <Card className="space-y-4">
          <div>
            <h3 className="text-xl font-bold">{test.name}</h3>
            <TestWhen test={test} locale={locale} />
          </div>
          <p>{onComputer() ? c.early : c.computer}</p>
          <p className="text-ink-soft">{c.notice}</p>
        </Card>
      ) : result ? (
        <>
          <Alert tone={result.status === 'INVALIDATED' ? 'danger' : 'success'}>
            {texts.states[result.status] ?? texts.states.other}
          </Alert>
          <SkillLevels result={result} c={texts} />
          <MarkedTasks tasks={result.marked} language={languageOf(locale)} />
        </>
      ) : current.excused ? (
        <Card>{texts.excused}</Card>
      ) : (
        <EmptyState title={c.none}>{c.noneText}</EmptyState>
      )}
      {(result?.status === 'VERIFIED' || current.excused) && (
        <a href="#/path" className={`${buttonClass()} w-full sm:w-auto`}>
          {texts.toPath}
        </a>
      )}
    </div>
  )
}
