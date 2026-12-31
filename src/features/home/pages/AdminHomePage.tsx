import { useCallback, useMemo, useSyncExternalStore } from 'react'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { List, Row } from '../../../shared/ui/List'
import { Segmented } from '../../../shared/ui/Segmented'
import { Alert, Card, LoadFailed, Loading } from '../../../shared/ui/ui'
import {
  concepts,
  currentConcept,
  onConcept,
  showConcept,
  type Concept,
} from '../../../shared/theme/concept'
import { createAccountsApi } from '../../accounts'
import {
  createOperationsApi,
  operationsCopy,
  operationsFormat,
  WaitingWork,
} from '../../operations'
import { Welcome } from '../../../shared/ui/Welcome'

const copy = {
  en: {
    hello: 'Hello',
    people: 'People',
    students: 'Students',
    guardians: 'Guardians',
    waiting: 'Placement test not started',
    failed: 'The numbers could not be loaded.',
    loading: 'Loading…',
    retry: 'Try again',
    concept: 'Look of the whole site',
    conceptText: 'Everybody sees it, also without signing in.',
    concepts: { TET: 'Tết', NONE: 'Everyday' },
    conceptFailed: 'The look could not be changed. Please try again.',
  },
  vi: {
    hello: 'Xin chào',
    people: 'Thành viên',
    students: 'Học sinh',
    guardians: 'Phụ huynh',
    waiting: 'Chưa làm bài đầu vào',
    failed: 'Không tải được các con số.',
    loading: 'Đang tải…',
    retry: 'Thử lại',
    concept: 'Concept toàn hệ thống',
    conceptText: 'Mọi người đều thấy, kể cả khi chưa đăng nhập.',
    concepts: { TET: 'Tết', NONE: 'Ngày thường' },
    conceptFailed: 'Chưa đổi được concept. Hãy thử lại.',
  },
}

/** The look of the whole site, which only an administrator changes. */
function ConceptChoice({
  request,
  c,
}: {
  request: AuthorizedApiRequest
  c: (typeof copy)['en']
}) {
  const concept = useSyncExternalStore(onConcept, currentConcept)
  const command = useCommand(() => c.conceptFailed)
  const change = (next: Concept) =>
    command.run(
      'concept',
      next,
      async () => {
        await request('admin/site', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ concept: next }),
        })
        showConcept(next)
      },
      '',
    )
  return (
    <section className="space-y-3">
      <h3 className="text-lg font-semibold">{c.concept}</h3>
      <Card className="space-y-3">
        <Segmented
          label={c.concept}
          hideLabel
          options={concepts.map((value) => ({
            value,
            text: c.concepts[value],
          }))}
          value={concept}
          onChange={(next) => void change(next)}
        />
        <p className="text-sm text-ink-soft">{c.conceptText}</p>
        {command.error && <Alert tone="danger">{command.error}</Alert>}
      </Card>
    </section>
  )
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
  const list = accounts.value?.filter(
    (item) => item.account_status !== 'DISABLED',
  )
  const count = (role: string, state?: string) =>
    list!.filter(
      (item) =>
        item.role === role && (!state || item.placement_state === state),
    ).length
  const numbers = list && [
    [c.students, count('STUDENT')] as const,
    [c.guardians, count('GUARDIAN')] as const,
    [c.waiting, count('STUDENT', 'REQUIRED')] as const,
  ]
  return (
    <div className="space-y-5">
      <Welcome hello={c.hello} name={displayName} locale={locale} />
      <div className="grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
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
        <div className="space-y-5">
          <section className="space-y-3">
            <h3 className="text-lg font-semibold">{c.people}</h3>
            {numbers ? (
              <List>
                {numbers.map(([title, number]) => (
                  <Row
                    key={title}
                    title={title}
                    end={
                      <span className="font-semibold tabular-nums">
                        {number}
                      </span>
                    }
                  />
                ))}
              </List>
            ) : accounts.failed ? (
              <LoadFailed
                message={c.failed}
                retry={c.retry}
                onRetry={accounts.reload}
              />
            ) : (
              <Loading label={c.loading} />
            )}
          </section>
          <ConceptChoice request={request} c={c} />
        </div>
      </div>
    </div>
  )
}
