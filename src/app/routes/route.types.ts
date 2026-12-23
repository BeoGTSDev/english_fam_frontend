import type { ReactNode } from 'react'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import type { AppLanguage } from '../../shared/i18n/language'
import type { IconName } from '../../shared/ui/Icon'

export type AppRole = 'STUDENT' | 'GUARDIAN' | 'ADMIN'

export interface RouteContext {
  request: AuthorizedApiRequest
  locale: string
  displayName: string
}

export interface AppRouteDefinition {
  path: string
  role: AppRole
  icon: IconName
  label: Record<AppLanguage, string>
  group?: Record<AppLanguage, string>
  render: (context: RouteContext) => ReactNode
}

// Route roles only control frontend UX/navigation. Backend authorization remains authoritative.
