/** One page: a picture, and invisible text that can still be selected. */
export interface PdfPage {
  jpeg: Uint8Array
  /** In pixels of the picture. */
  width: number
  height: number
  /** Position and size are in pixels of the picture, from its top left. */
  texts: { text: string; x: number; y: number; size: number }[]
}

// A4 in PDF points.
const pageWidth = 595.28
const pageHeight = 841.89
const ascii = (text: string) => new TextEncoder().encode(text)
const literal = (text: string) =>
  text.replace(/[^\x20-\x7e]/g, '?').replace(/[\\()]/g, '\\$&')

/** A small PDF writer, so that no library is needed for one kind of page. */
export function buildPdf(pages: readonly PdfPage[], title: string): Uint8Array {
  const parts: Uint8Array[] = []
  const offsets: number[] = []
  let length = 0
  const add = (part: Uint8Array) => {
    parts.push(part)
    length += part.length
  }
  const object = (id: number, head: string, stream?: Uint8Array) => {
    offsets[id] = length
    add(ascii(`${id} 0 obj\n${head}\n`))
    if (stream) {
      add(ascii('stream\n'))
      add(stream)
      add(ascii('\nendstream\n'))
    }
    add(ascii('endobj\n'))
  }
  const first = 5
  const kids = pages.map((_, index) => `${first + index * 3} 0 R`).join(' ')
  // PDF text outside a page is UTF-16.
  const name = `FEFF${[...title]
    .flatMap((char) =>
      [...Array(char.length).keys()].map((i) => char.charCodeAt(i)),
    )
    .map((code) => code.toString(16).padStart(4, '0'))
    .join('')}`
  add(ascii('%PDF-1.4\n'))
  object(1, '<< /Type /Catalog /Pages 2 0 R /Lang (vi) >>')
  object(2, `<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`)
  object(
    3,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  )
  object(4, `<< /Title <${name}> /Producer (The English Family) >>`)
  pages.forEach((page, index) => {
    const id = first + index * 3
    const scale = pageWidth / page.width
    const content = ascii(
      [
        `q ${pageWidth} 0 0 ${pageHeight} 0 0 cm /Im Do Q`,
        ...page.texts.map(
          ({ text, x, y, size }) =>
            `BT 3 Tr /F ${(size * scale).toFixed(2)} Tf ${(x * scale).toFixed(2)} ${(pageHeight - y * scale).toFixed(2)} Td (${literal(text)}) Tj ET`,
        ),
      ].join('\n'),
    )
    object(
      id,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Contents ${id + 1} 0 R /Resources << /XObject << /Im ${id + 2} 0 R >> /Font << /F 3 0 R >> >> >>`,
    )
    object(id + 1, `<< /Length ${content.length} >>`, content)
    object(
      id + 2,
      `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>`,
      page.jpeg,
    )
  })
  const start = length
  const total = offsets.length
  add(
    ascii(
      `xref\n0 ${total}\n0000000000 65535 f \n${offsets
        .slice(1)
        .map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)
        .join(
          '',
        )}trailer\n<< /Size ${total} /Root 1 0 R /Info 4 0 R >>\nstartxref\n${start}\n%%EOF\n`,
    ),
  )
  const file = new Uint8Array(length)
  let at = 0
  for (const part of parts) {
    file.set(part, at)
    at += part.length
  }
  return file
}
