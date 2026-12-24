import { useCallback, useMemo } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { halfHours } from '../../../shared/i18n/half-hours'
import { EditRow, FieldRow, useOpenRow } from '../../../shared/ui/EditRow'
import { Row } from '../../../shared/ui/List'
import { pushAddress, PushRefused, pushSupport } from '../../../shared/ui/push'
import { Select } from '../../../shared/ui/Select'
import { Button } from '../../../shared/ui/ui'
import { createProgressApi } from '../api/progress-api'
import { progressCopy } from '../progress.copy'

const off = 'off'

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
      (signal: AbortSignal) => createProgressApi(request, signal).reminder(),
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
  const { time, publicKey } = reminder.value
  const value = time ? c.each(time) : c.off
  const support = pushSupport()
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
      start={support === 'yes' ? (time ?? '19:00') : off}
      // Saving the same time again adds this device.
      always
      save={async (next) => {
        await api.setReminder(
          next === off
            ? null
            : { time: next, endpoint: await pushAddress(publicKey) },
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
            ...(support === 'yes' ? halfHours.slice(10, 47) : []).map(
              (hour) => ({ value: hour, text: c.each(hour) }),
            ),
          ]}
          value={next}
          onChange={onChange}
        />
      )}
    </FieldRow>
  )
}
