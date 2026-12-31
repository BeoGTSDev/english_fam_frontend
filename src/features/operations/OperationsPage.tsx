import {
  useCallback,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import { useCommand } from '../../shared/hooks/useCommand'
import { useLoad } from '../../shared/hooks/useLoad'
import {
  concepts,
  currentConcept,
  onConcept,
  showConcept,
  type Concept,
} from '../../shared/theme/concept'
import { List, Row } from '../../shared/ui/List'
import { Segmented } from '../../shared/ui/Segmented'
import {
  Alert,
  Button,
  Card,
  buttonClass,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../shared/ui/ui'
import { ChangeList } from './ChangeList'
import { HealthBanner } from './HealthBanner'
import { HealthTiles } from './HealthTiles'
import { HistoryChart } from './HistoryChart'
import {
  createOperationsApi,
  ranges,
  type Health,
  type Range,
} from './operations-api'
import {
  operationsCopy,
  operationsFormat,
  type OperationsCopy,
  type OperationsFormat,
} from './operations.copy'
import { useHealth } from './useHealth'

const shownChanges = 5
const day = 86_400_000
const rangeDays = { '24h': 1, '7d': 7, '30d': 30 }

function Section({
  title,
  action,
  children,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h3 className="text-lg font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </Card>
  )
}

/** The look of the whole site, which only an administrator changes. */
function ConceptChoice({
  request,
  c,
}: {
  request: AuthorizedApiRequest
  c: OperationsCopy
}) {
  const concept = useSyncExternalStore(onConcept, currentConcept)
  const command = useCommand(() => c.conceptFailed)
  const change = (next: Concept) =>
    command.run(
      'concept',
      next,
      async () => {
        await createOperationsApi(request).setConcept(next)
        showConcept(next)
      },
      '',
    )
  return (
    <Section
      title={c.concept}
      action={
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
      }
    >
      <p className="text-sm text-ink-soft">{c.conceptText}</p>
      {command.error && (
        <div className="mt-3">
          <Alert tone="danger">{command.error}</Alert>
        </div>
      )}
    </Section>
  )
}

/** Loaded once the server answers, and again with every new check. */
function Details({
  health,
  networkMs,
  request,
  c,
  format,
}: {
  health: Health
  networkMs: number | null
  request: AuthorizedApiRequest
  c: OperationsCopy
  format: OperationsFormat
}) {
  const { checkedAt } = health
  const [range, setRange] = useState<Range>('24h')
  const history = useLoad(
    range,
    useCallback(
      (signal: AbortSignal) =>
        createOperationsApi(request, signal).history(range),
      // oxlint-disable-next-line react-hooks/exhaustive-deps
      [request, range, checkedAt],
    ),
  )
  const changes = useLoad(
    'changes',
    useCallback(
      (signal: AbortSignal) =>
        createOperationsApi(request, signal).changes({}, null, shownChanges),
      // oxlint-disable-next-line react-hooks/exhaustive-deps
      [request, checkedAt],
    ),
  )
  const failure = (retry: () => void) => (
    <LoadFailed message={c.failed} retry={c.retry} onRetry={retry} />
  )
  const since = history.value?.since
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[3fr_2fr]">
      <div className="lg:col-span-2">
        <HealthTiles
          health={health}
          networkMs={networkMs}
          c={c}
          format={format}
        />
      </div>
      <div className="grid min-w-0 gap-4">
        <Section
          title={c.chart}
          action={
            <Segmented
              hideLabel
              label={c.range}
              options={ranges.map((value) => ({
                value,
                text: c.ranges[value],
              }))}
              value={range}
              onChange={setRange}
            />
          }
        >
          {history.failed ? (
            failure(history.reload)
          ) : history.value ? (
            <>
              <HistoryChart history={history.value} c={c} format={format} />
              <p className="mt-2 text-sm text-ink-soft">
                {since &&
                  Date.parse(since) > Date.now() - rangeDays[range] * day &&
                  `${c.measuringSince(format.moment(since))} `}
                {c.gaps}
              </p>
            </>
          ) : (
            <Loading label={c.loading} />
          )}
        </Section>
        {health.past.length > 0 && (
          <Section title={c.past}>
            <List plain>
              {health.past.map((item) => (
                <Row
                  key={`${item.kind}${item.startedAt}`}
                  title={c.problems[item.kind].title}
                  note={`${format.dayName(item.startedAt!)}, ${format.time(item.startedAt!)} – ${format.time(item.endedAt!)}`}
                />
              ))}
            </List>
          </Section>
        )}
      </div>
      <div className="grid min-w-0 gap-4">
        <ConceptChoice request={request} c={c} />
        <Section
          title={c.history}
          action={
            <a href="#/changes" className={buttonClass('soft')}>
              {c.seeAll}
            </a>
          }
        >
          {changes.failed ? (
            failure(changes.reload)
          ) : !changes.value ? (
            <Loading label={c.loading} />
          ) : changes.value.items.length ? (
            <ChangeList groups={changes.value.items} c={c} format={format} />
          ) : (
            <p className="text-ink-soft">{c.noHistory}</p>
          )}
        </Section>
      </div>
    </div>
  )
}

export function OperationsPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = operationsCopy(locale)
  const format = operationsFormat(locale, c)
  const { check, failed, reload } = useHealth(request)
  const well = check?.state === 'ANSWERED' && !check.health.active.length
  return (
    <div className="space-y-4">
      <PageHeader
        title={c.title}
        action={
          // A warning has its own button for this.
          well && (
            <Button kind="soft" icon="repeat" onClick={reload}>
              {c.refresh}
            </Button>
          )
        }
      />
      {failed ? (
        <LoadFailed message={c.failed} retry={c.retry} onRetry={reload} />
      ) : check ? (
        <HealthBanner check={check} onCheck={reload} c={c} format={format} />
      ) : (
        <Loading label={c.loading} />
      )}
      {check?.state === 'ANSWERED' && (
        <Details
          health={check.health}
          networkMs={check.networkMs}
          request={request}
          c={c}
          format={format}
        />
      )}
    </div>
  )
}
