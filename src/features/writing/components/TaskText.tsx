import type { ReactNode } from 'react'
import type { AppLanguage } from '../../../shared/i18n/language'
import { Icon } from '../../../shared/ui/Icon'
import { buttonClass } from '../../../shared/ui/ui'
import type { WritingCopy } from '../writing.copy'
import type { WritingTask } from '../writing.types'

/** The task in English, with Vietnamese help below it. */
export function TaskText({
  task,
  language,
  brief = false,
  english = (text) => text,
  c,
}: {
  task: WritingTask
  language: AppLanguage
  /** When the text is what matters: one line, and the hints on demand. */
  brief?: boolean
  /** How the English task is drawn. */
  english?: (text: string) => ReactNode
  c: WritingCopy
}) {
  const hints = (
    <ul className="mt-1 list-disc space-y-1 pl-5">
      {task.hints.map((hint) => (
        <li key={hint.en}>{hint[language]}</li>
      ))}
    </ul>
  )
  if (brief)
    return (
      <div className="space-y-2">
        <p lang="en" className="text-ink-soft">
          {english(task.prompt.en)}
        </p>
        <More title={c.hints}>{hints}</More>
      </div>
    )
  return (
    <div className="space-y-3">
      <div>
        <p lang="en" className="text-lg font-semibold">
          {english(task.prompt.en)}
        </p>
        {language === 'vi' && <p className="text-ink-soft">{task.prompt.vi}</p>}
      </div>
      <div>
        <p className="text-sm font-semibold">{c.hints}</p>
        {hints}
      </div>
    </div>
  )
}

/** Something that helps some readers, closed at first. */
export const More = ({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) => (
  <details className="group">
    <summary
      className={`${buttonClass('soft')} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
    >
      {title}
      <Icon
        name="down"
        className="size-4 transition-transform group-open:rotate-180"
      />
    </summary>
    <div className="mt-2">{children}</div>
  </details>
)

/** English text by a student or an example, with its own line breaks. */
export function EnglishText({ title, text }: { title?: string; text: string }) {
  return (
    <section>
      {title && <h3 className="mb-2 font-semibold">{title}</h3>}
      <p lang="en" className="leading-relaxed break-words whitespace-pre-line">
        {text}
      </p>
    </section>
  )
}
