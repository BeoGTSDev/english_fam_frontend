import { AccountsPage, AssignmentsPage } from '../../features/accounts'
import {
  AssessmentReviewPage,
  StudentAssessmentPage,
} from '../../features/assessment'
import {
  CurriculumPage,
  LessonsPage,
  PlacementQuestionsPage,
} from '../../features/content'
import {
  AdminHomePage,
  GuardianHomePage,
  StudentHomePage,
} from '../../features/home'
import type { AppRole, AppRouteDefinition } from './route.types'

const access = { en: 'Access management', vi: 'Quản lý truy cập' }
const content = { en: 'Learning content', vi: 'Nội dung học' }
const home = { en: 'Home', vi: 'Trang chủ' }

/** The first route of each role is its entry page. */
export const routes: readonly AppRouteDefinition[] = [
  {
    path: '/dashboard',
    role: 'ADMIN',
    icon: 'home',
    label: { en: 'Dashboard', vi: 'Tổng quan' },
    render: (context) => <AdminHomePage {...context} />,
  },
  {
    path: '/accounts',
    role: 'ADMIN',
    icon: 'users',
    group: access,
    label: { en: 'Accounts', vi: 'Tài khoản' },
    render: (context) => <AccountsPage {...context} />,
  },
  {
    path: '/assignments',
    role: 'ADMIN',
    icon: 'link',
    group: access,
    label: { en: 'Guardians and students', vi: 'Phụ huynh và học sinh' },
    render: (context) => <AssignmentsPage {...context} />,
  },
  {
    path: '/assessment-review',
    role: 'ADMIN',
    icon: 'clipboard',
    group: { en: 'Assessment operations', vi: 'Quản lý bài đánh giá' },
    label: { en: 'Assessment review', vi: 'Duyệt bài đánh giá' },
    render: (context) => <AssessmentReviewPage {...context} />,
  },
  {
    path: '/questions',
    role: 'ADMIN',
    icon: 'list',
    group: content,
    label: { en: 'Placement questions', vi: 'Câu hỏi đầu vào' },
    render: (context) => <PlacementQuestionsPage {...context} />,
  },
  {
    path: '/lessons',
    role: 'ADMIN',
    icon: 'book',
    group: content,
    label: { en: 'Lessons', vi: 'Bài học' },
    render: (context) => <LessonsPage {...context} />,
  },
  {
    path: '/curriculum',
    role: 'ADMIN',
    icon: 'flag',
    group: content,
    label: { en: 'Curriculum', vi: 'Chương trình học' },
    render: (context) => <CurriculumPage {...context} />,
  },
  {
    path: '/home',
    role: 'STUDENT',
    icon: 'home',
    label: home,
    render: (context) => <StudentHomePage {...context} />,
  },
  {
    path: '/placement',
    role: 'STUDENT',
    icon: 'clipboard',
    label: { en: 'Placement test', vi: 'Bài đánh giá đầu vào' },
    render: (context) => <StudentAssessmentPage {...context} />,
  },
  {
    path: '/students',
    role: 'GUARDIAN',
    icon: 'home',
    label: home,
    render: (context) => <GuardianHomePage {...context} />,
  },
]

export const routesFor = (role: AppRole) =>
  routes.filter((route) => route.role === role)

/** An unknown path, or one of another role, opens the role's entry page. */
export const resolveRoute = (role: AppRole, path: string) => {
  const allowed = routesFor(role)
  return allowed.find((route) => route.path === path) ?? allowed[0]!
}
