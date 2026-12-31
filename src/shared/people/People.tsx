import { figure, type Act, type Who } from './people.js'

export type Person = readonly [Who, Act]

/** Members of the family next to each other. They are only decoration. */
export function People({
  who,
  className = '',
}: {
  who: readonly Person[]
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={`people ${className}`}
      dangerouslySetInnerHTML={{
        __html: who.map(([name, act]) => figure(name, act)).join(''),
      }}
    />
  )
}
