// 32 characters without i, l, o and 0, so 256 byte values map evenly.
const alphabet = 'abcdefghjkmnpqrstuvwxyz123456789'

/** Four groups of four: 80 random bits, and easy to copy onto paper. */
export const suggestPassword = () =>
  [...crypto.getRandomValues(new Uint8Array(16))]
    .map(
      (byte, index) =>
        (index && index % 4 === 0 ? '-' : '') + alphabet[byte % 32],
    )
    .join('')
