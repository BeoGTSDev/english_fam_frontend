import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import App from './App'
import { registerServiceWorker } from './app/bootstrap/register-service-worker'
import { wakeServer } from './app/bootstrap/wake-server'
import { startTheme } from './shared/theme/theme-store'
import './index.css'

const root = document.getElementById('root')

if (!root) {
  throw new Error('Root element not found')
}

// A page left open while a newer version went online asks for files that are gone.
window.addEventListener('vite:preloadError', () => window.location.reload())

startTheme()
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
registerServiceWorker()
wakeServer()
