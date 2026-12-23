import type { AppLanguage } from '../../../shared/i18n/language'
import type { LessonSection } from '../content.types'

/** English is what is being learned, so it always comes first in the examples. */
export function LessonBody({
  sections,
  language,
}: {
  sections: LessonSection[]
  language: AppLanguage
}) {
  return (
    <div className="space-y-5">
      {sections.map((section) => (
        <section
          key={section.heading.en}
          className="rounded-2xl border border-line-soft p-5"
        >
          <h3 className="text-lg font-semibold">{section.heading[language]}</h3>
          <p className="mt-2 whitespace-pre-line">{section.body[language]}</p>
          <ul className="mt-4 space-y-2">
            {section.examples.map((example) => (
              <li
                key={example.en}
                className="rounded-xl border-l-4 border-cyan bg-brand-subtle px-4 py-3"
              >
                <p lang="en" className="font-semibold">
                  {example.en}
                </p>
                <p lang="vi" className="text-ink-soft">
                  {example.vi}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
