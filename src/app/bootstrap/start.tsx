import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '../../App'
import { startTheme } from '../../shared/theme/theme-store'
import '../../index.css'

export function startApp() {
  const root = document.getElementById('root')
  if (!root) throw new Error('Root element not found')
  startTheme()
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
