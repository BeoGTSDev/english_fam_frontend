import { registerServiceWorker } from './app/bootstrap/register-service-worker'
import { keptSession } from './features/auth'
import logo from './shared/assets/englishfam-logo.png'
import { startConcept } from './shared/theme/concept'

// A page left open while a newer version went online asks for files that are gone.
window.addEventListener('vite:preloadError', () => window.location.reload())

/** Links inside the app start with #/. The installed app never shows the public page. */
const opensApp = () =>
  window.location.hash.startsWith('#/') ||
  keptSession.read() !== null ||
  window.matchMedia('(display-mode: standalone)').matches

startConcept()
if (opensApp()) {
  // The opening screen is drawn with the logo, so it is asked for first.
  document.head.append(
    Object.assign(document.createElement('link'), {
      rel: 'preload',
      as: 'image',
      crossOrigin: '',
      href: logo,
    }),
  )
  void import('./app/bootstrap/start').then(({ startApp }) => startApp())
} else {
  // The two never share a page, so their styles cannot mix.
  window.addEventListener('hashchange', () => {
    if (opensApp()) window.location.reload()
  })
  void import('./features/landing').then(({ showLanding }) => showLanding())
}
registerServiceWorker()
