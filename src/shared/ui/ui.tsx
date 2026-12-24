import type { ButtonHTMLAttributes, ReactNode } from 'react'
import logo from '../assets/englishfam-logo.png'
import { Icon, type IconName } from './Icon'

export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
const buttons = {
  primary: 'bg-action text-on-action hover:bg-action-hover',
  secondary: 'border border-line bg-surface text-ink hover:bg-canvas',
  ghost: 'text-ink-soft hover:bg-hover hover:text-ink',
  danger: 'border border-danger bg-surface text-danger hover:bg-danger-soft',
}
export type ButtonKind = keyof typeof buttons

export function Button({
  kind = 'primary',
  icon,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  kind?: ButtonKind
  icon?: IconName
}) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${buttons[kind]} ${focusRing} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  )
}

// At least 16px: Safari on iPhone zooms the page in for smaller text.
export const fieldClass = `mt-1.5 block min-h-11 w-full rounded-xl border border-line bg-surface px-3 py-2 text-base font-normal text-ink ${focusRing}`

export function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      {children}
    </label>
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
  children,
}: {
  tone?: Tone
  children: ReactNode
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-medium whitespace-nowrap ${tones[tone]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  )
}

export function Avatar({ name }: { name: string }) {
  const initial = [...name.trim()][0]?.toUpperCase() ?? '?'
  return (
    <span
      aria-hidden="true"
      className="grid size-11 shrink-0 place-items-center rounded-full bg-linear-to-br from-action to-focus font-semibold text-on-action"
    >
      {initial}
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
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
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

export function Brand() {
  const image = `url(${logo}) center / contain no-repeat`
  return (
    <span className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="size-8 bg-action"
        style={{ mask: image, WebkitMask: image }}
      />
      <span className="text-lg font-bold tracking-tight">EnglishFam</span>
    </span>
  )
}
