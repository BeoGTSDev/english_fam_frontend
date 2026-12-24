import type { ReactNode } from 'react'
import { useNow } from '../hooks/useNow'

/** The family's own time, wherever the page is opened. */
const timeZone = 'Asia/Ho_Chi_Minh'

function Clock({ locale }: { locale: string }) {
  const now = useNow()
  const show = (options: Intl.DateTimeFormatOptions) =>
    now.toLocaleString(locale, { timeZone, ...options })
  return (
    <time dateTime={now.toISOString()} className="shrink-0 text-right">
      <span className="block text-xl font-bold tabular-nums sm:text-3xl">
        {show({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}
      </span>
      <span className="block text-sm sm:text-base">
        {show({
          weekday: 'long',
          day: 'numeric',
          month: 'numeric',
          year: 'numeric',
        })}
      </span>
    </time>
  )
}

/** The greeting repeats the sign-in page's waves, so the app feels like one place. */
export function Welcome({
  hello,
  name,
  locale,
  children,
}: {
  hello: string
  name: string
  locale: string
  children?: ReactNode
}) {
  return (
    <div className="relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-hero-from to-hero-to px-5 pt-5 pb-12 text-white sm:px-8 sm:pt-7 sm:pb-14">
      <div className="flex items-start justify-between gap-4">
        <h2 className="min-w-0 text-xl font-bold tracking-tight break-words sm:text-3xl">
          {hello}, <span className="inline-block">{name}!</span>
        </h2>
        <Clock locale={locale} />
      </div>
      {children && <p className="mt-1 max-w-xl">{children}</p>}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 -z-10 h-10 w-full"
      >
        <path
          className="fill-wave-one"
          fillOpacity="0.35"
          d="M0 50c176-40 282 30 461-7 191-40 317 41 495 3 186-40 309 31 484-4v78H0Z"
        />
        <path
          className="fill-wave-two"
          fillOpacity="0.5"
          d="M0 86c169-32 294 24 462-8 174-33 306 30 482 0 177-30 320 25 496-6v48H0Z"
        />
      </svg>
    </div>
  )
}
