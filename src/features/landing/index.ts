import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import '@fontsource/patrick-hand/400.css'
import '@fontsource-variable/phudu'
import page from './landing.html?raw'
import './landing.css'

/** The public page: a still drawing in HTML that scene.js brings to life. */
export async function showLanding() {
  document.body.innerHTML = page
  await import('./scene.js')
}
