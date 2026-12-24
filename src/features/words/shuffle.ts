/** Another order, and never the same one when there is a choice. */
export function shuffled<T>(items: readonly T[]): T[] {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1))
    ;[result[index], result[other]] = [result[other]!, result[index]!]
  }
  return result.length > 1 && result.every((item, i) => item === items[i])
    ? [...result.slice(1), result[0]!]
    : result
}
