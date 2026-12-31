import { Suspense, useEffect, useRef, useState } from 'react'
import { ApprovalProvider } from '../../shared/approvals'
import { useNewVersion } from '../../shared/hooks/useNewVersion'
import { languageOf } from '../../shared/i18n/language'
import { Dialog } from '../../shared/ui/Dialog'
import { Icon } from '../../shared/ui/Icon'
import { Brand, Button, focusRing, Loading } from '../../shared/ui/ui'
import type {
  AppRole,
  AppRouteDefinition,
  RouteContext,
} from '../routes/route.types'
import { resolveRoute, routesFor } from '../routes/routes'
import { useHashPath } from '../routes/useHashPath'
import { AccountMenu } from './AccountMenu'

const copy = {
  en: {
    menu: 'Main menu',
    menuTitle: 'Menu',
    open: 'Open menu',
    close: 'Close menu',
    skip: 'Skip to content',
    loading: 'Loading…',
    newVersion: 'A new version is ready.',
    reload: 'Reload',
    account: 'Account options',
    profile: 'View profile',
    signOut: 'Sign out',
    signedIn: 'Signed in as',
    ADMIN: 'Administrator',
    STUDENT: 'Student',
    GUARDIAN: 'Guardian',
  },
  vi: {
    menu: 'Menu chính',
    menuTitle: 'Menu',
    open: 'Mở menu',
    close: 'Đóng menu',
    skip: 'Đến nội dung',
    loading: 'Đang tải…',
    newVersion: 'Đã có phiên bản mới.',
    reload: 'Tải lại',
    account: 'Tùy chọn tài khoản',
    profile: 'Xem hồ sơ',
    signOut: 'Đăng xuất',
    signedIn: 'Đang đăng nhập:',
    ADMIN: 'Quản trị viên',
    STUDENT: 'Học sinh',
    GUARDIAN: 'Phụ huynh',
  },
}

/** Neighbours of the same group stay together; a thin line starts the next. */
const grouped = (items: readonly AppRouteDefinition[]) =>
  items.reduce<AppRouteDefinition[][]>((groups, item) => {
    const last = groups.at(-1)
    if (last && last[0]!.group === item.group) last.push(item)
    else groups.push([item])
    return groups
  }, [])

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
  // Never during a test, where a reload costs time.
  const outdated = useNewVersion() && route.path !== '/placement'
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

  const page = (
    <Suspense fallback={<Loading label={c.loading} />}>
      {route.render({ request, locale, displayName, param })}
    </Suspense>
  )
  const menu = (
    <div className="flex grow flex-col">
      <nav aria-label={c.menu} className="divide-y divide-line-soft">
        {grouped(routesFor(role)).map((group) => (
          <ul key={group[0]!.path} className="py-2 first:pt-0">
            {group.map((item) => (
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
                      : 'text-ink-soft hover:bg-hover hover:text-ink'
                  }`}
                >
                  <Icon name={item.icon} />
                  {item.label[language]}
                </a>
              </li>
            ))}
          </ul>
        ))}
      </nav>
      <div className="mt-auto border-t border-line-soft pt-3">
        <AccountMenu
          name={displayName}
          role={c[role]}
          current={route.path === '/profile'}
          onNavigate={() => setMenuOpen(false)}
          onSignOut={onSignOut}
          c={c}
        />
      </div>
    </div>
  )

  return (
    <div lang={language} className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <button
        type="button"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-30 focus:rounded-xl focus:bg-surface focus:p-3 focus:shadow-panel"
        onClick={() => main.current?.focus()}
      >
        {c.skip}
      </button>
      <aside className="sticky top-0 hidden h-dvh flex-col gap-8 overflow-y-auto border-r border-line-soft bg-surface p-4 lg:flex">
        <h1 className="px-3 pt-3">
          <Brand href={`#${routesFor(role)[0]!.path}`} />
        </h1>
        {menu}
      </aside>
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line-soft bg-surface px-4 py-2 lg:hidden">
        <Brand href={`#${routesFor(role)[0]!.path}`} />
        <button
          type="button"
          aria-label={c.open}
          aria-haspopup="dialog"
          className={`grid size-11 place-items-center rounded-xl hover:bg-hover ${focusRing}`}
          onClick={() => setMenuOpen(true)}
        >
          <Icon name="menu" className="size-6" />
        </button>
      </header>
      {menuOpen && (
        <Dialog
          side
          title={c.menuTitle}
          closeLabel={c.close}
          onClose={() => setMenuOpen(false)}
        >
          {menu}
        </Dialog>
      )}
      <div className="flex min-h-[calc(100dvh-3.8rem)] flex-col lg:min-h-dvh">
        <main
          ref={main}
          tabIndex={-1}
          aria-label={route.label[language]}
          className="mx-auto w-full max-w-6xl min-w-0 grow px-4 py-6 outline-none sm:px-8 sm:py-10"
        >
          {outdated && (
            <div
              role="status"
              className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-brand-subtle px-4 py-2 font-medium"
            >
              {c.newVersion}
              <Button kind="soft" onClick={() => window.location.reload()}>
                {c.reload}
              </Button>
            </div>
          )}
          {role === 'ADMIN' ? (
            <ApprovalProvider locale={locale}>{page}</ApprovalProvider>
          ) : (
            page
          )}
        </main>
        {/* The houses of the public page, far away in the haze. */}
        <div aria-hidden="true" className="relative isolate h-28">
          <div className="tet-garland" />
          <div className="absolute inset-0 isolate -z-10 opacity-45">
            <div className="roofs" />
            <div className="roofs n" />
          </div>
        </div>
      </div>
    </div>
  )
}
