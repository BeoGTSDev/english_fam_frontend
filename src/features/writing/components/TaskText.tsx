import type { AppLanguage } from '../../../shared/i18n/language'
import type { WritingCopy } from '../writing.copy'
import type { WritingTask } from '../writing.types'

/** The task in English, with Vietnamese help below it. */
export function TaskText({
  task,
  language,
  c,
}: {
  task: WritingTask
  language: AppLanguage
  c: WritingCopy
}) {
  return (
    <div className="space-y-3">
      <div>
        <p lang="en" className="text-lg font-semibold">
          {task.prompt.en}
        </p>
        {language === 'vi' && <p className="text-ink-soft">{task.prompt.vi}</p>}
      </div>
      <div>
        <p className="text-sm font-semibold">{c.hints}</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          {task.hints.map((hint) => (
            <li key={hint.en}>{hint[language]}</li>
          ))}
        </ul>
      </div>
      <p className="text-sm text-ink-soft">
        {c.words(task.minWords, task.maxWords)}
      </p>
    </div>
  )
}

/** English text by a student or an example, with its own line breaks. */
export function EnglishText({ title, text }: { title: string; text: string }) {
  return (
    <section>
      <h3 className="mb-2 font-semibold">{title}</h3>
      <p
        lang="en"
        className="rounded-xl bg-canvas p-4 leading-relaxed break-words whitespace-pre-line"
      >
        {text}
      </p>
    </section>
  )
}
