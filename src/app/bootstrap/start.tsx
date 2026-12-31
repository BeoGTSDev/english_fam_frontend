import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import App from '../../App'
import { startTheme } from '../../shared/theme/theme-store'
import '../../index.css'
import { wakeServer } from './wake-server'

export function startApp() {
  const root = document.getElementById('root')
  if (!root) throw new Error('Root element not found')
  startTheme()
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
  wakeServer()
}
