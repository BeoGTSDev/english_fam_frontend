import type { ReactNode } from 'react'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'

export type AppRole = 'STUDENT' | 'GUARDIAN' | 'ADMIN'
export type AppLanguage = 'en' | 'vi'

export interface RouteContext {
  request: AuthorizedApiRequest
  locale: string
  language: AppLanguage
}

export interface AppRouteDefinition {
  path: string
  role: AppRole
  label: Record<AppLanguage, string>
  group?: Record<AppLanguage, string>
  render: (context: RouteContext) => ReactNode
}

// Route roles only control frontend UX/navigation. Backend authorization remains authoritative.
