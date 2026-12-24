import { useCallback, useMemo } from 'react'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { focusRing, LoadFailed, Loading } from '../../../shared/ui/ui'
import { createAccountsApi } from '../../accounts'
import { Icon, type IconName } from '../../../shared/ui/Icon'
import { Stats } from '../../../shared/ui/Stats'
import { Welcome } from '../../../shared/ui/Welcome'

const copy = {
  en: {
    hello: 'Hello',
    students: 'Students',
    guardians: 'Guardians',
    waiting: 'Placement test not started',
    paused: 'Paused or deleted',
    accounts: 'Accounts',
    lessons: 'Lessons',
    curriculum: 'Curriculum',
    questions: 'Placement questions',
    review: 'Assessment review',
    system: 'Monitoring',
    failed: 'The numbers could not be loaded.',
    loading: 'Loading…',
    retry: 'Try again',
  },
  vi: {
    hello: 'Xin chào',
    students: 'Học sinh',
    guardians: 'Phụ huynh',
    waiting: 'Chưa bắt đầu bài đầu vào',
    paused: 'Tạm dừng hoặc đã xóa',
    accounts: 'Tài khoản',
    lessons: 'Bài học',
    curriculum: 'Chương trình học',
    questions: 'Câu hỏi đầu vào',
    review: 'Duyệt bài đánh giá',
    system: 'Theo dõi hệ thống',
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
  const pages: [href: string, icon: IconName, name: string][] = [
    ['#/accounts', 'users', c.accounts],
    ['#/questions', 'list', c.questions],
    ['#/lessons', 'book', c.lessons],
    ['#/curriculum', 'flag', c.curriculum],
    ['#/assessment-review', 'clipboard', c.review],
    ['#/operations', 'pulse', c.system],
  ]
  return (
    <div className="space-y-5">
      <Welcome hello={c.hello} name={displayName} locale={locale} />
      {list ? (
        <Stats items={numbers} />
      ) : accounts.failed ? (
        <LoadFailed
          message={c.failed}
          retry={c.retry}
          onRetry={accounts.reload}
        />
      ) : (
        <Loading label={c.loading} />
      )}
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {pages.map(([href, icon, name]) => (
          <li key={href}>
            <a
              href={href}
              className={`flex h-full min-h-14 items-center gap-3 rounded-2xl border border-line-soft bg-surface p-3 font-medium shadow-card transition-colors hover:border-action ${focusRing}`}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-subtle text-action">
                <Icon name={icon} />
              </span>
              <span className="min-w-0">{name}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
