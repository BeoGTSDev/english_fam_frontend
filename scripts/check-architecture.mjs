import fs from 'node:fs'
import path from 'node:path'

// app -> features -> shared/config. Features meet only through their index.ts.
const root = path.resolve('src')
const failures = []
for (const entry of fs.readdirSync(root, { recursive: true })) {
  const file = path.join(root, entry)
  if (!/\.tsx?$/.test(file) || /\.test\.tsx?$/.test(file)) continue
  const from = path.relative(root, file).replaceAll('\\', '/')
  const layer = from.split('/')[0]
  const feature = from.match(/^features\/([^/]+)\//)?.[1]
  const imports = fs
    .readFileSync(file, 'utf8')
    .matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)
  for (const [, specifier] of imports) {
    const to = path
      .relative(root, path.resolve(path.dirname(file), specifier))
      .replaceAll('\\', '/')
    const target = to.match(/^features\/([^/]+)(\/.*)?$/)
    const reason =
      (layer === 'shared' || layer === 'config') &&
      /^(app|features)\//.test(to)
        ? 'Shared code must not depend on the app or a feature.'
        : feature && to.startsWith('app/')
          ? 'Features must not depend on the app.'
          : target && target[1] !== feature && target[2]
            ? "Use another feature's index.ts."
            : undefined
    if (reason) failures.push(`${from}: ${reason} (${specifier})`)
  }
}
if (failures.length) {
  console.error(failures.join('\n'))
  process.exitCode = 1
} else console.log('Import boundaries passed.')
