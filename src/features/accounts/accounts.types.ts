import type { SchoolGrade } from '../../shared/i18n/school-grade'

/** With the address when somebody else in the list has the same name. */
export const distinctName = (
  person: { display_name: string; email: string | null },
  all: readonly { display_name: string }[],
) =>
  person.email &&
  all.filter((item) => item.display_name === person.display_name).length > 1
    ? `${person.display_name} · ${person.email}`
    : person.display_name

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
  school_grade: SchoolGrade | null
  /** When a deleted account was deleted. */
  closed_at: string | null
  /** Parents and children of one home; null outside of one. */
  household: { id: string; name: string } | null
}

export type AccountLocale = 'vi-VN' | 'en-US'

export const genders = ['MALE', 'FEMALE', 'OTHER'] as const
export type Gender = (typeof genders)[number]

/** Filled in by the person at the first sign-in. */
export interface PersonalDetails {
  /** ISO date. */
  date_of_birth: string | null
  gender: Gender | null
  address: string | null
}

export interface OwnDetails extends PersonalDetails {
  school_grade: SchoolGrade | null
  /** What the person still has to fill in. */
  missing: ('date_of_birth' | 'gender' | 'school_grade')[]
}

/** What an administrator can change about a person. */
export interface AccountDetails extends PersonalDetails {
  display_name: string
  email: string
  locale: string
}

export type AccountWithDetails = Account &
  Omit<AccountDetails, 'email'> & { assignments: Assignment[] }

/** Why a password can or cannot be shown. */
export type ShownPassword =
  | { status: 'READABLE'; password: string }
  | { status: 'NOT_STORED' | 'NOT_CONFIGURED' }

/** What the guardian is to the student; the names are in the copy. */
export const relationships = [
  'MOTHER',
  'FATHER',
  'PATERNAL_GRANDFATHER',
  'PATERNAL_GRANDMOTHER',
  'MATERNAL_GRANDFATHER',
  'MATERNAL_GRANDMOTHER',
  'OLDER_BROTHER',
  'OLDER_SISTER',
  'PATERNAL_AUNT',
  'MATERNAL_AUNT',
  'PATERNAL_UNCLE',
  'MATERNAL_UNCLE',
  'SENIOR_UNCLE_AUNT',
  'MATERNAL_UNCLE_WIFE',
  'PATERNAL_UNCLE_WIFE',
  'AUNT_HUSBAND',
  'LEGAL_GUARDIAN',
  'OTHER',
] as const
export interface Relationship {
  relationship: (typeof relationships)[number]
  /** Its name in the administrator's own words; only for OTHER. */
  relationship_note: string | null
}

/** A place on the map that fits what was typed. */
export interface FoundAddress {
  name: string
  area: string
  /** The area before the units were merged in 2025, when it had another name. */
  former_area: string | null
}

export interface Assignment {
  assignment_id: string
  guardian_id: string
  guardian_name: string
  student_id: string
  student_name: string
  assignment_status: 'ACTIVE' | 'REVOKED'
  /** Null until an administrator chooses it. */
  relation: Relationship | null
  /** Their household keeps this link. */
  sameHousehold: boolean
}

export interface NewAccount {
  role: 'STUDENT' | 'GUARDIAN'
  email: string
  initial_password: string
  display_name: string
  locale: AccountLocale
}
