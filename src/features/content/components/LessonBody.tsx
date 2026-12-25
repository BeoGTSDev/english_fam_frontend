import type { ReactNode } from 'react'
import type { AppLanguage } from '../../../shared/i18n/language'
import { Speak } from '../../../shared/ui/Speak'
import type { LessonSection } from '../content.types'

/** English is what is being learned, so it always comes first in the examples. */
export function LessonBody({
  sections,
  language,
  listen,
  english = (text) => text,
}: {
  sections: LessonSection[]
  language: AppLanguage
  /** For a student: each part is a card, and this button reads an example. */
  listen?: string
  /** How an English example is drawn. */
  english?: (text: string) => ReactNode
}) {
  return (
    <div className="space-y-5">
      {sections.map((section) => (
        <section
          key={section.heading.en}
          className={
            listen
              ? 'rounded-2xl border border-line-soft bg-surface p-4 sm:p-5'
              : undefined
          }
        >
          <h3 className="text-lg font-semibold">{section.heading[language]}</h3>
          <p className="mt-2 max-w-2xl whitespace-pre-line">
            {section.body[language]}
          </p>
          <ul className="mt-4 space-y-2">
            {section.examples.map((example) => (
              <li
                key={example.en}
                className="flex items-center gap-3 rounded-xl bg-brand-subtle py-2 pr-2 pl-4"
              >
                <div className="min-w-0 grow">
                  <p lang="en" className="font-semibold">
                    {english(example.en)}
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
