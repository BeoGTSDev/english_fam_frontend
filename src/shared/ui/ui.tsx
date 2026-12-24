import { useState, type ComponentProps, type ReactNode } from 'react'
import logo from '../assets/englishfam-logo.png'
import { languageOf } from '../i18n/language'
import { Icon, type IconName } from './Icon'

export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
/** For what reaches the edge of the screen. */
export const insetRing =
  'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus'
const buttons = {
  primary: 'px-4 bg-action text-on-action hover:bg-action-hover',
  secondary: 'px-4 border border-line bg-surface text-ink hover:bg-canvas',
  ghost: 'px-4 text-ink-soft hover:bg-hover hover:text-ink',
  link: 'px-2 text-action hover:bg-hover hover:text-action-hover',
  linkDanger: 'px-2 text-danger hover:bg-danger-soft',
  danger:
    'px-4 border border-danger bg-surface text-danger hover:bg-danger-soft',
  /** The last step of something that cannot be missed. */
  dangerFinal: 'px-4 bg-danger text-on-action hover:opacity-90',
}
export type ButtonKind = keyof typeof buttons

export function Button({
  kind = 'primary',
  icon,
  className = '',
  children,
  type = 'button',
  ...rest
}: ComponentProps<'button'> & {
  kind?: ButtonKind
  icon?: IconName
}) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl py-2 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${buttons[kind]} ${kind.startsWith('link') ? insetRing : focusRing} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  )
}

// At least 16px: Safari on iPhone zooms the page in for smaller text.
export const fieldClass = `mt-1.5 block min-h-11 w-full rounded-xl border border-line bg-surface px-3 py-2 text-base font-normal text-ink user-invalid:border-danger ${focusRing}`

const wrong = {
  en: {
    empty: 'Please fill this in.',
    short: (length: number) => `At least ${length} characters.`,
    other: 'This does not look right.',
  },
  vi: {
    empty: 'Hãy điền ô này.',
    short: (length: number) => `Cần ít nhất ${length} ký tự.`,
    other: 'Ô này chưa đúng.',
  },
}

/** A label with its input. It explains a wrong value itself, under the input. */
export function Field({
  label,
  hint,
  hideLabel = false,
  children,
}: {
  label: ReactNode
  hint?: ReactNode
  /** The label is then only read by screen readers. */
  hideLabel?: boolean
  children: ReactNode
}) {
  const [problem, setProblem] = useState('')
  return (
    <div
      className="text-sm"
      onInvalidCapture={(event) => {
        // The browser's own bubble is in its own language and look.
        event.preventDefault()
        const input = event.target as HTMLInputElement
        const c =
          wrong[languageOf(input.closest<HTMLElement>('[lang]')?.lang ?? '')]
        setProblem(
          input.validity.valueMissing || input.validity.patternMismatch
            ? c.empty
            : input.validity.tooShort
              ? c.short(input.minLength)
              : c.other,
        )
        const first = [...(input.form?.elements ?? [])].find(
          (item) => !(item as HTMLInputElement).validity?.valid,
        )
        if (first === input) input.focus()
      }}
      onChange={() => setProblem('')}
    >
      <label className="block font-semibold">
        <span className={hideLabel ? 'sr-only' : ''}>{label}</span>
        {children}
      </label>
      {problem && (
        <p role="alert" className="mt-1.5 font-medium text-danger">
          {problem}
        </p>
      )}
      {hint && <p className="mt-1.5 text-ink-soft">{hint}</p>}
    </div>
  )
}

export function Card({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={`rounded-2xl border border-line-soft bg-surface p-5 shadow-card sm:p-6 ${className}`}
    >
      {children}
    </div>
  )
}

const tones = {
  neutral: 'bg-hover text-ink-soft',
  info: 'bg-brand-subtle text-action-hover',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
}
export type Tone = keyof typeof tones

export function Badge({
  tone = 'neutral',
  plain = false,
  children,
}: {
  tone?: Tone
  /** Only the dot and the text, as the value of a row. */
  plain?: boolean
  children: ReactNode
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 font-medium whitespace-nowrap ${plain ? '' : 'rounded-full px-2.5 py-0.5 text-sm'} ${plain ? tones[tone].split(' ')[1] : tones[tone]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  )
}

/** It comes last in Vietnamese; a family shares the first word. */
export const givenName = (name: string) => name.trim().split(/\s+/).at(-1) ?? ''

export function Avatar({
  name,
  large = false,
}: {
  name: string
  large?: boolean
}) {
  const initial = [...givenName(name)][0]?.toUpperCase()
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-action font-semibold text-on-action ${large ? 'size-20 text-3xl' : 'size-11'}`}
    >
      {initial ?? '?'}
    </span>
  )
}

export function PageHeader({
  title,
  intro,
  action,
}: {
  title: string
  intro?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="max-w-2xl">
        <h2 className="text-xl font-bold tracking-tight sm:text-3xl">
          {title}
        </h2>
        {intro && <p className="mt-2 text-ink-soft">{intro}</p>}
      </div>
      {action}
    </div>
  )
}

export function Alert({
  tone,
  children,
}: {
  tone: 'success' | 'danger'
  children: ReactNode
}) {
  return (
    <p
      role={tone === 'danger' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl border bg-surface p-4 font-medium shadow-card ${
        tone === 'danger'
          ? 'border-danger text-danger'
          : 'border-success text-success'
      }`}
    >
      <Icon
        name={tone === 'danger' ? 'alert' : 'check'}
        className="mt-0.5 size-5"
      />
      <span>{children}</span>
    </p>
  )
}

export function EmptyState({
  icon,
  title,
  children,
}: {
  icon: IconName
  title: string
  children?: ReactNode
}) {
  return (
    <Card className="text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-brand-subtle text-action">
        <Icon name={icon} className="size-6" />
      </span>
      <p className="mt-3 font-semibold">{title}</p>
      {children && <div className="mt-1 text-ink-soft">{children}</div>}
    </Card>
  )
}

/** Keeps the shape of a list while it loads. */
export function Loading({ label }: { label: string }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="space-y-3 motion-safe:animate-pulse">
        {[1, 2, 3].map((row) => (
          <div key={row} className="h-20 rounded-2xl bg-track" />
        ))}
      </div>
    </div>
  )
}

export function LoadFailed({
  message,
  retry,
  onRetry,
}: {
  message: string
  retry: string
  onRetry: () => void
}) {
  return (
    <div className="space-y-3">
      <Alert tone="danger">{message}</Alert>
      <Button kind="secondary" onClick={onRetry}>
        {retry}
      </Button>
    </div>
  )
}

/** With an address, the logo and the name lead there. */
export function Brand({ href }: { href?: string }) {
  const Tag = href ? 'a' : 'span'
  const image = `url(${logo}) center / contain no-repeat`
  return (
    <Tag
      href={href}
      className={`flex w-fit items-center gap-2.5 rounded-lg ${focusRing}`}
    >
      <span
        aria-hidden="true"
        className="size-8 bg-action"
        style={{ mask: image, WebkitMask: image }}
      />
      <span className="text-lg font-bold tracking-tight">EnglishFam</span>
    </Tag>
  )
}
