import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { languageOf } from '../i18n/language'
import { Meter } from '../ui/Meter'
import { Alert, Button } from '../ui/ui'
import {
  approvalKinds,
  createApprovalQueue,
  type ApprovalKind,
} from './approval-queue'
import {
  ApprovalContext,
  useApprovalQueue,
  useApprovals,
} from './use-approvals'

const copy = {
  en: {
    region: 'Approval progress',
    running: 'Approving',
    done: 'Approved',
    name: {
      question: 'questions',
      lesson: 'lessons',
      task: 'writing tasks',
      word: 'words',
      story: 'stories',
    },
    failed: (n: number, name: string) =>
      `Not approved yet: ${n} ${name}. The rest is saved.`,
    retry: (n: number) => `Try these ${n} again`,
    close: 'Close',
  },
  vi: {
    region: 'Tiến độ duyệt',
    running: 'Đang duyệt',
    done: 'Đã duyệt',
    name: {
      question: 'câu hỏi',
      lesson: 'bài học',
      task: 'đề viết',
      word: 'từ vựng',
      story: 'truyện',
    },
    failed: (n: number, name: string) =>
      `Còn ${n} ${name} chưa duyệt được. Phần còn lại đã lưu.`,
    retry: (n: number) => `Duyệt lại ${n} mục này`,
    close: 'Đóng',
  },
}
type Copy = (typeof copy)['en']
const closesAfter = 8000

function Progress({ kind, c }: { kind: ApprovalKind; c: Copy }) {
  const queue = useApprovalQueue()
  const state = useSyncExternalStore(queue.subscribe, () => queue.read(kind))
  const { total, finished, failed, running, quiet } = state
  const complete = !running && failed === 0 && total > 0
  useEffect(() => {
    if (!complete) return
    const timer = setTimeout(() => queue.dismiss(kind), closesAfter)
    return () => clearTimeout(timer)
  }, [complete, kind, queue])
  if (failed === 0 && (quiet || total === 0)) return null
  // Rounded down: 100 % means that everything is approved.
  const percent = total ? Math.floor((finished / total) * 100) : 0
  const name = c.name[kind]
  return (
    <div className="space-y-3 rounded-xl border border-line bg-surface p-4 shadow-panel">
      <Meter
        label={`${running ? c.running : c.done} ${name}`}
        value={finished}
        max={total}
        text={`${finished}/${total} · ${percent}%`}
      />
      {!running && failed > 0 && (
        <>
          <p role="alert" className="text-sm">
            {c.failed(failed, name)}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => queue.retry(kind)}>{c.retry(failed)}</Button>
            <Button kind="secondary" onClick={() => queue.dismiss(kind)}>
              {c.close}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

/** For an open dialog, which covers the progress. */
export function ApprovalProblem({
  kind,
  locale,
}: {
  kind: ApprovalKind
  locale: string
}) {
  const c = copy[languageOf(locale)]
  const { failed } = useApprovals(kind)
  return failed ? (
    <Alert tone="danger">{c.failed(failed, c.name[kind])}</Alert>
  ) : null
}

/** Lives above the pages, so approving goes on while other pages are open. */
export function ApprovalProvider({
  locale,
  children,
}: {
  locale: string
  children: ReactNode
}) {
  const c = copy[languageOf(locale)]
  const [queue] = useState(() => createApprovalQueue())
  useEffect(() => {
    const running = () => approvalKinds.some((kind) => queue.read(kind).running)
    const ask = (event: BeforeUnloadEvent) => {
      if (running()) event.preventDefault()
    }
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [queue])
  return (
    <ApprovalContext value={queue}>
      {children}
      <section
        aria-label={c.region}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-md space-y-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] *:pointer-events-auto"
      >
        {approvalKinds.map((kind) => (
          <Progress key={kind} kind={kind} c={c} />
        ))}
      </section>
    </ApprovalContext>
  )
}
