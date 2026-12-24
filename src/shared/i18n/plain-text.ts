/** Lower case without Vietnamese accents, for searching and for addresses. */
export const plainText = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase()
