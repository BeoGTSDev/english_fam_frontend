import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react'
import { useCommand } from '../hooks/useCommand'
import { Icon } from './Icon'
import { Row } from './List'
import { Alert, Button } from './ui'

interface Words {
  edit: string
  add: string
  cancel: string
  save: string
  working: string
  empty: string
  saved: string
}
interface Rows {
  words: Words
  /** The label of the row that is being changed. */
  open: string
  done: { label: string; text: string } | null
  show: (open: string, done?: Rows['done']) => void
}
const RowsContext = createContext<Rows | null>(null)

/** Rows inside are changed in place, one at a time. */
export function EditRows({
  words,
  children,
}: {
  words: Words
  children: ReactNode
}) {
  const [state, setState] = useState<Pick<Rows, 'open' | 'done'>>({
    open: '',
    done: null,
  })
  return (
    <RowsContext
      value={{
        words,
        ...state,
        show: (open, done = null) => setState({ open, done }),
      }}
    >
      {children}
    </RowsContext>
  )
}

/** For an own question among the rows, while which the others rest. */
export const useOpenRow = () => useContext(RowsContext)!

/** A small button at the end of a row; it rests while a row is changed. */
export function RowAction({
  disabled,
  ...button
}: ComponentProps<typeof Button>) {
  const { open } = useOpenRow()
  return <Button kind="soft" disabled={disabled || Boolean(open)} {...button} />
}

/**
 * A detail with its value. Pressing the row opens its form right there, or,
 * when changing it is more than a new value, the button named by `action`.
 */
export function EditRow({
  label,
  value,
  action,
  changing = label,
  children,
}: {
  label: string
  /** The label while the form is open. */
  changing?: string
  /** Null shows that it is not filled in. Without it, the row is one button. */
  value?: ReactNode
  action?: string
  children: (close: (saved?: string) => void) => ReactNode
}) {
  const { words, open, done, show } = useOpenRow()
  const isOpen = open === label
  const wasOpen = useRef(false)
  const form = useRef<HTMLLIElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (isOpen) {
      const find = (what: string) =>
        form.current?.querySelector<HTMLElement>(what)
      ;(find('input:checked') ?? find('input, button'))?.focus()
    } else if (wasOpen.current) button.current?.focus()
    wasOpen.current = isOpen
  }, [isOpen])
  const start = () => show(label)
  const name = `${action ?? (value === null ? words.add : words.edit)}: ${label}`
  const saved = done?.label === label && (
    <span
      role="status"
      className="flex items-center gap-1 text-sm font-medium text-success"
    >
      <Icon name="check" className="size-4" />
      {done.text}
    </span>
  )
  if (isOpen)
    return (
      <li ref={form} className="space-y-3 px-[var(--row-x,1rem)] pt-2.5 pb-4">
        <p className="text-sm text-ink-soft">{changing}</p>
        {children((message) =>
          show('', message ? { label, text: message } : null),
        )}
      </li>
    )
  if (value === undefined)
    return (
      <li className="flex min-h-14 items-center gap-3 px-[var(--row-x,1rem)] py-2.5">
        <RowAction ref={button} icon="plus" onClick={start}>
          {label}
        </RowAction>
        {saved}
      </li>
    )
  return (
    <Row
      detail
      title={label}
      note={
        <span className="flex flex-wrap items-center gap-x-3">
          {value ?? <span className="text-ink-soft">{words.empty}</span>}
          {saved}
        </span>
      }
      {...(action
        ? {
            end: (
              <RowAction ref={button} aria-label={name} onClick={start}>
                {action}
              </RowAction>
            ),
          }
        : {
            ref: button,
            label: name,
            disabled: Boolean(open),
            onClick: start,
          })}
    />
  )
}

/** The form of one row: its fields, what went wrong, save and cancel. */
export function RowForm({
  busy,
  error,
  ready = true,
  onSubmit,
  other,
  children,
}: {
  busy: boolean
  error: string
  ready?: boolean
  onSubmit: () => void
  /** Something else that can be done here, apart from save and cancel. */
  other?: ReactNode
  children: ReactNode
}) {
  const { words, show } = useOpenRow()
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      {children}
      {error && <Alert tone="danger">{error}</Alert>}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={busy || !ready}>
          {busy ? words.working : words.save}
        </Button>
        <Button kind="secondary" disabled={busy} onClick={() => show('')}>
          {words.cancel}
        </Button>
        {other && <span className="ml-auto">{other}</span>}
      </div>
    </form>
  )
}

interface FieldRowProps<T> {
  label: string
  value: ReactNode
  start: T
  /** Says what is still wrong, or nothing. */
  check?: (value: T) => string
  save: (value: T, key: string) => Promise<unknown>
  messageFor: (error: unknown) => string
  children: (value: T, onChange: (value: T) => void) => ReactNode
}

/** An EditRow for one value. */
export function FieldRow<T>({ label, value, ...form }: FieldRowProps<T>) {
  return (
    <EditRow label={label} value={value}>
      {(close) => <FieldForm {...form} onSaved={close} />}
    </EditRow>
  )
}

function FieldForm<T>({
  start,
  check,
  save,
  messageFor,
  onSaved,
  children,
}: Omit<FieldRowProps<T>, 'label' | 'value'> & {
  onSaved: (text?: string) => void
}) {
  const { words } = useContext(RowsContext)!
  const command = useCommand(messageFor)
  const [value, setValue] = useState(start)
  const [problem, setProblem] = useState('')
  const submit = async () => {
    const wrong = check?.(value) ?? ''
    setProblem(wrong)
    if (wrong) return
    if (value === start) return onSaved()
    if (await command.run('save', value, (key) => save(value, key), ''))
      onSaved(words.saved)
  }
  return (
    <RowForm
      busy={command.busy}
      error={problem || command.error}
      onSubmit={() => void submit()}
    >
      {children(value, setValue)}
    </RowForm>
  )
}
