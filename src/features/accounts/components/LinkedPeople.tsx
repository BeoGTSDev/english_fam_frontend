import { useCallback, useState } from 'react'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { Select } from '../../../shared/ui/Select'
import { Alert, Avatar, Button, Card } from '../../../shared/ui/ui'
import { errorMessage, type AccountsCopy } from '../accounts.copy'
import type { AccountWithDetails, Assignment } from '../accounts.types'
import type { AccountsApi } from '../api/accounts-api'
import { Confirmation } from './Confirmation'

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
  const [adding, setAdding] = useState(false)
  const [asking, setAsking] = useState('')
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
  const title = isStudent ? c.guardians : c.students

  const link = async (id: string) => {
    const input = isStudent
      ? { guardian_id: id, student_id: account.profile_id }
      : { guardian_id: account.profile_id, student_id: id }
    const name = available.find((item) => item.profile_id === id)!.display_name
    const done = await command.run(
      'link',
      input,
      (key) => api.assign(input, key),
      `${c.linkSaved} ${name}.`,
    )
    if (!done) return
    setAdding(false)
    onChanged()
  }
  const unlink = async (item: Assignment) => {
    const done = await command.run(
      'unlink',
      item.assignment_id,
      (key) => api.revoke(item.assignment_id, key),
      `${c.unlinkSaved} ${other(item).name}.`,
    )
    if (!done) return
    setAsking('')
    onChanged()
  }
  return (
    <Card className="space-y-4">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{title}</h3>
        {account.account_status === 'ACTIVE' && !adding && (
          <Button
            kind="ghost"
            icon="plus"
            className="-mr-3"
            disabled={!people.value}
            onClick={() => setAdding(true)}
          >
            {isStudent ? c.addGuardian : c.addStudent}
          </Button>
        )}
      </div>
      {command.error && <Alert tone="danger">{command.error}</Alert>}
      {adding &&
        (available.length ? (
          <Select
            label={isStudent ? c.chooseGuardian : c.chooseStudent}
            placeholder="—"
            disabled={command.busy}
            options={available.map((item) => ({
              value: item.profile_id,
              text: item.display_name,
            }))}
            value=""
            onChange={(id) => void link(id)}
          />
        ) : (
          <p className="text-ink-soft">
            {isStudent ? c.noGuardians : c.noStudents}
          </p>
        ))}
      {account.assignments.length ? (
        <ul aria-label={title} className="divide-y divide-line-soft">
          {account.assignments.map((item) => (
            <li
              key={item.assignment_id}
              className="flex flex-wrap items-center gap-3 py-2 first:pt-0 last:pb-0"
            >
              <Avatar name={other(item).name} />
              <a
                href={`#/account/${other(item).id}`}
                className="min-w-0 grow font-semibold break-words hover:text-action-hover"
              >
                {other(item).name}
              </a>
              {asking === item.assignment_id ? (
                <Confirmation
                  c={c}
                  busy={command.busy}
                  question={c.confirmUnlink}
                  onConfirm={() => void unlink(item)}
                  onCancel={() => setAsking('')}
                />
              ) : (
                <Button
                  kind="ghost"
                  disabled={command.busy}
                  aria-label={`${c.unlink}: ${other(item).name}`}
                  onClick={() => setAsking(item.assignment_id)}
                >
                  {c.unlink}
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        !adding && (
          <p className="text-ink-soft">
            {isStudent ? c.noneGuardians : c.noneStudents}
          </p>
        )
      )}
    </Card>
  )
}
