import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { AppError } from '../../../shared/errors/app-error'
import type {
  Account,
  Assignment,
  NewAccount,
  PlacementState,
} from '../accounts.types'

const invalid = (): never => {
  throw new AppError('unknown', 'The account response could not be verified.')
}
const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : invalid()
const list = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : invalid()
const text = (value: unknown): string =>
  typeof value === 'string' && value ? value : invalid()
const oneOf = <T extends string>(value: unknown, allowed: readonly T[]): T =>
  allowed.includes(value as T) ? (value as T) : invalid()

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

const MAX_PAGES = 20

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
    /** A family has few accounts, so every page is read up to a fixed bound. */
    async list(signal?: AbortSignal): Promise<Account[]> {
      const accounts: Account[] = []
      let cursor: string | null = null
      for (let page = 0; page < MAX_PAGES; page++) {
        const body: Record<string, unknown> = record(
          await get(
            `admin/accounts?page_size=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
            signal,
          ),
        )
        accounts.push(...list(body.data).map(account))
        const next: unknown = record(body.meta).next_cursor
        if (next === null || next === undefined) return accounts
        cursor = text(next)
      }
      return invalid()
    },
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
