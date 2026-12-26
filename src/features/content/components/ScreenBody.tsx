import type { ReactNode } from 'react'
import { Speak } from '../../../shared/ui/Speak'
import { focusRing } from '../../../shared/ui/ui'
import type { LessonLine, LessonScreen } from '../content.types'

const words = {
  meaning: 'Xem nghĩa tiếng Việt',
  read: 'Xem lại bài đọc',
  sample: 'Xem một bài mẫu',
}
const summary = `min-h-11 cursor-pointer content-center rounded-lg font-medium text-action ${focusRing}`

function Reading({
  lines,
  listen,
  english,
}: {
  lines: LessonLine[]
  listen: string
  english: (text: string) => ReactNode
}) {
  const parts = lines.reduce<LessonLine[][]>((all, line) => {
    if (line.paragraph || all.length === 0) all.push([])
    all.at(-1)!.push(line)
    return all
  }, [])
  return (
    <div className="space-y-3">
      {parts.map((part, index) => (
        <p key={index} lang="en" className="leading-relaxed">
          {part.map((line) => (
            <span key={line.en}>{english(line.en)} </span>
          ))}
        </p>
      ))}
      <Speak text={lines.map((line) => line.en).join(' ')} label={listen} />
      <details>
        <summary className={summary}>{words.meaning}</summary>
        <p lang="vi" className="text-ink-soft whitespace-pre-line">
          {lines.map((line) => line.vi).join(' ')}
        </p>
      </details>
    </div>
  )
}

/** What a screen of a six-step lesson says, for the Student and the Admin. */
export function ScreenBody({
  screen: { title, text, lines, read, points, question, own },
  listen,
  english = (text) => text,
}: {
  screen: LessonScreen
  listen: string
  english?: (text: string) => ReactNode
}) {
  const reading = read.length > 0 && (
    <Reading lines={read} listen={listen} english={english} />
  )
  return (
    <div className="space-y-4 empty:hidden">
      {title && <h3 className="text-xl font-semibold">{title}</h3>}
      {text && <p className="whitespace-pre-line">{text}</p>}
      {reading &&
        (question ? (
          <details>
            <summary className={summary}>{words.read}</summary>
            {reading}
          </details>
        ) : (
          reading
        ))}
      {lines.length > 0 && (
        <ul className="space-y-2">
          {lines.map((line) => (
            <li
              key={line.en}
              className="flex items-center gap-3 rounded-xl bg-brand-subtle py-2 pr-2 pl-4"
            >
              {line.picture && (
                <span aria-hidden="true" className="text-3xl">
                  {line.picture}
                </span>
              )}
              <div className="min-w-0 grow">
                {line.who && (
                  <p className="text-sm font-semibold text-ink-soft">
                    {line.who}
                  </p>
                )}
                {line.wrong && (
                  <p lang="en" className="text-warning">
                    <s>{line.wrong}</s>
                  </p>
                )}
                <p lang="en" className="font-semibold whitespace-pre-line">
                  {english(line.en)}
                </p>
                <p lang="vi" className="text-ink-soft whitespace-pre-line">
                  {line.vi}
                </p>
                {line.note && <p className="mt-1 text-sm">{line.note}</p>}
              </div>
              <Speak text={line.en} label={listen} />
            </li>
          ))}
        </ul>
      )}
      {own && (
        <>
          <p
            lang="en"
            className="rounded-xl bg-canvas p-4 font-medium whitespace-pre-line"
          >
            {own.frame}
          </p>
          <details>
            <summary className={summary}>{words.sample}</summary>
            <div className="flex items-start gap-3">
              <p
                lang="en"
                className="min-w-0 grow leading-relaxed whitespace-pre-line"
              >
                {own.sample}
              </p>
              <Speak text={own.sample} label={listen} />
            </div>
          </details>
        </>
      )}
      {points.length > 0 && (
        <ul className="list-disc space-y-2 pl-5">
          {points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
