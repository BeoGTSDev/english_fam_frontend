/** One line of text: a heading, plain text, or a small gray hint. */
export type WordText = { text: string; kind?: 'title' | 'heading' | 'hint' }
export type WordTable = {
  /** Shares in percent. */
  widths: readonly number[]
  head?: readonly string[]
  rows: readonly (readonly string[])[]
  /** Room to write by hand or to type, in lines. */
  lines?: number
}
export type WordPart = WordText | WordTable

const colors = {
  blue: '0B5CFF',
  ink: '0F172A',
  soft: '475569',
  line: 'CBD5E1',
  tint: 'EFF6FF',
}
const bytes = (text: string) => new TextEncoder().encode(text)
const escape = (text: string) =>
  text
    // XML cannot hold these at all.
    .replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

/** Sizes are in half points. */
const styles = {
  title: { size: 36, color: colors.blue, bold: true, before: 0, after: 60 },
  heading: { size: 24, color: colors.blue, bold: true, before: 240, after: 80 },
  hint: { size: 18, color: colors.soft, bold: false, before: 0, after: 80 },
  text: { size: 21, color: colors.ink, bold: false, before: 0, after: 40 },
  head: { size: 19, color: colors.ink, bold: true, before: 0, after: 0 },
}
const paragraph = (text: string, kind: keyof typeof styles = 'text') => {
  const style = styles[kind]
  const keep = kind === 'heading' ? '<w:keepNext/>' : ''
  const runs = text
    .split('\n')
    .map((line) => `<w:t xml:space="preserve">${escape(line)}</w:t>`)
    .join('<w:br/>')
  return `<w:p><w:pPr>${keep}<w:spacing w:before="${style.before}" w:after="${style.after}"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>${style.bold ? '<w:b/>' : ''}<w:color w:val="${style.color}"/><w:sz w:val="${style.size}"/></w:rPr>${runs}</w:r></w:p>`
}

// A4 with 2 cm at each side, in twentieths of a point.
const width = 11906 - 2 * 1134
const table = ({ widths, head, rows, lines = 1 }: WordTable) => {
  const sizes = widths.map((share) => Math.round((width * share) / 100))
  const row = (cells: readonly string[], isHead: boolean) =>
    `<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${isHead ? 380 : 100 + 300 * lines}" w:hRule="atLeast"/>${isHead ? '<w:tblHeader/>' : ''}</w:trPr>${cells
      .map(
        (cell, index) =>
          `<w:tc><w:tcPr><w:tcW w:w="${sizes[index]}" w:type="dxa"/>${isHead ? `<w:shd w:val="clear" w:color="auto" w:fill="${colors.tint}"/>` : ''}</w:tcPr>${paragraph(cell, isHead ? 'head' : 'text')}</w:tc>`,
      )
      .join('')}</w:tr>`
  const border = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']
    .map(
      (side) =>
        `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="${colors.line}"/>`,
    )
    .join('')
  return `<w:tbl><w:tblPr><w:tblW w:w="${width}" w:type="dxa"/><w:tblBorders>${border}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${sizes.map((size) => `<w:gridCol w:w="${size}"/>`).join('')}</w:tblGrid>${head ? row(head, true) : ''}${rows.map((cells) => row(cells, false)).join('')}</w:tbl>`
}

const crcTable = Array.from({ length: 256 }, (_, index) => {
  let value = index
  for (let bit = 0; bit < 8; bit++)
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
  return value >>> 0
})
const crc = (data: Uint8Array) => {
  let value = 0xffffffff
  for (const byte of data)
    value = crcTable[(value ^ byte) & 0xff]! ^ (value >>> 8)
  return (value ^ 0xffffffff) >>> 0
}

/** A zip archive without compression, which is all that Word needs. */
const zip = (files: readonly (readonly [name: string, text: string])[]) => {
  const parts: Uint8Array[] = []
  const index: Uint8Array[] = []
  let at = 0
  const numbers = (...values: (readonly [value: number, size: 2 | 4])[]) => {
    const data = new Uint8Array(values.reduce((sum, [, size]) => sum + size, 0))
    const view = new DataView(data.buffer)
    let position = 0
    for (const [value, size] of values) {
      if (size === 2) view.setUint16(position, value, true)
      else view.setUint32(position, value, true)
      position += size
    }
    return data
  }
  const add = (...data: Uint8Array[]) => {
    parts.push(...data)
    at += data.reduce((sum, part) => sum + part.length, 0)
  }
  for (const [name, text] of files) {
    const data = bytes(text)
    // Version, UTF-8 names, stored, 1 January 1980, checksum and both sizes.
    const facts = [
      [20, 2],
      [0x800, 2],
      [0, 2],
      [0, 2],
      [0x21, 2],
      [crc(data), 4],
      [data.length, 4],
      [data.length, 4],
      [bytes(name).length, 2],
      [0, 2],
    ] as const
    index.push(
      numbers(
        [0x02014b50, 4],
        [20, 2],
        ...facts,
        [0, 2],
        [0, 2],
        [0, 2],
        [0, 4],
        [at, 4],
      ),
      bytes(name),
    )
    add(numbers([0x04034b50, 4], ...facts), bytes(name), data)
  }
  const start = at
  add(...index)
  add(
    numbers(
      [0x06054b50, 4],
      [0, 2],
      [0, 2],
      [files.length, 2],
      [files.length, 2],
      [at - start, 4],
      [start, 4],
      [0, 2],
    ),
  )
  const file = new Uint8Array(at)
  let position = 0
  for (const part of parts) {
    file.set(part, position)
    position += part.length
  }
  return file
}

const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const office = 'http://schemas.openxmlformats.org'

/** A small Word writer, so that no library is needed for one kind of file. */
export const buildWord = (parts: readonly WordPart[]): Uint8Array =>
  zip([
    [
      '[Content_Types].xml',
      `${xml}<Types xmlns="${office}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
    ],
    [
      '_rels/.rels',
      `${xml}<Relationships xmlns="${office}/package/2006/relationships"><Relationship Id="rId1" Type="${office}/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    ],
    [
      'word/document.xml',
      `${xml}<w:document xmlns:w="${office}/wordprocessingml/2006/main"><w:body>${parts
        .map((part) =>
          'widths' in part ? table(part) : paragraph(part.text, part.kind),
        )
        .join(
          '',
        )}<w:p/><w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`,
    ],
  ])
