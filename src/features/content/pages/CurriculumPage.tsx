import { useCallback, useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { Confirm } from '../../../shared/ui/Confirm'
import { List, Row } from '../../../shared/ui/List'
import { Select } from '../../../shared/ui/Select'
import {
  Alert,
  Badge,
  Button,
  EmptyState,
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
  /** The goals of the grade under the skills they belong to. */
  const groups = new Map<string, NonNullable<typeof grade>['outcomes']>()
  for (const outcome of grade?.outcomes ?? []) {
    const skills = outcome.skills.map((skill) => skill[language]).join(' · ')
    groups.set(skills, [...(groups.get(skills) ?? []), outcome])
  }

  return (
    <section aria-label={t.title} className="max-w-2xl space-y-4">
      <PageHeader title={t.title} />
      <div className="sticky top-16 z-10 lg:top-4">
        {command.notice && <Alert tone="success">{command.notice}</Alert>}
        {command.error && <Alert tone="danger">{command.error}</Alert>}
      </div>
      {version && grade ? (
        <>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-soft">
            {version.name[language]}
            <Badge plain tone={draft ? 'warning' : 'success'}>
              {c.status[version.status]}
            </Badge>
          </p>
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
              <Button
                className="w-full sm:w-auto"
                onClick={() => setAsking(true)}
              >
                {t.approve}
              </Button>
            ))}
          <div className="sm:max-w-xs">
            <Select
              hideLabel
              label={t.grade}
              options={version.grades.map((item, index) => ({
                value: String(index),
                text: item.title[language],
              }))}
              value={String(gradeIndex)}
              onChange={(value) => setGradeIndex(Number(value))}
            />
          </div>
          {(grade.number ?? 0) >= 10 && (
            <p className="text-ink-soft">{t.note}</p>
          )}
          {[...groups].map(([skills, outcomes]) => (
            <section key={skills} className="space-y-2">
              <h3 className="font-semibold">{skills}</h3>
              <List>
                {outcomes.map((outcome) => (
                  <Row key={outcome.code} title={outcome.statement[language]} />
                ))}
              </List>
            </section>
          ))}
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
