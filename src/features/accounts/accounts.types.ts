export type AccountRole = 'ADMIN' | 'STUDENT' | 'GUARDIAN'
export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DISABLED'
export type PlacementState =
  | 'REQUIRED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'RETEST_REQUIRED'
  | 'OVERRIDDEN'

export interface Account {
  profile_id: string
  role: AccountRole
  display_name: string
  email: string | null
  account_status: AccountStatus
  placement_state: PlacementState | null
}

export interface Assignment {
  assignment_id: string
  guardian_id: string
  student_id: string
  student_name: string
  assignment_status: 'ACTIVE' | 'REVOKED'
}

export interface NewAccount {
  role: 'STUDENT' | 'GUARDIAN'
  email: string
  initial_password: string
  display_name: string
  locale: 'vi-VN' | 'en-US'
}
