import { expect, it } from 'vitest'
import { buildPdf } from './pdf'

it('writes a file whose index points at every object', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0x00, 0x80, 0xff, 0xd9])
  const page = {
    jpeg,
    width: 1000,
    height: 1414,
    texts: [{ text: 'a(b)\\c ô', x: 100, y: 200, size: 30 }],
  }
  const file = buildPdf([page, page], 'Hướng dẫn')
  // One character for each byte, so positions stay right.
  const characters = (bytes: Uint8Array) =>
    Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')
  const text = characters(file)
  expect(text.startsWith('%PDF-1.4\n')).toBe(true)
  const start = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(text)![1])
  expect(text.slice(start, start + 5)).toBe('xref\n')
  const offsets = [...text.slice(start).matchAll(/(\d{10}) 00000 n /g)].map(
    (match) => Number(match[1]),
  )
  expect(offsets).toHaveLength(10)
  offsets.forEach((offset, index) =>
    expect(text.slice(offset).startsWith(`${index + 1} 0 obj\n`)).toBe(true),
  )
  expect(text).toContain('/Count 2')
  expect(text).toContain('(a\\(b\\)\\\\c ?) Tj')
  expect(text.split(characters(jpeg))).toHaveLength(3)
})
