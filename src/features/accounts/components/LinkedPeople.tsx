import { useCallback } from 'react'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { EditRow, RowAction, useOpenRow } from '../../../shared/ui/EditRow'
import { Confirm } from '../../../shared/ui/Confirm'
import { Row } from '../../../shared/ui/List'
import { Select } from '../../../shared/ui/Select'
import { Alert, Avatar, focusRing, LoadFailed } from '../../../shared/ui/ui'
import { errorMessage, type AccountsCopy } from '../accounts.copy'
import type { AccountWithDetails, Assignment } from '../accounts.types'
import type { AccountsApi } from '../api/accounts-api'

/** The guardians of a student, or the students of a guardian. */
export function LinkedPeople({
  api,
  account,
  onChanged,
  c,
}: {
  api: AccountsApi
  account: AccountWithDetails
  onChanged: () => void
  c: AccountsCopy
}) {
  const isStudent = account.role === 'STUDENT'
  const command = useCommand((error) => errorMessage(error, c))
  const people = useLoad(
    'accounts',
    useCallback((signal: AbortSignal) => api.list(signal), [api]),
  )
  const { open: asking, show: setAsking } = useOpenRow()
  const other = (item: Assignment) =>
    isStudent
      ? { id: item.guardian_id, name: item.guardian_name }
      : { id: item.student_id, name: item.student_name }
  const linked = new Set(account.assignments.map((item) => other(item).id))
  const available =
    people.value?.filter(
      (item) =>
        item.role === (isStudent ? 'GUARDIAN' : 'STUDENT') &&
        item.account_status === 'ACTIVE' &&
        !linked.has(item.profile_id),
    ) ?? []

  const link = async (id: string, close: (saved: string) => void) => {
    const input = isStudent
      ? { guardian_id: id, student_id: account.profile_id }
      : { guardian_id: account.profile_id, student_id: id }
    const name = available.find((item) => item.profile_id === id)!.display_name
    const done = await command.run(
      'link',
      input,
      (key) => api.assign(input, key),
      '',
    )
    if (!done) return
    close(`${c.linkSaved} ${name}.`)
    onChanged()
  }
  const unlink = async (item: Assignment) => {
    const done = await command.run(
      'unlink',
      item.assignment_id,
      (key) => api.revoke(item.assignment_id, key),
      '',
    )
    if (!done) return
    setAsking('')
    onChanged()
  }
  return (
    <>
      {account.assignments.map((item) => (
        <Row
          key={item.assignment_id}
          lead={<Avatar name={other(item).name} />}
          title={
            <a
              href={`#/account/${other(item).id}`}
              className={`break-words hover:text-action-hover ${focusRing}`}
            >
              {other(item).name}
            </a>
          }
          end={
            <RowAction
              kind="linkDanger"
              className="-mr-2"
              disabled={command.busy}
              aria-label={`${c.unlink}: ${other(item).name}`}
              onClick={() => setAsking(item.assignment_id)}
            >
              {c.unlink}
            </RowAction>
          }
        >
          {asking === item.assignment_id && (
            <Confirm
              danger
              yes={c.unlink}
              no={c.cancel}
              busy={command.busy}
              question={c.confirmUnlink(item.guardian_name, item.student_name)}
              onConfirm={() => void unlink(item)}
              onCancel={() => setAsking('')}
            />
          )}
        </Row>
      ))}
      {!account.assignments.length && (
        <li className="py-3 text-ink-soft">
          {isStudent ? c.noneGuardians : c.noneStudents}
          {account.account_status !== 'ACTIVE' && ` ${c.linkWhenActive}`}
        </li>
      )}
      {account.account_status === 'ACTIVE' && (
        <EditRow label={isStudent ? c.addGuardian : c.addStudent}>
          {(close) =>
            people.failed ? (
              <LoadFailed
                message={c.errors.load}
                retry={c.retry}
                onRetry={people.reload}
              />
            ) : !people.value ? (
              <p className="text-ink-soft">{c.loading}</p>
            ) : available.length ? (
              <div className="max-w-md">
                <Select
                  hideLabel
                  label={isStudent ? c.chooseGuardian : c.chooseStudent}
                  placeholder="—"
                  disabled={command.busy}
                  options={available.map((item) => ({
                    value: item.profile_id,
                    text: item.display_name,
                  }))}
                  value=""
                  onChange={(id) => void link(id, close)}
                />
              </div>
            ) : (
              <p className="text-ink-soft">
                {isStudent ? c.noGuardians : c.noStudents}
              </p>
            )
          }
        </EditRow>
      )}
      {command.error && (
        <li className="py-3">
          <Alert tone="danger">{command.error}</Alert>
        </li>
      )}
    </>
  )
}
