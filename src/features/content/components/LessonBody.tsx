import type { AppLanguage } from '../../../shared/i18n/language'
import { Speak } from '../../../shared/ui/Speak'
import type { LessonSection } from '../content.types'

/** English is what is being learned, so it always comes first in the examples. */
export function LessonBody({
  sections,
  language,
  listen,
}: {
  sections: LessonSection[]
  language: AppLanguage
  /** The name of the button that reads an example aloud; none without it. */
  listen?: string
}) {
  return (
    <div className="space-y-5">
      {sections.map((section) => (
        <section
          key={section.heading.en}
          className="rounded-2xl border border-line-soft bg-surface p-5"
        >
          <h3 className="text-lg font-semibold">{section.heading[language]}</h3>
          <p className="mt-2 whitespace-pre-line">{section.body[language]}</p>
          <ul className="mt-4 space-y-2">
            {section.examples.map((example) => (
              <li
                key={example.en}
                className="flex items-center gap-3 rounded-xl border-l-4 border-action bg-brand-subtle px-4 py-3"
              >
                <div className="min-w-0 grow">
                  <p lang="en" className="font-semibold">
                    {example.en}
                  </p>
                  <p lang="vi" className="text-ink-soft">
                    {example.vi}
                  </p>
                </div>
                {listen && <Speak text={example.en} label={listen} />}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
