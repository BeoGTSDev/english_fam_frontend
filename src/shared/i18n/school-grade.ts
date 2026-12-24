import type { AppLanguage } from './language'

/** Every grade an account can have, as the server stores it. */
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

const names = {
  en: { PRESCHOOL: 'Preschool', ADULT: 'Adult', GRADE: 'Grade' },
  vi: { PRESCHOOL: 'Mầm non', ADULT: 'Người lớn', GRADE: 'Lớp' },
}
export const gradeName = (grade: SchoolGrade, language: AppLanguage) =>
  grade === 'PRESCHOOL' || grade === 'ADULT'
    ? names[language][grade]
    : `${names[language].GRADE} ${grade.slice(6)}`
