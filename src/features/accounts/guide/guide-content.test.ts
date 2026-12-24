import { expect, it } from 'vitest'
import { guideSections } from './guide-content'

const files = Object.keys(import.meta.glob('./pictures/*.webp'))

it.each(['STUDENT', 'GUARDIAN'] as const)(
  'has a picture file for every pictured step of a %s, with the mark inside',
  (role) => {
    const pictures = guideSections(role).flatMap((item) => item.pictures ?? [])
    expect(pictures.length).toBeGreaterThan(5)
    const own = role === 'STUDENT' ? 'student-' : 'guardian-'
    for (const { name, mark } of pictures) {
      expect(name.startsWith(own)).toBe(true)
      expect(files).toContain(`./pictures/${name}.webp`)
      if (!mark) continue
      const [left, top, width, height] = mark
      expect(left + width).toBeLessThanOrEqual(390)
      expect(top + height).toBeLessThanOrEqual(640)
    }
  },
)
