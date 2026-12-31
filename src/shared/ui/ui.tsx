import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from 'react'
import logo from '../assets/englishfam-logo.png'
import { languageOf } from '../i18n/language'
import { People } from '../people/People'
import { Icon, type IconName } from './Icon'
import { motionAllowed } from './motion'

export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
/** For what reaches the edge of the screen. */
export const insetRing =
  'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus'
const large = 'min-h-11 rounded-xl px-4 py-2'
/** Looks small beside a text, but is as easy to press as the others. */
const small =
  'relative min-h-9 rounded-full px-3.5 text-sm whitespace-nowrap after:absolute after:inset-x-0 after:-inset-y-1'
const buttons = {
  // It stays readable while something is still missing.
  primary: `${large} bg-go text-on-go hover:brightness-110 disabled:bg-track disabled:text-ink-soft`,
  secondary: `${large} border border-line bg-surface text-ink hover:bg-hover disabled:opacity-50`,
  /** Where one starts by listening or speaking. */
  tinted: `${large} bg-action/12 text-action-hover hover:bg-action/20 disabled:opacity-50`,
  danger: `${large} border border-danger bg-surface text-danger hover:bg-danger-soft disabled:opacity-50`,
  /** The last step of something that cannot be missed. */
  dangerFinal: `${large} bg-danger text-on-action hover:opacity-90 disabled:opacity-50`,
  soft: `${small} bg-brand-subtle text-action-hover hover:bg-action/20 disabled:opacity-50`,
  softDanger: `${small} bg-danger-soft text-danger hover:bg-danger/20 disabled:opacity-50`,
}
export type ButtonKind = keyof typeof buttons

/** For a link that should look like a button. */
export const buttonClass = (kind: ButtonKind = 'primary') =>
  `inline-flex shrink-0 items-center justify-center gap-2 font-semibold transition active:scale-[0.97] motion-reduce:transform-none disabled:pointer-events-none ${buttons[kind]} ${focusRing}`

export function Button({
  kind,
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
      className={`${buttonClass(kind)} ${className}`}
      {...rest}
    >
      {icon && (
        <Icon name={icon} className={kind === 'soft' ? 'size-4' : 'size-5'} />
      )}
      {children}
    </button>
  )
}

// At least 16px: Safari on iPhone zooms the page in for smaller text.
export const fieldClass = `mt-1.5 block min-h-11 w-full rounded-xl border border-line bg-surface px-3 py-2 text-base font-normal text-ink user-invalid:border-danger user-invalid:outline-danger ${focusRing}`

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
  const wrongInput = useRef<HTMLInputElement>(null)
  // The page may have filled it in itself, such as an address from a name.
  useEffect(() => {
    if (problem && wrongInput.current?.validity.valid) setProblem('')
  })
  return (
    <div
      className="text-sm"
      onInvalidCapture={(event) => {
        // The browser's own bubble is in its own language and look.
        event.preventDefault()
        const input = event.target as HTMLInputElement
        wrongInput.current = input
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
      className={`rounded-2xl border border-line-soft bg-surface p-4 sm:p-5 ${className}`}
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
      {/* A plain fact gives no signal. */}
      {!(plain && tone === 'neutral') && (
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      )}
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
      className={`grid shrink-0 place-items-center rounded-full font-semibold ${large ? 'size-20 bg-action text-3xl text-on-action' : 'size-11 bg-brand-subtle text-action-hover'}`}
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
    <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2 [a+&]:min-h-0">
      <div className="max-w-2xl">
        <h2 className="text-3xl font-bold sm:text-4xl">{title}</h2>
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
      className={`flex items-start gap-3 rounded-xl p-4 font-medium ${
        tone === 'danger'
          ? 'bg-danger-soft text-danger'
          : 'bg-success-soft text-success'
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
  happy = false,
  title,
  children,
}: {
  /** Nothing is left because everything is done. */
  happy?: boolean
  title: string
  children?: ReactNode
}) {
  return (
    <Card className="text-center">
      <People
        who={[
          ['be', happy ? 'cheer' : 'wave'],
          ['an', happy ? 'cheer' : 'stand'],
        ]}
        className="h-24 justify-center"
      />
      <p className="mt-3 font-semibold">{title}</p>
      {children && <div className="mt-1 text-ink-soft">{children}</div>}
    </Card>
  )
}

/** What takes the place of the placeholder fades in; the rest stays. */
function useFadeIn(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const parent = ref.current?.parentElement
    const places = [parent, parent?.parentElement].flatMap(
      (place) => place ?? [],
    )
    return () => {
      if (!motionAllowed()) return
      const before = new Set(places.flatMap((place) => [...place.children]))
      queueMicrotask(() => {
        // The part around it may have gone with it.
        const place = places.find((each) => each.isConnected)
        for (const child of place?.children ?? [])
          if (!before.has(child) && !child.hasAttribute('data-loading'))
            child.animate({ opacity: [0, 1] }, 260)
      })
    }
  }, [ref])
}

const Bar = ({ className }: { className: string }) => (
  <div className={`rounded-full bg-track ${className}`} />
)
const Placeholder = ({ children }: { children: ReactNode }) => (
  <div className="relative isolate overflow-hidden rounded-2xl border border-line-soft bg-surface">
    {children}
    <div className="absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-shine to-transparent motion-safe:animate-shimmer" />
  </div>
)

/** Keeps the shape of the page while it loads, so that nothing jumps. */
export function Loading({
  label,
  shape = 'rows',
  heading,
}: {
  label: string
  /** With a face in each row, or after the card to start with. */
  shape?: 'rows' | 'people' | 'start'
  /** Stands between that card and the rows. */
  heading?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  useFadeIn(ref)
  return (
    <div ref={ref} role="status" data-loading>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="space-y-3">
        {shape === 'start' && (
          <Placeholder>
            <div className="p-5">
              <Bar className="h-4 w-1/2" />
              <Bar className="mt-3 h-3 w-1/3" />
              <Bar className="mt-4 h-11 rounded-xl! sm:w-32" />
            </div>
          </Placeholder>
        )}
        {heading && <p className="pt-3 text-lg font-semibold">{heading}</p>}
        <Placeholder>
          <div className="divide-y divide-line-soft">
            {['w-2/5', 'w-1/2', 'w-1/3'].map((width) => (
              <div
                key={width}
                className="flex items-center gap-3 px-4 py-4 sm:px-5"
              >
                {shape === 'people' && <Bar className="size-11 shrink-0" />}
                <div className="flex-1 space-y-2.5">
                  <Bar className={`h-3.5 ${width}`} />
                  <Bar className="h-3 w-3/4 opacity-60" />
                </div>
              </div>
            ))}
          </div>
        </Placeholder>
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

/** Above the title of a page that was opened from another one. */
export function BackLink({
  href,
  text,
  onClick,
}: {
  href: string
  text: string
  onClick?: () => void
}) {
  return (
    <a
      href={href}
      onClick={onClick}
      className={`-mt-2 -ml-1.5 flex min-h-11 w-fit items-center gap-1 rounded-xl pr-3 font-medium text-ink-soft hover:text-ink ${focusRing}`}
    >
      <Icon name="back" />
      {text}
    </a>
  )
}

/** Cut out of whatever color or picture lies in it. */
export function LogoShape({
  className,
  children,
}: {
  className: string
  children?: ReactNode
}) {
  const image = `url(${logo}) center / contain no-repeat`
  return (
    <span
      aria-hidden="true"
      className={className}
      style={{ mask: image, WebkitMask: image }}
    >
      {children}
    </span>
  )
}

/** With an address, the logo and the name lead there. */
export function Brand({ href }: { href?: string }) {
  const Tag = href ? 'a' : 'span'
  return (
    <Tag
      href={href}
      className={`flex w-fit items-center gap-2.5 rounded-lg ${focusRing}`}
    >
      <LogoShape className="size-8 bg-action" />
      <span className="display text-xl leading-none font-bold">
        The English Family
      </span>
    </Tag>
  )
}

/** The words beside it say what is being waited for. */
export const Spinner = ({ className = '' }: { className?: string }) => (
  <span
    aria-hidden="true"
    className={`size-5 shrink-0 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin ${className}`}
  />
)
