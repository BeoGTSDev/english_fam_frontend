import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useRepeat } from '../../../shared/hooks/useRepeat'
import { languageOf } from '../../../shared/i18n/language'
import { gradeName } from '../../../shared/i18n/school-grade'
import { FirstFew, List, Row } from '../../../shared/ui/List'
import { Badge } from '../../../shared/ui/ui'
import { createAssessmentApi } from '../api/assessment-api'
import type { AssessmentCopy } from '../assessment.copy'
import type { LiveAssessment, LivePictures } from '../assessment.types'

const minutes = (from: string, to: string) =>
  Math.max(0, Math.ceil((Date.parse(to) - Date.parse(from)) / 60_000))
/** Nothing is asked for while this page is in the background. */
const seen = () => document.visibilityState === 'visible'

function Pictures({
  request,
  test,
  c,
}: {
  request: AuthorizedApiRequest
  test: LiveAssessment
  c: AssessmentCopy
}) {
  const [pictures, setPictures] = useState<LivePictures | null>(null)
  useRepeat(
    useCallback(
      async (signal: AbortSignal) => {
        if (!seen()) return
        const value = await createAssessmentApi(request, signal).watch(
          test.session_id,
        )
        if (!signal.aborted) setPictures(value)
      },
      [request, test.session_id],
    ),
    3000,
  )
  return (
    <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
      {(['screen', 'camera'] as const).map((kind) => (
        <figure key={kind} className="min-w-0">
          <figcaption className="mb-1 text-sm text-ink-soft">
            {c.live[kind]}
          </figcaption>
          {pictures?.[kind] ? (
            <img
              src={pictures[kind]}
              alt={`${c.live[kind]}: ${test.student_name}`}
              className="w-full rounded-xl border border-line-soft"
            />
          ) : (
            <p className="rounded-xl bg-hover p-4 text-ink-soft">
              {test[`${kind}_on`] ? c.live.loading : c.live.off}
            </p>
          )}
        </figure>
      ))}
    </div>
  )
}

/** The placement tests that students are taking right now. */
export function LiveTests({
  request,
  locale,
  c,
}: {
  request: AuthorizedApiRequest
  locale: string
  c: AssessmentCopy
}) {
  const [tests, setTests] = useState<LiveAssessment[]>([])
  const [open, setOpen] = useState('')
  useRepeat(
    useCallback(
      async (signal: AbortSignal) => {
        if (!seen()) return
        const value = await createAssessmentApi(request, signal).live()
        if (!signal.aborted) setTests(value)
      },
      [request],
    ),
    5000,
  )
  if (!tests.length) return null
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{c.live.title}</h2>
      <List>
        {tests.map((test) => {
          const answered = test.questions.filter((q) => q.correct !== null)
          const right = answered.filter((q) => q.correct).length
          const signs = test.events.filter((event) => event.scorable)
          const now = test.questions[0]
          return (
            <Row
              key={test.session_id}
              title={test.student_name}
              note={[
                test.school_grade &&
                  gradeName(test.school_grade, languageOf(locale)),
                now && `${c.question} ${now.sequence_no}`,
                `${c.remaining} ${c.minutes(minutes(test.server_time, test.expires_at))}`,
              ]
                .filter(Boolean)
                .join(' · ')}
              end={
                signs.length > 0 && (
                  <Badge tone="warning">{c.live.signs(signs.length)}</Badge>
                )
              }
              expanded={open === test.session_id}
              onClick={() =>
                setOpen(open === test.session_id ? '' : test.session_id)
              }
            >
              {open === test.session_id && (
                <div className="space-y-5">
                  <Pictures request={request} test={test} c={c} />
                  <p>
                    {c.score(right, answered.length)}
                    {now?.correct === null &&
                      ` · ${c.live.since(minutes(now.delivered_at, test.server_time))}`}
                  </p>
                  {signs.length > 0 && (
                    <ul className="list-disc pl-5 text-warning">
                      {signs.slice(0, 5).map((event) => (
                        <li key={event.received_at}>
                          {new Date(event.received_at).toLocaleTimeString(
                            locale,
                            { timeStyle: 'short' },
                          )}{' '}
                          ·{' '}
                          {c.events[
                            event.event_type as keyof typeof c.events
                          ] ?? event.event_type}
                        </li>
                      ))}
                    </ul>
                  )}
                  <FirstFew items={test.questions} few={5} more={c.live.more}>
                    {(shown) => (
                      <List plain>
                        {shown.map((q) => (
                          <Row
                            key={q.sequence_no}
                            title={
                              <span className="whitespace-pre-line">
                                {q.sequence_no}. {q.text}
                              </span>
                            }
                            note={[
                              `${c.skills[q.domain] ?? q.domain}, ${c.level.toLowerCase()} ${q.level}`,
                              q.script && `“${q.script}”`,
                              q.answer && `${c.live.chose} ${q.answer}`,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                            end={
                              <Badge
                                tone={
                                  q.correct === null
                                    ? 'neutral'
                                    : q.correct
                                      ? 'success'
                                      : 'danger'
                                }
                              >
                                {q.correct === null
                                  ? c.live.doing
                                  : q.correct
                                    ? c.live.right
                                    : c.live.wrong}
                              </Badge>
                            }
                          />
                        ))}
                      </List>
                    )}
                  </FirstFew>
                </div>
              )}
            </Row>
          )
        })}
      </List>
    </section>
  )
}
