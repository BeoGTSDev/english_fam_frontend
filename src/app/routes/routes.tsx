import { lazy } from 'react'
import { MyAccountPage } from '../../features/accounts'
import { StudentAssessmentPage } from '../../features/assessment'
import { StudentHomePage } from '../../features/home'
import {
  LearningPathPage,
  LessonPage,
  ReviewPage,
} from '../../features/learning'
import {
  GoalRow,
  ReminderRow,
  GuardianStudentPage,
  GuardianStudentsPage,
  StudentProgressPage,
} from '../../features/progress'
import {
  GuardianWritingPage,
  StudentWritingPage,
  WritingTaskPage,
} from '../../features/writing'
import { StoriesPage, StoryPage } from '../../features/stories'
import { WeekPage } from '../../features/week'
import { WordGamePage, WordPracticePage, WordsPage } from '../../features/words'
import type { AppRole, AppRouteDefinition, RouteContext } from './route.types'

/** Loads apart from the rest: students and parents never download it. */
const adminPage = (name: keyof typeof import('./admin-pages')) =>
  lazy(async () => ({ default: (await import('./admin-pages'))[name] }))

const AccountPage = adminPage('AccountPage')
const AccountsPage = adminPage('AccountsPage')
const AdminHomePage = adminPage('AdminHomePage')
const AdminLessonsPage = adminPage('AdminLessonsPage')
const AssessmentReviewPage = adminPage('AssessmentReviewPage')
const TestSessionsPage = adminPage('TestSessionsPage')
const ChangesPage = adminPage('ChangesPage')
const CurriculumPage = adminPage('CurriculumPage')
const OperationsPage = adminPage('OperationsPage')
const WeeksPage = adminPage('WeeksPage')
const PlacementQuestionsPage = adminPage('PlacementQuestionsPage')

const profile = { en: 'My profile', vi: 'Hồ sơ của tôi' }
const home = { en: 'Home', vi: 'Trang chủ' }

/** The first route of each role is its entry page. */
export const routes: readonly AppRouteDefinition[] = [
  {
    path: '/dashboard',
    role: 'ADMIN',
    icon: 'home',
    group: 'people',
    label: { en: 'Dashboard', vi: 'Tổng quan' },
    render: (context) => <AdminHomePage {...context} />,
  },
  {
    path: '/accounts',
    role: 'ADMIN',
    icon: 'users',
    group: 'people',
    label: { en: 'Accounts', vi: 'Tài khoản' },
    render: (context) => <AccountsPage {...context} />,
  },
  {
    path: '/account',
    parent: '/accounts',
    role: 'ADMIN',
    icon: 'user',
    label: { en: 'Account', vi: 'Tài khoản' },
    render: (context) => <AccountPage {...context} />,
  },
  {
    path: '/weeks',
    role: 'ADMIN',
    icon: 'calendar',
    group: 'people',
    label: { en: 'Weeks', vi: 'Tuần học' },
    render: (context) => <WeeksPage {...context} />,
  },
  {
    path: '/questions',
    role: 'ADMIN',
    icon: 'list',
    group: 'content',
    label: { en: 'Placement questions', vi: 'Câu hỏi đầu vào' },
    render: (context) => <PlacementQuestionsPage {...context} />,
  },
  {
    path: '/lessons',
    role: 'ADMIN',
    icon: 'book',
    group: 'content',
    label: { en: 'Lessons', vi: 'Bài học' },
    render: (context) => <AdminLessonsPage key={context.param} {...context} />,
  },
  {
    path: '/curriculum',
    role: 'ADMIN',
    icon: 'flag',
    group: 'content',
    label: { en: 'Curriculum', vi: 'Chương trình học' },
    render: (context) => <CurriculumPage {...context} />,
  },
  {
    path: '/test-sessions',
    role: 'ADMIN',
    icon: 'camera',
    group: 'content',
    label: { en: 'Test sessions', vi: 'Phiên kiểm tra' },
    render: (context) => <TestSessionsPage {...context} />,
  },
  {
    path: '/assessment-review',
    role: 'ADMIN',
    icon: 'clipboard',
    group: 'content',
    label: { en: 'Placement results', vi: 'Kết quả đầu vào' },
    render: (context) => <AssessmentReviewPage {...context} />,
  },
  {
    path: '/operations',
    role: 'ADMIN',
    icon: 'pulse',
    group: 'system',
    label: { en: 'Monitoring', vi: 'Theo dõi hệ thống' },
    render: (context) => <OperationsPage {...context} />,
  },
  {
    path: '/changes',
    parent: '/operations',
    role: 'ADMIN',
    icon: 'pulse',
    label: { en: 'All changes', vi: 'Tất cả thay đổi' },
    render: (context) => <ChangesPage {...context} />,
  },
  {
    path: '/home',
    role: 'STUDENT',
    icon: 'home',
    label: home,
    render: (context) => <StudentHomePage {...context} />,
  },
  {
    path: '/path',
    role: 'STUDENT',
    icon: 'book',
    label: { en: 'Learning path', vi: 'Lộ trình học' },
    render: (context) => <LearningPathPage {...context} />,
  },
  {
    path: '/lesson',
    parent: '/path',
    role: 'STUDENT',
    icon: 'book',
    label: { en: 'Lesson', vi: 'Bài học' },
    render: (context) => <LessonPage {...context} />,
  },
  {
    path: '/review',
    role: 'STUDENT',
    icon: 'repeat',
    label: { en: 'Review', vi: 'Ôn tập' },
    render: (context) => <ReviewPage key={context.param} {...context} />,
  },
  {
    path: '/words',
    role: 'STUDENT',
    icon: 'letters',
    label: { en: 'Vocabulary', vi: 'Từ vựng' },
    render: (context) => <WordsPage {...context} />,
  },
  {
    path: '/word-practice',
    parent: '/words',
    role: 'STUDENT',
    icon: 'letters',
    label: { en: 'Word review', vi: 'Ôn từ vựng' },
    render: (context) => <WordPracticePage {...context} />,
  },
  {
    path: '/word-game',
    parent: '/words',
    role: 'STUDENT',
    icon: 'game',
    label: { en: 'Word game', vi: 'Trò chơi về từ' },
    render: (context) => <WordGamePage key={context.param} {...context} />,
  },
  {
    path: '/stories',
    role: 'STUDENT',
    icon: 'story',
    label: { en: 'Stories', vi: 'Đọc truyện' },
    render: (context) => <StoriesPage {...context} />,
  },
  {
    path: '/story',
    parent: '/stories',
    role: 'STUDENT',
    icon: 'story',
    label: { en: 'Story', vi: 'Truyện' },
    render: (context) => <StoryPage key={context.param} {...context} />,
  },
  {
    path: '/writing',
    role: 'STUDENT',
    icon: 'pencil',
    label: { en: 'Writing', vi: 'Viết' },
    render: (context) => <StudentWritingPage {...context} />,
  },
  {
    path: '/writing-task',
    parent: '/writing',
    role: 'STUDENT',
    icon: 'pencil',
    label: { en: 'Writing', vi: 'Viết' },
    render: (context) => <WritingTaskPage key={context.param} {...context} />,
  },
  ...(['STUDENT', 'ADMIN', 'GUARDIAN'] as const).map((role) => ({
    path: '/week',
    parent: { STUDENT: undefined, ADMIN: '/weeks', GUARDIAN: '/students' }[
      role
    ],
    role,
    icon: 'calendar' as const,
    label: { en: 'My week', vi: 'Tuần của tôi' },
    render: (context: RouteContext) => (
      <WeekPage key={context.param} {...context} role={role} />
    ),
  })),
  {
    path: '/progress',
    role: 'STUDENT',
    icon: 'chart',
    label: { en: 'My progress', vi: 'Tiến bộ của tôi' },
    render: (context) => <StudentProgressPage {...context} />,
  },
  {
    path: '/placement',
    parent: '/home',
    role: 'STUDENT',
    icon: 'clipboard',
    label: { en: 'Placement test', vi: 'Bài đầu vào' },
    render: (context) => <StudentAssessmentPage {...context} />,
  },
  ...(['STUDENT', 'ADMIN', 'GUARDIAN'] as const).map((role) => ({
    path: '/profile',
    fromAccount: true as const,
    role,
    icon: 'user' as const,
    label: profile,
    render: (context: RouteContext) => (
      <MyAccountPage {...context} role={role}>
        {role === 'STUDENT' && (
          <>
            <GoalRow {...context} />
            <ReminderRow {...context} />
          </>
        )}
      </MyAccountPage>
    ),
  })),
  {
    path: '/students',
    role: 'GUARDIAN',
    icon: 'home',
    label: home,
    render: (context) => <GuardianStudentsPage {...context} />,
  },
  {
    path: '/marking',
    role: 'GUARDIAN',
    icon: 'pencil',
    label: { en: 'Mark writing', vi: 'Chấm bài viết' },
    render: (context) => <GuardianWritingPage {...context} />,
  },
  {
    path: '/student',
    parent: '/students',
    role: 'GUARDIAN',
    icon: 'users',
    label: { en: 'Student', vi: 'Học sinh' },
    render: (context) => <GuardianStudentPage {...context} />,
  },
]

export const routesFor = (role: AppRole) =>
  routes.filter(
    (route) => route.role === role && !route.parent && !route.fromAccount,
  )

/** An unknown path, or one of another role, opens the role's entry page. */
export const resolveRoute = (role: AppRole, path: string) => {
  const allowed = routes.filter((route) => route.role === role)
  const route =
    allowed.find(
      (item) => path === item.path || path.startsWith(`${item.path}/`),
    ) ?? routesFor(role)[0]!
  return { route, param: path.slice(route.path.length + 1) }
}
