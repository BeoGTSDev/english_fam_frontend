import { useCallback, useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { accountsCopy, type AccountsCopy } from '../accounts.copy'
import type { Account, Assignment } from '../accounts.types'
import { createAccountsApi, type AccountsApi } from '../api/accounts-api'
import {
  card,
  Confirmation,
  field,
  LoadState,
  Messages,
  primary,
  secondary,
} from '../components/ui'
import { useCommand } from '../hooks/useCommand'
import { useLoad } from '../hooks/useLoad'

function GuardianLinks({
  api,
  guardian,
  students,
  c,
}: {
  api: AccountsApi
  guardian: Account
  students: Account[]
  c: AccountsCopy
}) {
  const guardianId = guardian.profile_id
  const load = useCallback(
    (signal: AbortSignal) => api.activeAssignments(guardianId, signal),
    [api, guardianId],
  )
  const links = useLoad(guardianId, load)
  const command = useCommand(c)
  const [studentId, setStudentId] = useState('')
  const [asking, setAsking] = useState('')

  if (!links.value)
    return <LoadState failed={links.failed} onRetry={links.reload} c={c} />
  const linked = new Set(links.value.map((item) => item.student_id))
  const available = students.filter((item) => !linked.has(item.profile_id))
  const selected = available.find((item) => item.profile_id === studentId)

  const link = async (student: Account) => {
    const input = { guardian_id: guardianId, student_id: student.profile_id }
    const done = await command.run(
      'link',
      input,
      (key) => api.assign(input, key),
      `${c.linkSaved} ${student.display_name}.`,
    )
    if (done) setStudentId('')
    links.reload()
  }
  const unlink = async (item: Assignment) => {
    const done = await command.run(
      'unlink',
      item.assignment_id,
      (key) => api.revoke(item.assignment_id, key),
      `${c.unlinkSaved} ${item.student_name}.`,
    )
    if (done) setAsking('')
    links.reload()
  }
  return (
    <div className={`${card} space-y-5`}>
      <Messages error={command.error} notice={command.notice} />
      <h3 className="text-lg font-semibold">{c.linked}</h3>
      {links.value.length ? (
        <ul aria-label={c.linked} className="space-y-3">
          {links.value.map((item) => (
            <li
              key={item.assignment_id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
            >
              <span className="min-w-0 break-words">{item.student_name}</span>
              {asking === item.assignment_id ? (
                <Confirmation
                  c={c}
                  busy={command.busy}
                  question={`${c.confirmUnlink}: ${item.student_name}?`}
                  onConfirm={() => void unlink(item)}
                  onCancel={() => setAsking('')}
                />
              ) : (
                <button
                  type="button"
                  className={secondary}
                  disabled={command.busy}
                  aria-label={`${c.unlink}: ${item.student_name}`}
                  onClick={() => setAsking(item.assignment_id)}
                >
                  {c.unlink}
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p>{c.noneLinked}</p>
      )}
      {available.length ? (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (selected) void link(selected)
          }}
        >
          <label className="min-w-0 grow">
            {c.student}
            <select
              className={field}
              required
              value={selected ? studentId : ''}
              onChange={(event) => setStudentId(event.target.value)}
            >
              <option value="">{c.chooseStudent}</option>
              {available.map((item) => (
                <option key={item.profile_id} value={item.profile_id}>
                  {item.display_name} ({item.email})
                </option>
              ))}
            </select>
          </label>
          <button className={primary} disabled={command.busy || !selected}>
            {command.busy ? c.working : c.link}
          </button>
        </form>
      ) : (
        <p>{c.noStudents}</p>
      )}
    </div>
  )
}

export function AssignmentsPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = accountsCopy(locale)
  const api = useMemo(() => createAccountsApi(request), [request])
  const load = useCallback((signal: AbortSignal) => api.list(signal), [api])
  const accounts = useLoad('accounts', load)
  const [guardianId, setGuardianId] = useState('')
  const guardians = accounts.value?.filter((item) => item.role === 'GUARDIAN')
  const guardian = guardians?.find((item) => item.profile_id === guardianId)
  return (
    <section aria-label={c.assignments} className="space-y-5">
      <h2 className="text-2xl font-semibold">{c.assignments}</h2>
      <p>{c.assignmentsIntro}</p>
      {!guardians ? (
        <LoadState failed={accounts.failed} onRetry={accounts.reload} c={c} />
      ) : guardians.length ? (
        <label className="block">
          {c.guardian}
          <select
            className={field}
            value={guardianId}
            onChange={(event) => setGuardianId(event.target.value)}
          >
            <option value="">{c.chooseGuardian}</option>
            {guardians.map((item) => (
              <option key={item.profile_id} value={item.profile_id}>
                {item.display_name} ({item.email})
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p>{c.noGuardians}</p>
      )}
      {guardian && accounts.value && (
        <GuardianLinks
          key={guardian.profile_id}
          api={api}
          guardian={guardian}
          students={accounts.value.filter(
            (item) =>
              item.role === 'STUDENT' && item.account_status === 'ACTIVE',
          )}
          c={c}
        />
      )}
    </section>
  )
}
