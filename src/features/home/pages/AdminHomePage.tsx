import { useCallback, useMemo } from 'react'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { LoadFailed, Loading } from '../../../shared/ui/ui'
import { createAccountsApi } from '../../accounts'
import {
  createOperationsApi,
  operationsCopy,
  operationsFormat,
  WaitingWork,
} from '../../operations'
import { Stats } from '../../../shared/ui/Stats'
import { Welcome } from '../../../shared/ui/Welcome'

const copy = {
  en: {
    hello: 'Hello',
    students: 'Students',
    guardians: 'Guardians',
    waiting: 'Placement test not started',
    failed: 'The numbers could not be loaded.',
    loading: 'Loading…',
    retry: 'Try again',
  },
  vi: {
    hello: 'Xin chào',
    students: 'Học sinh',
    guardians: 'Phụ huynh',
    waiting: 'Chưa làm bài đầu vào',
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
  const work = operationsCopy(locale)
  const health = useLoad(
    'health',
    useCallback(
      (signal: AbortSignal) => createOperationsApi(request, signal).health(),
      [request],
    ),
  )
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
  ] as const
  return (
    <div className="space-y-5">
      <Welcome hello={c.hello} name={displayName} locale={locale} />
      {health.value && (
        <section className="space-y-3">
          <h3 className="text-lg font-semibold">{work.todo}</h3>
          <WaitingWork
            waiting={health.value.waiting}
            c={work}
            format={operationsFormat(locale, work)}
          />
        </section>
      )}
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
    </div>
  )
}
