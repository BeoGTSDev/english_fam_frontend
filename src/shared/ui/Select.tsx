import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react'
import { plainText } from '../i18n/plain-text'
import { Icon } from './Icon'
import { focusRing } from './ui'

export interface SelectOption<T extends string> {
  value: T
  text: string
}

/** The open list under a field; the field itself keeps the focus. */
export function OptionList({
  ref,
  id,
  options,
  active,
  chosen = -1,
  above = false,
  footer,
  onActive,
  onPick,
}: {
  ref?: Ref<HTMLUListElement>
  /** Of the field, whose label has the id `<id>-label`. */
  id: string
  options: readonly ReactNode[]
  active: number
  chosen?: number
  above?: boolean
  footer?: ReactNode
  onActive: (index: number) => void
  onPick: (index: number) => void
}) {
  return (
    <div
      className={`absolute inset-x-0 z-20 rounded-xl border border-line-soft bg-surface text-base font-normal shadow-panel ${above ? 'bottom-full mb-1' : 'top-full mt-1'}`}
    >
      <ul
        ref={ref}
        id={`${id}-list`}
        role="listbox"
        aria-labelledby={`${id}-label`}
        className="max-h-68 overflow-y-auto overscroll-contain p-1.5 empty:hidden [scrollbar-width:thin]"
      >
        {options.map((option, index) => (
          <li
            key={index}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === chosen}
            className={`flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 ${
              index === active ? 'bg-hover' : ''
            } ${index === chosen ? 'font-semibold text-action-hover' : 'text-ink'}`}
            onPointerMove={() => onActive(index)}
            onClick={() => onPick(index)}
          >
            <span className="min-w-0 break-words">{option}</span>
            {index === chosen && (
              <Icon name="check" className="size-4 shrink-0" />
            )}
          </li>
        ))}
      </ul>
      {footer}
    </div>
  )
}

/** A dropdown in the app's own style, for touch, mouse and keyboard. */
export function Select<T extends string>({
  label,
  options,
  value,
  onChange,
  placeholder = '',
  disabled = false,
  firstFocus = false,
  hideLabel = false,
}: {
  label: string
  options: readonly SelectOption<T>[]
  value: T | ''
  onChange: (value: T) => void
  placeholder?: string
  disabled?: boolean
  /** Takes focus when the dialog around it opens. */
  firstFocus?: boolean
  /** The label is then only read by screen readers. */
  hideLabel?: boolean
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [above, setAbove] = useState(false)
  const [active, setActive] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const typed = useRef({ text: '', at: 0 })
  const chosen = options.findIndex((option) => option.value === value)

  useEffect(() => {
    if (!open) return
    const outside = (event: Event) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])
  useEffect(() => {
    if (open)
      list.current?.children[active]?.scrollIntoView?.({ block: 'nearest' })
  }, [open, active])

  const show = () => {
    if (!options.length) return
    const place = box.current!.getBoundingClientRect()
    setAbove(place.bottom + 288 > window.innerHeight && place.top > 288)
    setActive(Math.max(chosen, 0))
    setOpen(true)
  }
  const pick = (index: number) => {
    const option = options[index]
    setOpen(false)
    if (option && option.value !== value) onChange(option.value)
  }
  /** Typing the first letters moves to the matching option. */
  const jump = (key: string) => {
    const now = Date.now()
    typed.current = {
      text: (now - typed.current.at < 700 ? typed.current.text : '') + key,
      at: now,
    }
    const wanted = plainText(typed.current.text)
    const index = options.findIndex((option) =>
      plainText(option.text)
        .split(' ')
        .some((_, word, words) =>
          words.slice(word).join(' ').startsWith(wanted),
        ),
    )
    if (index >= 0) setActive(index)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const last = options.length - 1
    const moves: Record<string, () => void> = {
      ArrowDown: () => setActive(Math.min(active + 1, last)),
      ArrowUp: () => setActive(Math.max(active - 1, 0)),
      Home: () => setActive(0),
      End: () => setActive(last),
      Enter: () => pick(active),
      ' ': () => pick(active),
    }
    if (event.key === 'Tab') setOpen(false)
    else if (event.key === 'Escape' && open) {
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
    } else if (open && moves[event.key]) {
      event.preventDefault()
      moves[event.key]!()
    } else if (!open && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault()
      show()
    } else if (event.key.length === 1 && event.key !== ' ') {
      if (!open) show()
      jump(event.key)
    }
  }
  return (
    <div className="text-sm font-semibold">
      <span id={`${id}-label`} className={hideLabel ? 'sr-only' : ''}>
        {label}
      </span>
      <div ref={box} className={`relative ${hideLabel ? '' : 'mt-1.5'}`}>
        <button
          type="button"
          role="combobox"
          aria-labelledby={`${id}-label ${id}-value`}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? `${id}-list` : undefined}
          aria-activedescendant={open ? `${id}-${active}` : undefined}
          data-first-focus={firstFocus || undefined}
          disabled={disabled}
          className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border bg-surface px-3 py-2 text-left text-base font-normal disabled:opacity-50 ${open ? 'border-action' : 'border-line'} ${focusRing}`}
          onClick={() => (open ? setOpen(false) : show())}
          onKeyDown={onKeyDown}
        >
          <span
            id={`${id}-value`}
            className={`min-w-0 break-words ${value ? 'text-ink' : 'text-ink-soft'}`}
          >
            {(value && options[chosen]?.text) || placeholder}
          </span>
          <Icon
            name="down"
            className={`size-4 shrink-0 text-ink-soft transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </button>
        {open && (
          <OptionList
            ref={list}
            id={id}
            above={above}
            active={active}
            chosen={chosen}
            onActive={setActive}
            onPick={pick}
            options={options.map((option) => option.text)}
          />
        )}
      </div>
    </div>
  )
}
