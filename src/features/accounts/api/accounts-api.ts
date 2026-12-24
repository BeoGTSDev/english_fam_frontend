import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import {
  list,
  nullable,
  oneOf,
  readAll,
  record,
  text,
} from '../../../shared/api/parse'
import {
  schoolGrades,
  type SchoolGrade,
  type Account,
  type Assignment,
  type NewAccount,
  type PlacementState,
} from '../accounts.types'

const account = (value: unknown): Account => {
  const row = record(value)
  return {
    profile_id: text(row.profile_id),
    role: oneOf(row.role, ['ADMIN', 'STUDENT', 'GUARDIAN']),
    display_name: text(row.display_name),
    email: row.email === null ? null : text(row.email),
    account_status: oneOf(row.account_status, [
      'ACTIVE',
      'SUSPENDED',
      'DISABLED',
    ]),
    placement_state:
      row.placement_state === null || row.placement_state === undefined
        ? null
        : oneOf<PlacementState>(row.placement_state, [
            'REQUIRED',
            'IN_PROGRESS',
            'COMPLETED',
            'RETEST_REQUIRED',
            'OVERRIDDEN',
          ]),
    school_grade: nullable(row.school_grade, (grade) =>
      oneOf<SchoolGrade>(grade, schoolGrades),
    ),
    closed_at: nullable(row.closed_at, text),
  }
}
const assignment = (value: unknown): Assignment => {
  const row = record(value)
  return {
    assignment_id: text(row.assignment_id),
    guardian_id: text(row.guardian_id),
    student_id: text(row.student_id),
    student_name: text(row.student_name),
    assignment_status: oneOf(row.assignment_status, ['ACTIVE', 'REVOKED']),
  }
}

export function createAccountsApi(request: AuthorizedApiRequest) {
  const get = (path: string, signal?: AbortSignal) =>
    request<unknown>(path, { signal, cache: 'no-store' })
  const post = async (path: string, body: unknown, key: string) => {
    await request<unknown>(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify(body),
    })
  }
  return {
    list: (signal?: AbortSignal): Promise<Account[]> =>
      readAll((path) => get(path, signal), 'admin/accounts', account),
    async activeAssignments(
      guardianId: string,
      signal?: AbortSignal,
    ): Promise<Assignment[]> {
      const body = record(
        await get(`admin/accounts/${encodeURIComponent(guardianId)}`, signal),
      )
      return list(record(body.data).assignments)
        .map(assignment)
        .filter(
          (item) =>
            item.assignment_status === 'ACTIVE' &&
            item.guardian_id === guardianId,
        )
    },
    create: (input: NewAccount, key: string) =>
      post(
        'auth/admin-create-user',
        { ...input, credential_delivery: 'ADMIN_MANAGED' },
        key,
      ),
    setStatus: (
      input: { profile_id: string; account_status: Account['account_status'] },
      key: string,
    ) => post('auth/admin-set-account-status', input, key),
    setPassword: (profileId: string, new_password: string, key: string) =>
      post(
        `admin/accounts/${encodeURIComponent(profileId)}/password`,
        { new_password },
        key,
      ),
    setGrade: (studentId: string, school_grade: SchoolGrade, key: string) =>
      post(
        `admin/students/${encodeURIComponent(studentId)}/school-grade`,
        { school_grade },
        key,
      ),
    skipPlacement: (studentId: string, reason: string, key: string) =>
      post(
        `admin/students/${encodeURIComponent(studentId)}/placement-override`,
        { reason },
        key,
      ),
    requirePlacement: (studentId: string, key: string) =>
      post(
        `admin/students/${encodeURIComponent(studentId)}/placement-override/revoke`,
        {},
        key,
      ),
    assign: (input: { guardian_id: string; student_id: string }, key: string) =>
      post('admin/guardian-assignments', input, key),
    revoke: (assignmentId: string, key: string) =>
      post(
        `admin/guardian-assignments/${encodeURIComponent(assignmentId)}/revoke`,
        {},
        key,
      ),
  }
}
export type AccountsApi = ReturnType<typeof createAccountsApi>
