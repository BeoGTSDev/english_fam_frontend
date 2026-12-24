import logo from '../../../shared/assets/englishfam-logo.png'
import type { NewAccount } from '../accounts.types'
import { guideSections, type GuidePicture } from './guide-content'
import { buildPdf, type PdfPage } from './pdf'

// A4 at 200 dots per inch.
const width = 1654
const height = 2339
const margin = 140
const ink = '#0b1636'
const soft = '#475569'
const blue = '#0b5cff'
const orange = '#f59e0b'
// The pictures show a phone screen of 390 by 640.
const pictureWidth = 292
const zoom = pictureWidth / 390
const pictureHeight = 640 * zoom
const files = import.meta.glob<string>('./pictures/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

export type GuideAccount = Pick<
  NewAccount,
  'role' | 'display_name' | 'email'
> & {
  /** Null keeps the password out of the file. */
  password: string | null
}

const loadImage = (source: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = source
  })

/**
 * The pages are drawn with the browser's own fonts, so Vietnamese letters look
 * right without a font inside the file. The password never leaves the device.
 */
export async function createAccountGuide(
  account: GuideAccount,
  address: string,
): Promise<Blob> {
  const family = getComputedStyle(document.body).fontFamily || 'sans-serif'
  const sections = guideSections(account.role)
  const pictures = new Map<string, HTMLImageElement>()
  // The font comes in parts, so every letter that is drawn is asked for first.
  const letters = [
    'Hướng dẫn dùng EnglishFam · trang Dành cho học sinh phụ huynh 0123456789',
    account.display_name,
    JSON.stringify(sections),
  ].join(' ')
  const [image] = await Promise.all([
    loadImage(logo),
    document.fonts.load(`400 32px ${family}`, letters),
    document.fonts.load(`700 32px ${family}`, letters),
    ...sections
      .flatMap((section) => section.pictures ?? [])
      .map(async ({ name }) => {
        pictures.set(name, await loadImage(files[`./pictures/${name}.webp`]!))
      }),
  ])
  const pages: { canvas: HTMLCanvasElement; texts: PdfPage['texts'] }[] = []
  let pen!: CanvasRenderingContext2D
  let y = 0
  const font = (size: number, weight = 400) => {
    pen.font = `${weight} ${size}px ${family}`
  }
  const newPage = () => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    pen = canvas.getContext('2d')!
    pen.fillStyle = '#ffffff'
    pen.fillRect(0, 0, width, height)
    pages.push({ canvas, texts: [] })
    font(24)
    pen.fillStyle = soft
    pen.fillText(`EnglishFam · trang ${pages.length}`, margin, height - 80)
    y = 90
  }
  const lines = (text: string, limit: number) => {
    const result: string[] = []
    let line = ''
    for (const word of text.split(' ')) {
      const next = line ? `${line} ${word}` : word
      if (line && pen.measureText(next).width > limit) {
        result.push(line)
        line = word
      } else line = next
    }
    return [...result, line]
  }
  const room = (needed: number) => {
    if (y + needed > height - 150) newPage()
  }

  newPage()
  // The logo is a shape in one color, like in the app.
  const mark = document.createElement('canvas')
  mark.width = mark.height = 120
  const shape = mark.getContext('2d')!
  shape.drawImage(image, 0, 0, 120, 120)
  shape.globalCompositeOperation = 'source-in'
  shape.fillStyle = blue
  shape.fillRect(0, 0, 120, 120)
  pen.drawImage(mark, margin, y)
  pen.fillStyle = ink
  font(58, 700)
  pen.fillText('Hướng dẫn dùng EnglishFam', margin + 150, y + 56)
  font(32)
  pen.fillStyle = soft
  const person = account.role === 'STUDENT' ? 'học sinh' : 'phụ huynh'
  pen.fillText(
    lines(
      `Dành cho ${person} ${account.display_name}`,
      width - 2 * margin - 150,
    )[0]!,
    margin + 150,
    y + 106,
  )
  y += 156

  const rows: [string, string | null][] = [
    ['Trang web', address],
    ['Email', account.email],
    ['Mật khẩu', account.password],
  ]
  pen.fillStyle = '#eff6ff'
  pen.beginPath()
  pen.roundRect(margin, y, width - 2 * margin, rows.length * 70 + 44, 28)
  pen.fill()
  rows.forEach(([label, value], index) => {
    const base = y + 74 + index * 70
    font(30)
    pen.fillStyle = soft
    pen.fillText(label, margin + 44, base)
    if (value === null) {
      // A line to write on by hand.
      pen.fillStyle = soft
      pen.fillRect(margin + 256, base + 6, 700, 2)
      return
    }
    font(36, 700)
    pen.fillStyle = ink
    // Shrinks a long value instead of cutting it off.
    const space = width - 2 * margin - 300
    const size = Math.min(36, (36 * space) / pen.measureText(value).width)
    font(size, 700)
    pen.fillText(value, margin + 256, base)
    pages[0]!.texts.push({ text: value, x: margin + 256, y: base, size })
  })
  y += rows.length * 70 + 44 + 34
  font(28)
  pen.fillStyle = soft
  pen.fillText(
    account.password === null
      ? 'Hỏi quản trị viên của gia đình để biết mật khẩu.'
      : 'Hãy cất tờ này ở nơi an toàn, vì ai cầm nó cũng đăng nhập được.',
    margin,
    y + 10,
  )
  y += 54

  /** Draws the text and returns the place below it. */
  const paragraph = (text: string, x: number, top: number, limit: number) => {
    let at = top
    for (const line of lines(text, limit)) {
      pen.fillText(line, x, at + 25)
      at += 38
    }
    return at
  }
  const bullets = (steps: string[], x: number, top: number, limit: number) => {
    let at = top
    for (const step of steps) {
      font(27)
      pen.fillStyle = blue
      pen.beginPath()
      pen.arc(x + 14, at + 15, 5, 0, 2 * Math.PI)
      pen.fill()
      pen.fillStyle = ink
      at = paragraph(step, x + 40, at, limit - 40) + 11
    }
    return at
  }
  const picture = (
    { name, mark, text }: GuidePicture,
    n: number,
    x: number,
    limit: number,
  ) => {
    pen.save()
    pen.beginPath()
    pen.roundRect(x, y, pictureWidth, pictureHeight, 22)
    pen.clip()
    pen.drawImage(pictures.get(name)!, x, y, pictureWidth, pictureHeight)
    pen.restore()
    pen.lineWidth = 2
    pen.strokeStyle = '#cbd5e1'
    pen.stroke()
    if (mark) {
      const [left, top, wide, high] = mark
      pen.lineWidth = 7
      pen.strokeStyle = orange
      pen.beginPath()
      pen.roundRect(
        x + left * zoom - 7,
        y + top * zoom - 7,
        wide * zoom + 14,
        high * zoom + 14,
        16,
      )
      pen.stroke()
    }
    const below = y + pictureHeight + 20
    pen.fillStyle = blue
    pen.beginPath()
    pen.arc(x + 17, below + 16, 17, 0, 2 * Math.PI)
    pen.fill()
    pen.fillStyle = '#ffffff'
    font(22, 700)
    pen.textAlign = 'center'
    pen.fillText(String(n), x + 17, below + 24)
    pen.textAlign = 'left'
    pen.fillStyle = ink
    font(26)
    return paragraph(text, x + 46, below, limit)
  }

  sections.forEach((section, index) => {
    const shown = section.pictures ?? []
    const wide = width - 2 * margin
    // Two pictures leave room for the text beside them.
    const beside = shown.length < 3
    const pitch = beside ? pictureWidth + 62 : wide / 3
    const captions = pitch - 76
    font(26)
    const captionLines = Math.max(
      0,
      ...shown.map((item) => lines(item.text, captions).length),
    )
    font(27)
    const text = section.steps.reduce(
      (sum, step) => sum + lines(step, wide - 40).length * 38 + 11,
      0,
    )
    // A section stays together on one page.
    room(
      62 +
        (shown.length ? pictureHeight + 34 + captionLines * 38 : 0) +
        (shown.length && beside ? 0 : text),
    )
    font(35, 700)
    pen.fillStyle = blue
    pen.fillText(`${index + 1}. ${section.title}`, margin, y + 30)
    y += 62
    if (!shown.length) y = bullets(section.steps, margin, y, wide)
    else {
      const ends = shown.map((item, n) =>
        picture(item, n + 1, margin + n * pitch, captions),
      )
      if (beside) {
        const x = margin + shown.length * pitch + 10
        ends.push(bullets(section.steps, x, y, width - margin - x))
      }
      y = Math.max(...ends) + 8
      if (!beside) y = bullets(section.steps, margin, y + 6, wide)
    }
    y += 26
  })

  const drawn = await Promise.all(
    pages.map(async ({ canvas, texts }) => {
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (result) =>
            result ? resolve(result) : reject(new Error('No picture')),
          'image/jpeg',
          0.9,
        ),
      )
      return {
        jpeg: new Uint8Array(await blob.arrayBuffer()),
        width,
        height,
        texts,
      }
    }),
  )
  const file = buildPdf(drawn, `Hướng dẫn EnglishFam - ${account.display_name}`)
  return new Blob([file as Uint8Array<ArrayBuffer>], {
    type: 'application/pdf',
  })
}

export async function downloadAccountGuide(account: GuideAccount) {
  const blob = await createAccountGuide(account, window.location.origin)
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `EnglishFam-${account.email.split('@')[0]}.pdf`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}
