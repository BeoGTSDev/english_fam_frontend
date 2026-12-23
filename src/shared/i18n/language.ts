export type AppLanguage = 'en' | 'vi'

/** Accounts store a locale such as vi-VN; the interface has two languages. */
export const languageOf = (locale: string): AppLanguage =>
  locale.toLowerCase().startsWith('vi') ? 'vi' : 'en'
