import { useCallback, useMemo } from 'react'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { Card, LoadFailed, Loading } from '../../../shared/ui/ui'
import { createAccountsApi } from '../../accounts'
import { ActionCard } from '../components/ActionCard'
import { Welcome } from '../../../shared/ui/Welcome'

const copy = {
  en: {
    hello: 'Hello',
    intro: 'Here is your family at a glance.',
    students: 'Students',
    guardians: 'Guardians',
    waiting: 'Have not started the placement test',
    paused: 'Paused or closed accounts',
    next: 'What would you like to do?',
    accounts: 'Accounts',
    accountsText: 'Create, pause or reopen an account',
    links: 'Guardians and students',
    linksText: 'Choose who can follow each student',
    lessons: 'Lessons',
    lessonsText: 'Read new lessons and publish them',
    questions: 'Placement questions',
    questionsText: 'Approve questions and open the test',
    review: 'Assessment review',
    reviewText: 'Check results that need a decision',
    system: 'Monitoring',
    systemText: 'See if everything works and who changed what',
    failed: 'The numbers could not be loaded.',
    loading: 'Loading…',
    retry: 'Try again',
  },
  vi: {
    hello: 'Xin chào',
    intro: 'Tình hình của cả nhà hôm nay.',
    students: 'Học sinh',
    guardians: 'Phụ huynh',
    waiting: 'Chưa bắt đầu bài đầu vào',
    paused: 'Tài khoản tạm dừng hoặc đã đóng',
    next: 'Bạn muốn làm gì?',
    accounts: 'Tài khoản',
    accountsText: 'Tạo, tạm dừng hoặc mở lại tài khoản',
    links: 'Phụ huynh và học sinh',
    linksText: 'Chọn ai được theo dõi từng học sinh',
    lessons: 'Bài học',
    lessonsText: 'Đọc bài mới và đăng cho học sinh',
    questions: 'Câu hỏi đầu vào',
    questionsText: 'Duyệt câu hỏi và mở bài đầu vào',
    review: 'Duyệt bài đánh giá',
    reviewText: 'Xem các kết quả cần bạn quyết định',
    system: 'Theo dõi hệ thống',
    systemText: 'Xem mọi thứ có chạy tốt và ai đã thay đổi gì',
    failed: 'Không tải được các con số.',
    loading: 'Đang tải…',
    retry: 'Thử lại',
  },
}

export function AdminHomePage({
  request,
  locale,
  displayName,
}: {
  request: AuthorizedApiRequest
  locale: string
  displayName: string
}) {
  const c = copy[languageOf(locale)]
  const api = useMemo(() => createAccountsApi(request), [request])
  const load = useCallback((signal: AbortSignal) => api.list(signal), [api])
  const accounts = useLoad('accounts', load)
  const count = (keep: (item: NonNullable<typeof list>[number]) => boolean) =>
    list?.filter(keep).length ?? 0
  const list = accounts.value
  const active = (role: string) =>
    count((item) => item.role === role && item.account_status === 'ACTIVE')
  const numbers = [
    [c.students, active('STUDENT')],
    [c.guardians, active('GUARDIAN')],
    [
      c.waiting,
      count(
        (item) =>
          item.placement_state === 'REQUIRED' &&
          item.account_status === 'ACTIVE',
      ),
    ],
    [c.paused, count((item) => item.account_status !== 'ACTIVE')],
  ] as const
  return (
    <div className="space-y-8">
      <Welcome title={`${c.hello}, ${displayName}!`}>{c.intro}</Welcome>
      {list ? (
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {numbers.map(([name, value]) => (
            <Card key={name} className="flex flex-col-reverse justify-end">
              <dt className="text-sm text-ink-soft">{name}</dt>
              <dd className="text-3xl font-bold tabular-nums">{value}</dd>
            </Card>
          ))}
        </dl>
      ) : accounts.failed ? (
        <LoadFailed
          message={c.failed}
          retry={c.retry}
          onRetry={accounts.reload}
        />
      ) : (
        <Loading label={c.loading} />
      )}
      <section className="space-y-4">
        <h3 className="text-xl font-semibold">{c.next}</h3>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <ActionCard
            href="#/accounts"
            icon="users"
            title={c.accounts}
            text={c.accountsText}
          />
          <ActionCard
            href="#/assignments"
            icon="link"
            title={c.links}
            text={c.linksText}
          />
          <ActionCard
            href="#/questions"
            icon="list"
            title={c.questions}
            text={c.questionsText}
          />
          <ActionCard
            href="#/lessons"
            icon="book"
            title={c.lessons}
            text={c.lessonsText}
          />
          <ActionCard
            href="#/assessment-review"
            icon="clipboard"
            title={c.review}
            text={c.reviewText}
          />
          <ActionCard
            href="#/operations"
            icon="pulse"
            title={c.system}
            text={c.systemText}
          />
        </div>
      </section>
    </div>
  )
}
