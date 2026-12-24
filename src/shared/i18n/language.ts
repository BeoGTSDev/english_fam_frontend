export type AppLanguage = 'en' | 'vi'

/** The family's own time, wherever a page is opened. */
export const familyTimeZone = 'Asia/Ho_Chi_Minh'

/** Accounts store a locale such as vi-VN; the interface has two languages. */
export const languageOf = (locale: string): AppLanguage =>
  locale.toLowerCase().startsWith('vi') ? 'vi' : 'en'
