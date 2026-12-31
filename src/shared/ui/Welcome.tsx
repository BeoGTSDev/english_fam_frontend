import type { ReactNode } from 'react'
import { useNow } from '../hooks/useNow'
import { familyTimeZone as timeZone } from '../i18n/language'
import { People } from '../people/People'

function Clock({ locale }: { locale: string }) {
  const now = useNow()
  const show = (options: Intl.DateTimeFormatOptions) =>
    now.toLocaleString(locale, { timeZone, ...options })
  return (
    <time dateTime={now.toISOString()} className="shrink-0 text-right">
      <span className="block text-lg font-medium tabular-nums sm:text-xl">
        {show({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}
      </span>
      <span className="block text-sm">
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

const family = [
  ['be', 'cheer'],
  ['an', 'wave'],
  ['chi', 'stand'],
  ['me', 'wave'],
] as const

/** The street of the public page, under the sky of the hour. */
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
    <div className="sky rounded-3xl border border-line-soft px-5 pt-4 pb-24 sm:px-8 sm:pt-5">
      <div className="flex items-start justify-between gap-4">
        <h2 className="min-w-0 text-xl font-bold break-words sm:text-3xl">
          {hello}, <span className="inline-block">{name}!</span>
        </h2>
        <Clock locale={locale} />
      </div>
      {children && <p className="mt-1 max-w-xl">{children}</p>}
      <div className="roofs" />
      <div className="roofs n" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-4 bg-(--yard)" />
      <div className="tet-branch bottom-3 left-0 w-34 sm:w-44" />
      <div className="max-sm:hidden">
        <div className="tet-lanterns top-0 left-1/2 h-28" />
      </div>
      <People
        who={family}
        className="absolute right-4 bottom-1.5 h-18 sm:right-8"
      />
    </div>
  )
}
