import { useEffect, useRef, useState } from 'react'
import { languageOf, type AppLanguage } from '../../shared/i18n/language'
import { Dialog } from '../../shared/ui/Dialog'
import { Icon } from '../../shared/ui/Icon'
import { Avatar, Brand, Button, focusRing } from '../../shared/ui/ui'
import type {
  AppRole,
  AppRouteDefinition,
  RouteContext,
} from '../routes/route.types'
import { resolveRoute, routesFor } from '../routes/routes'
import { useHashPath } from '../routes/useHashPath'

const copy = {
  en: {
    menu: 'Main menu',
    open: 'Open menu',
    close: 'Close menu',
    skip: 'Skip to content',
    signOut: 'Sign out',
    signedIn: 'Signed in as',
    ADMIN: 'Administrator',
    STUDENT: 'Student',
    GUARDIAN: 'Guardian',
  },
  vi: {
    menu: 'Menu chính',
    open: 'Mở menu',
    close: 'Đóng menu',
    skip: 'Đến nội dung',
    signOut: 'Đăng xuất',
    signedIn: 'Đang đăng nhập:',
    ADMIN: 'Quản trị viên',
    STUDENT: 'Học sinh',
    GUARDIAN: 'Phụ huynh',
  },
}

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
  const language = languageOf(locale)
  const c = copy[language]
  const path = useHashPath()
  const { route, param } = resolveRoute(role, path)
  const [menuOpen, setMenuOpen] = useState(false)
  const main = useRef<HTMLElement>(null)
  const place = `${route.path}/${param}`
  const shown = useRef(place)
  useEffect(() => {
    if (shown.current === place) return
    shown.current = place
    setMenuOpen(false)
    window.scrollTo({ top: 0 })
    // After the drawer has handed focus back to its opener.
    const timer = setTimeout(() => main.current?.focus())
    return () => clearTimeout(timer)
  }, [place])

  const menu = (
    <div className="flex grow flex-col">
      <nav aria-label={c.menu} className="space-y-5">
        {grouped(routesFor(role), language).map((group) => (
          <div key={group.name}>
            {group.name && (
              <p className="mb-1 px-3 text-xs font-semibold tracking-wide text-ink-soft uppercase">
                {group.name}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => (
                <li key={item.path}>
                  <a
                    href={`#${item.path}`}
                    aria-current={
                      item.path === (route.parent ?? route.path)
                        ? 'page'
                        : undefined
                    }
                    onClick={() => setMenuOpen(false)}
                    className={`relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 ${focusRing} ${
                      item.path === (route.parent ?? route.path)
                        ? 'bg-brand-subtle font-semibold text-action-hover before:absolute before:inset-y-2.5 before:left-0 before:w-1 before:rounded-full before:bg-action'
                        : 'text-ink-soft hover:bg-slate-100 hover:text-ink'
                    }`}
                  >
                    <Icon name={item.icon} />
                    {item.label[language]}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mt-auto border-t border-line-soft pt-4">
        <div className="flex items-center gap-3 px-1">
          <Avatar name={displayName} />
          <div className="min-w-0">
            <p className="sr-only">{`${c.signedIn} ${displayName}.`}</p>
            <p aria-hidden="true" className="truncate font-semibold">
              {displayName}
            </p>
            <p className="text-sm text-ink-soft">{c[role]}</p>
          </div>
        </div>
        <Button
          kind="ghost"
          icon="signOut"
          className="mt-3 w-full"
          onClick={onSignOut}
        >
          {c.signOut}
        </Button>
      </div>
    </div>
  )

  return (
    <div lang={language} className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <button
        type="button"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-30 focus:rounded-xl focus:bg-white focus:p-3 focus:shadow-panel"
        onClick={() => main.current?.focus()}
      >
        {c.skip}
      </button>
      <aside className="sticky top-0 hidden h-dvh flex-col gap-8 overflow-y-auto border-r border-line-soft bg-white p-4 lg:flex">
        <h1 className="px-3 pt-3">
          <Brand />
        </h1>
        {menu}
      </aside>
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line-soft bg-white/95 px-4 py-2 backdrop-blur lg:hidden">
        <Brand />
        <button
          type="button"
          aria-label={c.open}
          aria-haspopup="dialog"
          className={`grid size-11 place-items-center rounded-xl hover:bg-slate-100 ${focusRing}`}
          onClick={() => setMenuOpen(true)}
        >
          <Icon name="menu" className="size-6" />
        </button>
      </header>
      {menuOpen && (
        <Dialog
          side
          title="EnglishFam"
          closeLabel={c.close}
          onClose={() => setMenuOpen(false)}
        >
          {menu}
        </Dialog>
      )}
      <main
        ref={main}
        tabIndex={-1}
        aria-label={route.label[language]}
        className="mx-auto w-full max-w-6xl min-w-0 px-4 py-6 outline-none sm:px-8 sm:py-10"
      >
        {route.render({ request, locale, displayName, param })}
      </main>
    </div>
  )
}
