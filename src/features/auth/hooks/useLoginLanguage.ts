import { useState } from 'react'
import { languageOf, type AppLanguage } from '../../../shared/i18n/language'

const KEY = 'englishfam.login-language.v1'

const initial = (): AppLanguage => {
  if (typeof window === 'undefined') return 'en'
  try {
    const stored = window.localStorage.getItem(KEY)
    if (stored === 'en' || stored === 'vi') return stored
  } catch {
    // Browser storage is blocked; the browser language still works.
  }
  return languageOf(window.navigator.language)
}

/** Before sign-in there is no account language, so this device's choice is used. */
export function useLoginLanguage() {
  const [language, setLanguage] = useState(initial)
  const choose = (next: AppLanguage) => {
    setLanguage(next)
    try {
      window.localStorage.setItem(KEY, next)
    } catch {
      // The choice still applies until the page is reloaded.
    }
  }
  return { language, choose }
}
