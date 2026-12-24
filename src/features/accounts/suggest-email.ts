import { plainText } from '../../shared/i18n/plain-text'

export const emailDomain = '@efa.com'

/**
 * The given name, then the initials of the names before it, then the next free
 * number: "Lê Mạnh Cường" becomes CuongLM1, and the next one CuongLM2.
 */
export function suggestEmailName(
  name: string,
  used: readonly (string | null)[],
): string {
  const words = plainText(name)
    .split(/\s+/)
    .map((word) => word.replace(/[^a-z0-9]/g, ''))
    .filter(Boolean)
  const given = words.pop()
  if (!given) return ''
  const base =
    given[0]!.toUpperCase() +
    given.slice(1) +
    words.map((word) => word[0]!.toUpperCase()).join('')
  const start = base.toLowerCase()
  const numbers = used.map((email) => {
    const [local, domain] = (email ?? '').toLowerCase().split('@')
    if (`@${domain}` !== emailDomain || !local?.startsWith(start)) return 0
    const rest = local.slice(start.length)
    return /^\d{1,6}$/.test(rest) ? Number(rest) : 0
  })
  return base + (Math.max(0, ...numbers) + 1)
}
