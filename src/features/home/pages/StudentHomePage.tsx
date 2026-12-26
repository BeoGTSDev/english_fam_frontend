import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { PlannedTests } from '../../assessment'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { addDays, shortDate } from '../../../shared/i18n/week'
import { FirstFew, List, Row } from '../../../shared/ui/List'
import { StartCard } from '../../../shared/ui/StartCard'
import { Alert, EmptyState, LoadFailed, Loading } from '../../../shared/ui/ui'
import { useOpenLesson } from '../../learning'
import {
  ActivityCard,
  createProgressApi,
  dueText,
  progressCopy,
  type PlanAction,
} from '../../progress'
import { Welcome } from '../../../shared/ui/Welcome'

const en = {
  hello: 'Hello',
  today: 'For you today',
  begin: 'Start',
  next: 'Your next step',
  start: [
    'Take the placement test',
    'It helps us find the right start.',
    'Open',
  ],
  resume: [
    'Continue the placement test',
    'Your answers have been kept.',
    'Continue',
  ],
  WAITING_RESULT: [
    'See your placement result',
    'Your test has been sent in.',
    'Open',
  ],
  UNDER_REVIEW: [
    'See your placement result',
    'An adult is checking it. You may be given a new try.',
    'Open',
  ],
  PLACEMENT_NOT_OPEN: [
    'The placement test is not open yet',
    'An adult at home is preparing it. Please come back soon.',
  ],
  NO_LESSONS: [
    'Your lessons are being prepared',
    'They will appear here when they are ready.',
  ],
  done: ['All done for today', 'Great work! Come back tomorrow for more.'],
  level: 'Level',
  HOMEWORK: 'Homework',
  LESSON: 'Learn',
  PRACTICE: 'Practise',
  QUIZ: 'Take the quiz',
  MASTERY_TEST: 'Check what you remember',
  REVIEW: 'Review',
  WORDS: 'Review vocabulary',
  REPORT: 'Weekly report',
  report: (from: string, to: string) => `Hand it in for ${from} – ${to}`,
  words: (count: number) =>
    count === 1 ? '1 word is waiting' : `${count} words are waiting`,
  due: (count: number) =>
    count === 1 ? '1 question is waiting' : `${count} questions are waiting`,
  failed: 'Your home page could not be loaded.',
  loading: 'Loading…',
  retry: 'Try again',
}
const vi: typeof en = {
  hello: 'Xin chào',
  today: 'Hôm nay của bạn',
  begin: 'Bắt đầu',
  next: 'Bước tiếp theo của bạn',
  start: ['Làm bài đầu vào', 'Để tìm chỗ bắt đầu hợp với bạn.', 'Xem'],
  resume: [
    'Làm tiếp bài đầu vào',
    'Các câu trả lời của bạn vẫn còn.',
    'Làm tiếp',
  ],
  WAITING_RESULT: ['Xem kết quả đầu vào', 'Bài của bạn đã được gửi.', 'Xem'],
  UNDER_REVIEW: [
    'Xem kết quả đầu vào',
    'Người lớn đang kiểm tra. Có thể bạn sẽ được làm lại.',
    'Xem',
  ],
  PLACEMENT_NOT_OPEN: [
    'Bài đầu vào chưa mở',
    'Người lớn trong nhà đang chuẩn bị. Bạn quay lại sau nhé.',
  ],
  NO_LESSONS: [
    'Bài học của bạn đang được chuẩn bị',
    'Khi sẵn sàng, bài học sẽ hiện ở đây.',
  ],
  done: [
    'Hôm nay bạn đã học xong',
    'Giỏi lắm! Ngày mai quay lại học tiếp nhé.',
  ],
  level: 'Cấp độ',
  HOMEWORK: 'Bài tập',
  LESSON: 'Học bài',
  PRACTICE: 'Luyện tập',
  QUIZ: 'Làm bài kiểm tra',
  MASTERY_TEST: 'Kiểm tra trí nhớ',
  REVIEW: 'Ôn tập',
  WORDS: 'Ôn từ vựng',
  REPORT: 'Báo cáo tuần',
  report: (from, to) => `Nộp cho tuần ${from} – ${to}`,
  words: (count: number) => `Có ${count} từ đang chờ`,
  due: (count: number) => `Có ${count} câu đang chờ`,
  failed: 'Không tải được trang chủ.',
  loading: 'Đang tải…',
  retry: 'Thử lại',
}
/** Something to do today; the first one gets the button. */
interface Task {
  id: string
  title: string
  text: string
  go: { href: string } | { onClick: () => void }
}

export function StudentHomePage({
  request,
  locale,
  displayName,
}: {
  request: AuthorizedApiRequest
  locale: string
  displayName: string
}) {
  const language = languageOf(locale)
  const c = language === 'vi' ? vi : en
  const words = progressCopy(locale)
  const home = useLoad(
    'home',
    useCallback(
      async (signal: AbortSignal) => {
        const api = createProgressApi(request, signal)
        const overview = await api.home()
        return {
          ...overview,
          homework:
            overview.nextStep === 'LEARN'
              ? (await api.homework()).open.filter((item) => !item.locked)
              : [],
        }
      },
      [request],
    ),
  )
  const lesson = useOpenLesson(request, locale)
  const value = home.value
  const taskOf = (action: PlanAction): Task => {
    if (action.type === 'REVIEW')
      return {
        id: action.id,
        title: c.REVIEW,
        text: c.due(action.dueCount ?? 1),
        go: { href: '#/review' },
      }
    const part =
      action.type === 'LESSON'
        ? undefined
        : action.type === 'PRACTICE'
          ? 'practice'
          : 'quiz'
    return {
      id: action.id,
      title: `${c[action.type]}: ${action.title?.[language] ?? ''}`,
      text: action.level ? `${c.level} ${action.level}` : '',
      go: { onClick: () => void lesson.open({ ...action, part }) },
    }
  }
  const homework = value?.homework ?? []
  const tasks = [
    ...homework.map((item) => ({
      id: item.id,
      title: `${c.HOMEWORK}: ${item.title[language]}`,
      text: dueText(item, locale, words),
      go: { onClick: () => void lesson.open(item) },
    })),
    // The plan may lead to a lesson that is already homework.
    ...(value?.plan ?? [])
      .filter(
        (action) =>
          action.type !== 'LESSON' ||
          !homework.some((item) => item.roadmapItemId === action.roadmapItemId),
      )
      .map(taskOf),
  ]
  if (value?.wordsDue)
    tasks.push({
      id: 'words',
      title: c.WORDS,
      text: c.words(value.wordsDue),
      go: { href: '#/words' },
    })
  if (value?.reportDue)
    tasks.push({
      id: 'report',
      title: c.REPORT,
      text: c.report(
        shortDate(locale, value.reportDue),
        shortDate(locale, addDays(value.reportDue, 6)),
      ),
      go: { href: `#/week/report/${value.reportDue}` },
    })
  const [first, ...rest] = tasks
  return (
    <div className="space-y-6">
      <Welcome hello={c.hello} name={displayName} locale={locale} />
      <PlannedTests request={request} locale={locale} />
      {!value ? (
        home.failed ? (
          <LoadFailed
            message={c.failed}
            retry={c.retry}
            onRetry={home.reload}
          />
        ) : (
          <section className="space-y-3">
            <h3 className="text-lg font-semibold">{c.today}</h3>
            <Loading label={c.loading} shape="start" />
          </section>
        )
      ) : value.nextStep === 'LEARN' ? (
        <>
          <section className="space-y-3">
            <h3 className="text-lg font-semibold">{c.today}</h3>
            {lesson.error && <Alert tone="danger">{lesson.error}</Alert>}
            {first ? (
              <>
                <StartCard
                  title={first.title}
                  text={first.text}
                  action={c.begin}
                  disabled={lesson.busy}
                  {...('href' in first.go
                    ? { href: first.go.href }
                    : { onStart: first.go.onClick })}
                />
                {rest.length > 0 && (
                  <FirstFew items={rest} few={5} more={words.more}>
                    {(shown) => (
                      <List ordered>
                        {shown.map((task) => (
                          <Row
                            key={task.id}
                            title={task.title}
                            note={task.text}
                            disabled={lesson.busy}
                            {...task.go}
                          />
                        ))}
                      </List>
                    )}
                  </FirstFew>
                )}
              </>
            ) : (
              <EmptyState icon="star" title={c.done[0]!}>
                {c.done[1]}
              </EmptyState>
            )}
          </section>
          <ActivityCard
            activity={value.activity}
            stars={value.rewards.stars}
            onGoal={async (points) => {
              await createProgressApi(request).setGoal(points)
              home.reload()
            }}
            locale={locale}
            c={words}
          />
        </>
      ) : (
        <section className="space-y-3">
          <h3 className="text-lg font-semibold">{c.next}</h3>
          {value.nextStep === 'PLACEMENT_NOT_OPEN' ||
          value.nextStep === 'NO_LESSONS' ? (
            <EmptyState icon="pause" title={c[value.nextStep][0]!}>
              {c[value.nextStep][1]}
            </EmptyState>
          ) : (
            (() => {
              const step =
                value.nextStep === 'PLACEMENT'
                  ? value.placementState === 'IN_PROGRESS'
                    ? c.resume
                    : c.start
                  : c[value.nextStep]
              return (
                <StartCard
                  href="#/placement"
                  title={step[0]!}
                  text={step[1]!}
                  action={step[2]!}
                />
              )
            })()
          )}
        </section>
      )}
    </div>
  )
}
