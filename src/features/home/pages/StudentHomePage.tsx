import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { LoadFailed, Loading } from '../../../shared/ui/ui'
import { createAssessmentApi, type CurrentAssessment } from '../../assessment'
import { ActionCard } from '../components/ActionCard'
import { Welcome } from '../components/Welcome'

const copy = {
  en: {
    hello: 'Hello',
    intro: 'A little English every day goes a long way.',
    next: 'Your next step',
    start: ['Take the placement test', 'It helps us find the right start.'],
    resume: ['Continue the placement test', 'Your answers have been kept.'],
    result: ['See your placement result', 'Your test has been sent in.'],
    retest: ['Take the placement test again', 'You have been given a new try.'],
    excused: ['Placement test skipped', 'You do not need to take the test.'],
    later: 'Lessons will appear here when they are ready.',
    failed: 'Your next step could not be loaded.',
    loading: 'Loading…',
    retry: 'Try again',
  },
  vi: {
    hello: 'Xin chào',
    intro: 'Mỗi ngày một chút tiếng Anh, tiến bộ thật nhiều.',
    next: 'Bước tiếp theo của bạn',
    start: ['Làm bài đánh giá đầu vào', 'Để tìm điểm bắt đầu phù hợp cho bạn.'],
    resume: ['Làm tiếp bài đánh giá', 'Các câu trả lời của bạn vẫn còn.'],
    result: ['Xem kết quả đầu vào', 'Bài của bạn đã được gửi.'],
    retest: ['Làm lại bài đánh giá', 'Bạn được làm bài thêm một lần.'],
    excused: ['Đã được miễn bài đầu vào', 'Bạn không cần làm bài này.'],
    later: 'Bài học sẽ xuất hiện ở đây khi sẵn sàng.',
    failed: 'Không tải được bước tiếp theo.',
    loading: 'Đang tải…',
    retry: 'Thử lại',
  },
}

const stepOf = (current: CurrentAssessment) =>
  current.excused
    ? 'excused'
    : !current.session_id
      ? 'start'
      : current.status === 'RETEST_REQUIRED'
        ? 'retest'
        : current.status === 'ACTIVE' || current.status === 'CREATED'
          ? 'resume'
          : 'result'

export function StudentHomePage({
  request,
  locale,
  displayName,
}: {
  request: AuthorizedApiRequest
  locale: string
  displayName: string
}) {
  const c = copy[languageOf(locale)]
  const load = useCallback(
    (signal: AbortSignal) => createAssessmentApi(request, signal).current(),
    [request],
  )
  const current = useLoad('current', load)
  const step = current.value && c[stepOf(current.value)]
  return (
    <div className="space-y-8">
      <Welcome title={`${c.hello}, ${displayName}!`}>{c.intro}</Welcome>
      <section className="space-y-4">
        <h3 className="text-xl font-semibold">{c.next}</h3>
        {step ? (
          <ActionCard
            href="#/placement"
            icon="clipboard"
            title={step[0]!}
            text={step[1]!}
          />
        ) : current.failed ? (
          <LoadFailed
            message={c.failed}
            retry={c.retry}
            onRetry={current.reload}
          />
        ) : (
          <Loading label={c.loading} />
        )}
        <p className="text-ink-soft">{c.later}</p>
      </section>
    </div>
  )
}
