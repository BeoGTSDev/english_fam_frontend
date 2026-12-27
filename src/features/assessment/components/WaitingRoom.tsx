import { useState } from 'react'
import { useNow } from '../../../shared/hooks/useNow'
import { Icon, type IconName } from '../../../shared/ui/Icon'
import { canRecognise, recognise } from '../../../shared/ui/recognition'
import { speak } from '../../../shared/ui/speech'
import { Alert, Button, Card, PageHeader } from '../../../shared/ui/ui'
import type { PlannedTest } from '../api/test-api'
import { hasSecondScreen } from '../hooks/useRoom'
import type { SharedDevices } from '../hooks/useSharing'
import type { TestCopy } from '../test.copy'
import { TestWhen, timeOf } from './TestWhen'

const soundCheck = { text: 'Hello! Can you hear me?', rate: 0.9 }

/** The place before the test: four short checks, then one button. */
export function WaitingRoom({
  test,
  devices,
  busy,
  error,
  onEnter,
  c,
  locale,
}: {
  test: PlannedTest
  devices: SharedDevices
  busy: boolean
  error: string | null
  onEnter: () => void
  c: TestCopy
  locale: string
}) {
  const [sound, setSound] = useState<'idle' | 'ready' | 'failed'>('idle')
  const [mic, setMic] = useState<'idle' | 'listening' | 'ready' | 'failed'>(
    'idle',
  )
  const now = useNow().getTime()
  // The clock of this computer may be wrong.
  const [ahead] = useState(() => Date.parse(test.server_time) - Date.now())
  const open = test.running || now + ahead >= Date.parse(test.opens_at)
  const listen = () => {
    if (!canRecognise()) return setMic('failed')
    setMic('listening')
    recognise({
      onHeard: () => setMic('ready'),
      onProblem: () => setMic('failed'),
    })
  }
  const checks: {
    id: keyof TestCopy['checks']
    icon: IconName
    ready: boolean
    label?: string
    onClick: () => void
  }[] = [
    {
      id: 'sound',
      icon: 'volume',
      ready: sound === 'ready',
      onClick: () =>
        speak(soundCheck, {
          onEnd: () => setSound('ready'),
          onError: () => setSound('failed'),
        }),
    },
    {
      id: 'mic',
      icon: 'mic',
      ready: mic === 'ready',
      label: mic === 'listening' ? c.listening : undefined,
      onClick: listen,
    },
    {
      id: 'camera',
      icon: 'camera',
      ready: devices.camera !== null,
      onClick: () => void devices.openCamera(),
    },
    {
      id: 'screen',
      icon: 'screen',
      ready: devices.screen !== null,
      onClick: () => void devices.shareScreen(),
    },
  ]
  const problem =
    devices.problem ??
    (mic === 'failed' ? 'mic' : sound === 'failed' ? 'sound' : null)
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <PageHeader title={test.name} />
        <TestWhen test={test} locale={locale} />
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {checks.map((check) => (
          <li key={check.id}>
            <Card
              className={`flex min-h-21 items-center gap-4 ${check.ready ? 'border-success!' : ''}`}
            >
              <Icon
                name={check.icon}
                className={`size-7 ${check.ready ? 'text-success' : 'text-action'}`}
              />
              <span className="grow font-semibold">
                {c.checks[check.id][0]}
              </span>
              {check.ready ? (
                <span
                  role="status"
                  className="flex items-center gap-1.5 font-semibold text-success"
                >
                  <Icon name="check" className="size-5" />
                  {c.ready}
                </span>
              ) : (
                <Button
                  kind="secondary"
                  disabled={check.label !== undefined}
                  aria-label={`${c.checks[check.id][0]}: ${c.checks[check.id][1]}`}
                  onClick={check.onClick}
                >
                  {check.label ?? c.checks[check.id][1]}
                </Button>
              )}
            </Card>
          </li>
        ))}
      </ul>
      {problem && <Alert tone="danger">{c.problem[problem]}</Alert>}
      {devices.screen && hasSecondScreen() && (
        <Alert tone="danger">{c.second}</Alert>
      )}
      {error && <Alert tone="danger">{error}</Alert>}
      <p className="text-ink-soft">{c.notice}</p>
      <Button
        className="min-h-14 w-full text-lg"
        disabled={busy || !open || checks.some((check) => !check.ready)}
        onClick={onEnter}
      >
        {!open
          ? c.opens(timeOf(test.opens_at, locale))
          : test.running
            ? c.back
            : c.enter}
      </Button>
    </div>
  )
}
