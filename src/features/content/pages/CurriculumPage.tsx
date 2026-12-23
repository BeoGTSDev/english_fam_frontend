import { useCallback, useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { Confirm } from '../../../shared/ui/Confirm'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  fieldClass,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { createContentApi } from '../api/content-api'
import { contentCopy, contentError } from '../content.copy'

export function CurriculumPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = contentCopy(locale)
  const t = c.curriculum
  const language = languageOf(locale)
  const api = useMemo(() => createContentApi(request), [request])
  const versions = useLoad(
    'curriculum',
    useCallback((signal: AbortSignal) => api.curricula(signal), [api]),
  )
  const command = useCommand((error) => contentError(error, c))
  const [gradeIndex, setGradeIndex] = useState(0)
  const [asking, setAsking] = useState(false)
  const version = versions.value?.[0]
  const grade = version?.grades[gradeIndex]
  const draft = version?.status === 'DRAFT'

  return (
    <section aria-label={t.title} className="space-y-6">
      <PageHeader title={t.title} intro={t.intro} />
      <div className="sticky top-16 z-10 lg:top-4">
        {command.notice && <Alert tone="success">{command.notice}</Alert>}
        {command.error && <Alert tone="danger">{command.error}</Alert>}
      </div>
      {version && grade ? (
        <>
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-semibold">
                {version.name[language]}
              </h3>
              <Badge tone={draft ? 'warning' : 'success'}>
                {c.status[version.status]}
              </Badge>
            </div>
            {draft &&
              (asking ? (
                <Confirm
                  question={t.confirm}
                  yes={t.yes}
                  no={c.cancel}
                  busy={command.busy}
                  onCancel={() => setAsking(false)}
                  onConfirm={() =>
                    void command
                      .run(
                        'approve',
                        version.versionId,
                        async (key) =>
                          void (await api.approveCurriculum(
                            version.versionId,
                            key,
                          )),
                        t.done,
                      )
                      .then(() => {
                        setAsking(false)
                        versions.reload()
                      })
                  }
                />
              ) : (
                <Button icon="check" onClick={() => setAsking(true)}>
                  {t.approve}
                </Button>
              ))}
          </Card>
          <div className="sm:max-w-xs">
            <Field label={t.grade}>
              <select
                className={fieldClass}
                value={gradeIndex}
                onChange={(event) => setGradeIndex(Number(event.target.value))}
              >
                {version.grades.map((item, index) => (
                  <option key={item.title.en} value={index}>
                    {item.title[language]}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          {(grade.number ?? 0) >= 10 && (
            <p className="text-ink-soft">{t.note}</p>
          )}
          <ol className="space-y-3">
            {grade.outcomes.map((outcome) => (
              <li key={outcome.code}>
                <Card>
                  <p className="font-medium">{outcome.statement[language]}</p>
                  <p className="mt-2 text-sm text-ink-soft">
                    {t.skills}:{' '}
                    {outcome.skills.map((skill) => skill[language]).join(' · ')}
                  </p>
                </Card>
              </li>
            ))}
          </ol>
        </>
      ) : versions.value ? (
        <EmptyState icon="book" title={t.empty} />
      ) : versions.failed ? (
        <LoadFailed
          message={c.failed}
          retry={c.retry}
          onRetry={versions.reload}
        />
      ) : (
        <Loading label={c.loading} />
      )}
    </section>
  )
}
