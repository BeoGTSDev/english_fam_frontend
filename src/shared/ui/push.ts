/** Whether this device can get reminders; an iPhone only from its home screen. */
export const pushSupport = (): 'yes' | 'home-screen' | 'no' =>
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window
    ? 'yes'
    : /iPhone|iPad|Macintosh/.test(navigator.userAgent) &&
        navigator.maxTouchPoints > 1
      ? 'home-screen'
      : 'no'

export class PushRefused extends Error {}

/** Asks for permission and returns the address of this device. */
export async function pushAddress(publicKey: string): Promise<string> {
  if ((await Notification.requestPermission()) !== 'granted')
    throw new PushRefused()
  const worker = await navigator.serviceWorker.getRegistration()
  if (!worker) throw new Error('No service worker.')
  const subscription = await worker.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  })
  return subscription.endpoint
}

/** What the server calls this device, or null while it gets no reminders. */
export async function pushFingerprint(): Promise<string | null> {
  if (pushSupport() !== 'yes') return null
  const worker = await navigator.serviceWorker.getRegistration()
  const endpoint = (await worker?.pushManager.getSubscription())?.endpoint
  if (!endpoint) return null
  const hash = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(endpoint),
  )
  return Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
}
