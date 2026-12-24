export type AccountRole = 'ADMIN' | 'STUDENT' | 'GUARDIAN'
export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DISABLED'
export type PlacementState =
  | 'REQUIRED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'RETEST_REQUIRED'
  | 'OVERRIDDEN'

export const schoolGrades = [
  'PRESCHOOL',
  'GRADE_1',
  'GRADE_2',
  'GRADE_3',
  'GRADE_4',
  'GRADE_5',
  'GRADE_6',
  'GRADE_7',
  'GRADE_8',
  'GRADE_9',
  'GRADE_10',
  'GRADE_11',
  'GRADE_12',
  'ADULT',
] as const
export type SchoolGrade = (typeof schoolGrades)[number]

export interface Account {
  profile_id: string
  role: AccountRole
  display_name: string
  email: string | null
  account_status: AccountStatus
  placement_state: PlacementState | null
  school_grade: SchoolGrade | null
  /** When a deleted account was deleted. */
  closed_at: string | null
}

export type AccountLocale = 'vi-VN' | 'en-US'

/** What an administrator can change about a person. */
export interface AccountDetails {
  display_name: string
  email: string
  locale: string
  /** ISO date. */
  date_of_birth: string | null
  address: string | null
}

export type AccountWithDetails = Account &
  Omit<AccountDetails, 'email'> & { assignments: Assignment[] }

/** Why a password can or cannot be shown. */
export type ShownPassword =
  | { status: 'READABLE'; password: string }
  | { status: 'NOT_STORED' | 'NOT_CONFIGURED' }

export interface Assignment {
  assignment_id: string
  guardian_id: string
  guardian_name: string
  student_id: string
  student_name: string
  assignment_status: 'ACTIVE' | 'REVOKED'
}

export interface NewAccount {
  role: 'STUDENT' | 'GUARDIAN'
  email: string
  initial_password: string
  display_name: string
  locale: AccountLocale
  date_of_birth: string | null
  address: string | null
  /** Students only. */
  school_grade: SchoolGrade | null
}
