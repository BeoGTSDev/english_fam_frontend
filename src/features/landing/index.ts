import '@fontsource/patrick-hand/400.css'
import page from './landing.html?raw'
import './landing.css'

/** The public page: a still drawing in HTML that scene.js brings to life. */
export async function showLanding() {
  document.body.innerHTML = page
  await import('./scene.js')
}
