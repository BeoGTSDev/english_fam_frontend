import { expect, it } from 'vitest'
import { resolveRoute } from './routes'

it.each([
  ['ADMIN', '/dashboard'],
  ['STUDENT', '/home'],
  ['GUARDIAN', '/students'],
] as const)('opens %s on the home page', (role, home) => {
  expect(resolveRoute(role, '').route.path).toBe(home)
  // A page of someone else leads home as well.
  expect(resolveRoute(role, '/unknown').route.path).toBe(home)
})
