export type Who = 'be' | 'an' | 'chi' | 'me' | 'ba' | 'co' | 'chu' | 'bo'
export type Act = 'stand' | 'wave' | 'cheer' | 'point' | 'lift' | 'read'

/** One person as an SVG picture, in the size of the person. */
export function figure(
  who: Who,
  act: Act,
  className?: string,
  /** Only this much from the top of the head. */
  bust?: number,
): string
