import { useState } from 'react'
import type { AppLanguage } from '../../../shared/i18n/language'

const KEY = 'englishfam.login-language.v1'

const initial = (): AppLanguage => {
  try {
    const stored = window.localStorage.getItem(KEY)
    if (stored === 'en' || stored === 'vi') return stored
  } catch {
    // Browser storage is blocked.
  }
  return 'vi'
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
