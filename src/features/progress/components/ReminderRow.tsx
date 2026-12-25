import { useCallback, useMemo } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { halfHours } from '../../../shared/i18n/half-hours'
import { EditRow, FieldRow, useOpenRow } from '../../../shared/ui/EditRow'
import { Row } from '../../../shared/ui/List'
import {
  pushAddress,
  pushFingerprint,
  PushRefused,
  pushSupport,
} from '../../../shared/ui/push'
import { Select } from '../../../shared/ui/Select'
import { Button } from '../../../shared/ui/ui'
import { createProgressApi } from '../api/progress-api'
import { progressCopy } from '../progress.copy'

const off = 'off'
const timetable = 'timetable'

/** The daily reminder in the student's own profile. */
export function ReminderRow({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const { retry, failed, loading, reminder: c } = progressCopy(locale)
  const { words } = useOpenRow()
  const api = useMemo(() => createProgressApi(request), [request])
  const reminder = useLoad(
    'reminder',
    useCallback(
      async (signal: AbortSignal) => {
        const [saved, own] = await Promise.all([
          createProgressApi(request, signal).reminder(),
          pushFingerprint().catch(() => null),
        ])
        return { ...saved, here: own !== null && saved.devices.includes(own) }
      },
      [request],
    ),
  )
  if (!reminder.value)
    return (
      <Row
        detail
        title={c.title}
        note={reminder.failed ? failed : loading}
        end={
          reminder.failed && (
            <Button kind="soft" onClick={reminder.reload}>
              {retry}
            </Button>
          )
        }
      />
    )
  const { time, followTimetable, publicKey, here } = reminder.value
  const support = pushSupport()
  const chosen = followTimetable ? c.timetable : time && c.each(time)
  const value = chosen ? (
    <>
      {chosen}
      {support === 'yes' && !here && (
        <span className="block text-sm text-warning">{c.notHere}</span>
      )}
    </>
  ) : (
    c.off
  )
  // A device that cannot show reminders can still turn them off.
  if (support !== 'yes' && !time)
    return (
      <EditRow label={c.title} value={value}>
        {(close) => (
          <>
            <p>{support === 'no' ? c.none : c.homeScreen}</p>
            <Button kind="secondary" onClick={() => close()}>
              {words.cancel}
            </Button>
          </>
        )}
      </EditRow>
    )
  return (
    <FieldRow
      label={c.title}
      value={value}
      start={
        support !== 'yes'
          ? off
          : followTimetable
            ? timetable
            : (time ?? '19:00')
      }
      // Saving the same time again adds this device.
      always
      save={async (next) => {
        await api.setReminder(
          next === off
            ? null
            : {
                time: next === timetable ? (time ?? '19:00') : next,
                follow_timetable: next === timetable,
                endpoint: await pushAddress(publicKey),
              },
        )
        reminder.reload()
      }}
      messageFor={(error) =>
        error instanceof PushRefused ? c.blocked : c.failed
      }
    >
      {(next, onChange) => (
        <Select
          hideLabel
          label={c.title}
          options={[
            { value: off, text: c.off },
            ...(support === 'yes'
              ? [
                  { value: timetable, text: c.timetable },
                  ...halfHours
                    .slice(10, 47)
                    .map((hour) => ({ value: hour, text: c.each(hour) })),
                ]
              : []),
          ]}
          value={next}
          onChange={onChange}
        />
      )}
    </FieldRow>
  )
}
