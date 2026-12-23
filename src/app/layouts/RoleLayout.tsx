import { useEffect, useRef } from 'react'
import type {
  AppLanguage,
  AppRole,
  AppRouteDefinition,
  RouteContext,
} from '../routes/route.types'
import { resolveRoute, routesFor } from '../routes/routes'
import { useHashPath } from '../routes/useHashPath'

const copy = {
  en: { menu: 'Main menu', skip: 'Skip to content', signOut: 'Sign out' },
  vi: { menu: 'Menu chính', skip: 'Đến nội dung', signOut: 'Đăng xuất' },
}
const focus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E7490]'

const grouped = (items: readonly AppRouteDefinition[], language: AppLanguage) =>
  items.reduce<{ name: string; items: AppRouteDefinition[] }[]>(
    (groups, item) => {
      const name = item.group?.[language] ?? ''
      const last = groups.at(-1)
      if (last?.name === name) last.items.push(item)
      else groups.push({ name, items: [item] })
      return groups
    },
    [],
  )

export function RoleLayout({
  role,
  displayName,
  locale,
  request,
  onSignOut,
}: {
  role: AppRole
  displayName: string
  locale: string
  request: RouteContext['request']
  onSignOut: () => void
}) {
  const language: AppLanguage = locale.startsWith('vi') ? 'vi' : 'en'
  const c = copy[language]
  const route = resolveRoute(role, useHashPath())
  const main = useRef<HTMLElement>(null)
  const shown = useRef(route.path)
  useEffect(() => {
    if (shown.current === route.path) return
    shown.current = route.path
    main.current?.focus()
  }, [route.path])

  return (
    <div lang={language}>
      <button
        type="button"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-xl focus:bg-white focus:p-3"
        onClick={() => main.current?.focus()}
      >
        {c.skip}
      </button>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-8">
        <h1 className="text-xl font-semibold">EnglishFam</h1>
        <div className="flex flex-wrap items-center gap-3">
          <p>
            {language === 'vi'
              ? `Đang đăng nhập: ${displayName}.`
              : `Signed in as ${displayName}.`}
          </p>
          <button
            type="button"
            className={`min-h-11 rounded-xl border border-slate-300 px-4 py-2 ${focus}`}
            onClick={onSignOut}
          >
            {c.signOut}
          </button>
        </div>
      </header>
      <div className="mx-auto max-w-7xl gap-8 p-4 sm:p-8 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-label={c.menu} className="mb-6 space-y-4">
          {grouped(routesFor(role), language).map((group) => (
            <div key={group.name}>
              {group.name && (
                <p className="mb-1 px-3 text-sm font-medium text-slate-600">
                  {group.name}
                </p>
              )}
              <ul className="flex flex-wrap gap-1 lg:block lg:space-y-1">
                {group.items.map((item) => (
                  <li key={item.path}>
                    <a
                      href={`#${item.path}`}
                      aria-current={item === route ? 'page' : undefined}
                      className={`flex min-h-11 items-center rounded-xl border-l-4 px-3 py-2 ${focus} ${
                        item === route
                          ? 'border-[#0B5CFF] bg-[#EFF6FF] font-semibold text-[#175CD3]'
                          : 'border-transparent hover:bg-slate-100'
                      }`}
                    >
                      {item.label[language]}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <main
          ref={main}
          tabIndex={-1}
          aria-label={route.label[language]}
          className="min-w-0 outline-none"
        >
          {route.render({ request, locale, language })}
        </main>
      </div>
    </div>
  )
}
