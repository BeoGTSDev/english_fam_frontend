import { AccountsPage } from '../../features/accounts/pages/AccountsPage'
import { AssignmentsPage } from '../../features/accounts/pages/AssignmentsPage'
import { AssessmentPage } from '../../features/assessment/pages/AssessmentPage'
import type { AppRole, AppRouteDefinition } from './route.types'

const access = { en: 'Access management', vi: 'Quản lý truy cập' }

/** The first route of each role is its entry page. */
export const routes: readonly AppRouteDefinition[] = [
  {
    path: '/accounts',
    role: 'ADMIN',
    group: access,
    label: { en: 'Accounts', vi: 'Tài khoản' },
    render: ({ request, locale }) => (
      <AccountsPage request={request} locale={locale} />
    ),
  },
  {
    path: '/assignments',
    role: 'ADMIN',
    group: access,
    label: { en: 'Guardians and students', vi: 'Phụ huynh và học sinh' },
    render: ({ request, locale }) => (
      <AssignmentsPage request={request} locale={locale} />
    ),
  },
  {
    path: '/assessment-review',
    role: 'ADMIN',
    group: { en: 'Assessment operations', vi: 'Quản lý bài đánh giá' },
    label: { en: 'Assessment review', vi: 'Duyệt bài đánh giá' },
    render: ({ request, locale }) => (
      <AssessmentPage request={request} role="ADMIN" locale={locale} />
    ),
  },
  {
    path: '/placement',
    role: 'STUDENT',
    label: { en: 'Placement test', vi: 'Bài đánh giá đầu vào' },
    render: ({ request, locale }) => (
      <AssessmentPage request={request} role="STUDENT" locale={locale} />
    ),
  },
  {
    path: '/students',
    role: 'GUARDIAN',
    label: { en: 'My students', vi: 'Học sinh của tôi' },
    render: ({ language }) => (
      <section>
        <h2 className="text-2xl font-semibold">
          {language === 'vi' ? 'Học sinh của tôi' : 'My students'}
        </h2>
        <p className="mt-3">
          {language === 'vi'
            ? 'Phần theo dõi tiến độ học chưa được xây dựng.'
            : 'Following learning progress is not built yet.'}
        </p>
      </section>
    ),
  },
]

export const routesFor = (role: AppRole) =>
  routes.filter((route) => route.role === role)

/** An unknown path, or one of another role, opens the role's entry page. */
export const resolveRoute = (role: AppRole, path: string) => {
  const allowed = routesFor(role)
  return allowed.find((route) => route.path === path) ?? allowed[0]!
}
