import { useCallback, useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import {
  Alert,
  Avatar,
  Button,
  Card,
  EmptyState,
  Field,
  fieldClass,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { accountsCopy, errorMessage, type AccountsCopy } from '../accounts.copy'
import type { Account, Assignment } from '../accounts.types'
import { createAccountsApi, type AccountsApi } from '../api/accounts-api'
import { Confirmation } from '../components/Confirmation'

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
  const command = useCommand((error) => errorMessage(error, c))
  const [studentId, setStudentId] = useState('')
  const [asking, setAsking] = useState('')

  if (!links.value)
    return links.failed ? (
      <LoadFailed
        message={c.errors.load}
        retry={c.retry}
        onRetry={links.reload}
      />
    ) : (
      <Loading label={c.loading} />
    )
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
    <Card className="space-y-5">
      {command.notice && <Alert tone="success">{command.notice}</Alert>}
      {command.error && <Alert tone="danger">{command.error}</Alert>}
      <h3 className="text-lg font-semibold">{c.linked}</h3>
      {links.value.length ? (
        <ul aria-label={c.linked} className="space-y-3">
          {links.value.map((item) => (
            <li
              key={item.assignment_id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line-soft p-4"
            >
              <span className="flex min-w-0 items-center gap-3 font-semibold break-words">
                <Avatar name={item.student_name} />
                {item.student_name}
              </span>
              {asking === item.assignment_id ? (
                <Confirmation
                  c={c}
                  busy={command.busy}
                  question={`${c.confirmUnlink}: ${item.student_name}?`}
                  onConfirm={() => void unlink(item)}
                  onCancel={() => setAsking('')}
                />
              ) : (
                <Button
                  kind="secondary"
                  disabled={command.busy}
                  aria-label={`${c.unlink}: ${item.student_name}`}
                  onClick={() => setAsking(item.assignment_id)}
                >
                  {c.unlink}
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ink-soft">{c.noneLinked}</p>
      )}
      {available.length ? (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (selected) void link(selected)
          }}
        >
          <div className="min-w-0 grow basis-60">
            <Field label={c.student}>
              <select
                className={fieldClass}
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
            </Field>
          </div>
          <Button
            type="submit"
            icon="link"
            disabled={command.busy || !selected}
          >
            {command.busy ? c.working : c.link}
          </Button>
        </form>
      ) : (
        <p className="text-ink-soft">{c.noStudents}</p>
      )}
    </Card>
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
  const guardians = accounts.value?.filter(
    (item) => item.role === 'GUARDIAN' && item.account_status !== 'DISABLED',
  )
  const guardian = guardians?.find((item) => item.profile_id === guardianId)
  return (
    <section aria-label={c.assignments} className="space-y-5">
      <PageHeader title={c.assignments} intro={c.assignmentsIntro} />
      {!guardians ? (
        accounts.failed ? (
          <LoadFailed
            message={c.errors.load}
            retry={c.retry}
            onRetry={accounts.reload}
          />
        ) : (
          <Loading label={c.loading} />
        )
      ) : guardians.length ? (
        <Card>
          <Field label={c.guardian}>
            <select
              className={fieldClass}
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
          </Field>
        </Card>
      ) : (
        <EmptyState icon="users" title={c.noGuardians} />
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
