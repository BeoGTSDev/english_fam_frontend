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
  type AccountDetails,
  type AccountWithDetails,
  type Assignment,
  type NewAccount,
  type PlacementState,
  type ShownPassword,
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
    guardian_name: text(row.guardian_name),
    student_id: text(row.student_id),
    student_name: text(row.student_name),
    assignment_status: oneOf(row.assignment_status, ['ACTIVE', 'REVOKED']),
  }
}

export function createAccountsApi(request: AuthorizedApiRequest) {
  const get = (path: string, signal?: AbortSignal) =>
    request<unknown>(path, { signal, cache: 'no-store' })
  const post = async (path: string, body: unknown, key: string) => {
    return request<unknown>(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify(body),
    })
  }
  const setGrade = (
    studentId: string,
    school_grade: SchoolGrade,
    key: string,
  ) =>
    post(
      `admin/students/${encodeURIComponent(studentId)}/school-grade`,
      { school_grade },
      key,
    )
  return {
    list: (signal?: AbortSignal): Promise<Account[]> =>
      readAll((path) => get(path, signal), 'admin/accounts', account),
    async hasDeletionCode(signal?: AbortSignal): Promise<boolean> {
      const body = record(
        await request<unknown>('admin/deletion-code', { signal }),
      )
      return record(body.data).is_set === true
    },
    setDeletionCode: (
      input: { current_password: string; code: string },
      key: string,
    ) => post('admin/deletion-code', input, key),
    /** Removes a deleted account and everything learned with it, for good. */
    erase: (id: string, code: string, key: string) =>
      post(`admin/accounts/${encodeURIComponent(id)}/erase`, { code }, key),
    async find(
      profileId: string,
      signal?: AbortSignal,
    ): Promise<AccountWithDetails> {
      const row = record(
        record(
          await get(`admin/accounts/${encodeURIComponent(profileId)}`, signal),
        ).data,
      )
      return {
        ...account(row),
        locale: text(row.locale),
        date_of_birth: nullable(row.date_of_birth, text),
        address: nullable(row.address, text),
        assignments: list(row.assignments)
          .map(assignment)
          .filter((item) => item.assignment_status === 'ACTIVE'),
      }
    },
    saveDetails: (profileId: string, input: AccountDetails, key: string) =>
      post(
        `admin/accounts/${encodeURIComponent(profileId)}/details`,
        input,
        key,
      ),
    /** The answer stays in memory only for as long as it is on screen. */
    async viewPassword(profileId: string): Promise<ShownPassword> {
      const row = record(
        record(
          await request<unknown>(
            `admin/accounts/${encodeURIComponent(profileId)}/password/view`,
            { method: 'POST', cache: 'no-store' },
          ),
        ).data,
      )
      const status = oneOf(row.status, [
        'READABLE',
        'NOT_STORED',
        'NOT_CONFIGURED',
      ])
      return status === 'READABLE'
        ? { status, password: text(row.password) }
        : { status }
    },
    changeOwnPassword: (
      input: { current_password: string; new_password: string },
      key: string,
    ) => post('auth/change-password', input, key),
    /** One key covers both steps: repeating it never creates a second person. */
    async create(
      { school_grade, ...input }: NewAccount,
      key: string,
    ): Promise<void> {
      const body = record(
        await post(
          'auth/admin-create-user',
          { ...input, credential_delivery: 'ADMIN_MANAGED' },
          key,
        ),
      )
      if (school_grade)
        await setGrade(text(record(body.data).profile_id), school_grade, key)
    },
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
    setGrade,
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
