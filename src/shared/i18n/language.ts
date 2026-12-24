export type AppLanguage = 'en' | 'vi'

/** The family's own time, wherever a page is opened. */
export const familyTimeZone = 'Asia/Ho_Chi_Minh'
/** The family's calendar day, such as 2026-12-24. */
export const dayOf = (value: string | number) =>
  new Date(value).toLocaleDateString('sv-SE', { timeZone: familyTimeZone })

/** Accounts store a locale such as vi-VN; the interface has two languages. */
export const languageOf = (locale: string): AppLanguage =>
  locale.toLowerCase().startsWith('vi') ? 'vi' : 'en'

/** Dates follow the family's calendar day, wherever the page is opened. */
export const dayFormat = (locale: string) => {
  const format = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    timeZone: familyTimeZone,
  })
  return (value: string) => format.format(new Date(value))
}
