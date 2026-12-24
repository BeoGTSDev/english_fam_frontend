import { useEffect, useRef, useState } from 'react'
import { Confirm } from '../../../shared/ui/Confirm'
import { Alert, Button, focusRing } from '../../../shared/ui/ui'
import { countWords } from '../count-words'
import type { WritingCopy } from '../writing.copy'
import type { TaskDetail } from '../writing.types'

const pause = 2500

/** Saves by itself while the student writes, so nothing gets lost. */
export function WritingEditor({
  detail,
  start,
  save,
  onSubmitted,
  c,
}: {
  detail: TaskDetail
  start: string
  save: (body: string, submit: boolean) => Promise<TaskDetail>
  onSubmitted: (detail: TaskDetail) => void
  c: WritingCopy
}) {
  const s = c.student
  const [body, setBody] = useState(start)
  const [state, setState] = useState<'' | 'saving' | 'saved' | 'unsaved'>('')
  const [asking, setAsking] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const words = countWords(body)
  const enough = words >= detail.task.minWords

  // One request at a time: an older text must never arrive after a newer one.
  const last = useRef<Promise<unknown>>(Promise.resolve())
  const saved = useRef(start)
  const send = (text: string, submit: boolean) => {
    const next = last.current.then(() => save(text, submit))
    last.current = next.catch(() => undefined)
    return next
  }
  const keep = (text: string) => {
    if (!text.trim() || text === saved.current) return
    saved.current = text
    setState('saving')
    send(text, false).then(
      () => setState('saved'),
      () => {
        saved.current = ''
        setState('unsaved')
      },
    )
  }
  const latest = useRef({ body, keep })
  useEffect(() => {
    latest.current = { body, keep }
  })
  useEffect(() => {
    const timer = setTimeout(() => latest.current.keep(body), pause)
    return () => clearTimeout(timer)
  }, [body])
  // Leaving the page keeps the last words as well.
  useEffect(() => () => latest.current.keep(latest.current.body), [])

  const submit = async () => {
    setSending(true)
    setError('')
    try {
      const result = await send(body, true)
      saved.current = body
      onSubmitted(result)
    } catch {
      setError(s.notSent)
      setSending(false)
      setAsking(false)
    }
  }
  return (
    <div className="space-y-3">
      <label htmlFor="writing" className="block font-semibold">
        {s.label}
      </label>
      <textarea
        id="writing"
        lang="en"
        maxLength={6000}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        disabled={sending}
        value={body}
        onChange={({ target }) => {
          setBody(target.value)
          setState('')
          setAsking(false)
        }}
        className={`block field-sizing-content min-h-64 w-full resize-none rounded-xl border-2 border-line bg-surface p-4 text-lg leading-relaxed ${focusRing}`}
      />
      <div className="flex min-h-6 items-center justify-between gap-3 text-sm text-ink-soft">
        <span className={enough ? 'font-semibold text-success' : ''}>
          {s.count(words)} ·{' '}
          {c.need(detail.task.minWords, detail.task.maxWords)}
        </span>
        <span role="status">
          {(state === 'saving' || state === 'saved') && s[state]}
        </span>
      </div>
      {state === 'unsaved' && (
        <Alert tone="danger">
          {s.unsaved}{' '}
          <button
            type="button"
            className={`rounded underline ${focusRing}`}
            onClick={() => keep(body)}
          >
            {c.retry}
          </button>
        </Alert>
      )}
      {error && <Alert tone="danger">{error}</Alert>}
      {asking ? (
        <Confirm
          question={s.confirm}
          yes={s.yes}
          no={c.cancel}
          busy={sending}
          onCancel={() => setAsking(false)}
          onConfirm={() => void submit()}
        />
      ) : (
        <Button
          className="w-full sm:w-auto"
          disabled={!enough}
          onClick={() => setAsking(true)}
        >
          {s.submit}
        </Button>
      )}
    </div>
  )
}
