import { apiRequest } from '../../shared/api/api-client'

const everyTenMinutes = 600_000

/**
 * The free server sleeps after a quiet quarter of an hour and then needs up to
 * a minute. Asking for anything starts it while the person is still typing and
 * keeps it awake while the page is in view; the "not signed in" answer is
 * expected.
 */
export function wakeServer() {
  const ask = () => void apiRequest('session').catch(() => undefined)
  ask()
  setInterval(() => {
    if (document.visibilityState === 'visible') ask()
  }, everyTenMinutes)
}
