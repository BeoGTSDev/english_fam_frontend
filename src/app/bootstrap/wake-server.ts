import { apiRequest } from '../../shared/api/api-client'

/**
 * The free server sleeps when nobody uses it. Asking for anything starts it
 * while the person is still typing; the "not signed in" answer is expected.
 */
export function wakeServer() {
  void apiRequest('session').catch(() => undefined)
}
