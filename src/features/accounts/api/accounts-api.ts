import {
  schoolGrades,
  type SchoolGrade,
} from '../../../shared/i18n/school-grade'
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
  genders,
  relationships,
  type FoundAddress,
  type OwnDetails,
  type PersonalDetails,
  type Account,
  type AccountDetails,
  type AccountWithDetails,
  type Assignment,
  type NewAccount,
  type PlacementState,
  type Relationship,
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
    household: nullable(row.household_id ?? null, (id) => ({
      id: text(id),
      name: text(row.household_name),
    })),
  }
}
const personal = (row: Record<string, unknown>): PersonalDetails => ({
  date_of_birth: nullable(row.date_of_birth, text),
  gender: nullable(row.gender, (gender) => oneOf(gender, genders)),
  address: nullable(row.address, text),
})
const assignment = (value: unknown): Assignment => {
  const row = record(value)
  return {
    assignment_id: text(row.assignment_id),
    guardian_id: text(row.guardian_id),
    guardian_name: text(row.guardian_name),
    student_id: text(row.student_id),
    student_name: text(row.student_name),
    assignment_status: oneOf(row.assignment_status, ['ACTIVE', 'REVOKED']),
    relation: nullable(row.relationship, (relationship) => ({
      relationship: oneOf(relationship, relationships),
      relationship_note: nullable(row.relationship_note, text),
    })),
    sameHousehold: row.same_household === true,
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
        ...personal(row),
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
    /** The signed-in student's or guardian's own details. */
    async ownDetails(signal?: AbortSignal): Promise<OwnDetails> {
      const row = record(record(await get('me/details', signal)).data)
      return {
        ...personal(row),
        school_grade: nullable(row.school_grade, (grade) =>
          oneOf(grade, schoolGrades),
        ),
        missing: list(row.missing).map((field) =>
          oneOf(field, ['date_of_birth', 'gender', 'school_grade']),
        ),
      }
    },
    /** Null when the map cannot be asked; an address can always be typed. */
    async searchAddress(
      typed: string,
      signal: AbortSignal,
    ): Promise<FoundAddress[] | null> {
      const { available, items } = record(
        record(
          await request<unknown>('address-search', {
            method: 'POST',
            cache: 'no-store',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: typed }),
            signal,
          }),
        ).data,
      )
      if (available !== true) return null
      return list(items).map((item) => {
        const row = record(item)
        return {
          name: text(row.name),
          area: text(row.area),
          former_area: nullable(row.former_area, text),
        }
      })
    },
    saveOwnDetails: (
      input: PersonalDetails & { school_grade: SchoolGrade | null },
      key: string,
    ) => post('me/details', input, key),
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
    assign: (
      input: { guardian_id: string; student_id: string } & Relationship,
      key: string,
    ) => post('admin/guardian-assignments', input, key),
    /** Everybody who lives there; nobody closes the household. */
    saveHousehold: (
      id: string | null,
      input: { name: string; member_ids: string[] },
      key: string,
    ) =>
      post(
        `admin/households${id ? `/${encodeURIComponent(id)}` : ''}`,
        input,
        key,
      ),
    relate: (assignmentId: string, input: Relationship, key: string) =>
      post(
        `admin/guardian-assignments/${encodeURIComponent(assignmentId)}/relationship`,
        input,
        key,
      ),
    revoke: (assignmentId: string, key: string) =>
      post(
        `admin/guardian-assignments/${encodeURIComponent(assignmentId)}/revoke`,
        {},
        key,
      ),
  }
}
export type AccountsApi = ReturnType<typeof createAccountsApi>
