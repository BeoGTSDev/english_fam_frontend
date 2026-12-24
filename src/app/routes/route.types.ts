import type { ReactNode } from 'react'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import type { AppLanguage } from '../../shared/i18n/language'
import type { IconName } from '../../shared/ui/Icon'

export type AppRole = 'STUDENT' | 'GUARDIAN' | 'ADMIN'

export interface RouteContext {
  request: AuthorizedApiRequest
  locale: string
  displayName: string
  /** What follows the route's own path, such as an id. */
  param: string
}

export interface AppRouteDefinition {
  path: string
  role: AppRole
  icon: IconName
  label: Record<AppLanguage, string>
  /** Entries of one group stand together in the menu. */
  group?: 'people' | 'content' | 'system'
  /** Set on a page that opens from another one and has no menu entry. */
  parent?: string
  /** Opens from the account button instead of the main menu. */
  fromAccount?: true
  render: (context: RouteContext) => ReactNode
}

// Route roles only control frontend UX/navigation. Backend authorization remains authoritative.
