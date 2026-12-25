import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useCommand } from '../../../shared/hooks/useCommand'
import { addDays, shortDate, weekNumber } from '../../../shared/i18n/week'
import { download } from '../../../shared/ui/download'
import { Icon } from '../../../shared/ui/Icon'
import { FirstFew, List, Row } from '../../../shared/ui/List'
import { Stats } from '../../../shared/ui/Stats'
import {
  Alert,
  Badge,
  Button,
  buttonClass,
  Card,
  Field,
  fieldClass,
  type Tone,
} from '../../../shared/ui/ui'
import {
  isFilled,
  reportForm,
  startAnswers,
  type Answers,
} from '../report/report-form'
import { reportWord, weekNumbers } from '../report/report-word'
import type { ReportStatus, Week, WeekApi } from '../week-api'
import { weekProblem, type WeekCopy } from '../week.copy'
import { ReportFields } from './ReportFields'

export const statusTone: Record<ReportStatus, Tone> = {
  OPEN: 'neutral',
  HANDED_IN: 'success',
  HANDED_IN_LATE: 'warning',
  MISSING: 'danger',
}
const wordType =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const largestFile = 1_400_000

const base64 = async (file: File) => {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let text = ''
  // In pieces: one call cannot take that many arguments.
  for (let at = 0; at < bytes.length; at += 0x8000)
    text += String.fromCharCode(...bytes.subarray(at, at + 0x8000))
  return btoa(text)
}

/** The student writes and hands in, a parent comments, an Admin reads. */
export function ReportSection({
  week,
  api,
  role,
  onChanged,
  onOpen,
  locale,
  c,
}: {
  week: Week
  api: WeekApi
  role: 'STUDENT' | 'GUARDIAN' | 'ADMIN'
  onChanged: () => void
  /** Opens another week. */
  onOpen: (start: string) => void
  locale: string
  c: WeekCopy
}) {
  const { report, startsOn } = week
  const date = (days: number) =>
    shortDate(locale, addDays(startsOn, days), 'long')
  const handedIn =
    report.status === 'HANDED_IN' || report.status === 'HANDED_IN_LATE'
  const writing =
    role === 'STUDENT' && !report.note && report.handingIn !== 'CLOSED'
  const command = useCommand((error) => weekProblem(error, c))
  const openFile = () =>
    command.run(
      'file',
      startsOn,
      async () => {
        const file = await api.file(startsOn)
        download(new Blob([file.content], { type: wordType }), file.name)
      },
      '',
    )
  return (
    <div
      className={
        week.past.length
          ? 'grid items-start gap-6 lg:grid-cols-[3fr_2fr] lg:gap-8'
          : 'max-w-3xl'
      }
    >
      <div className="min-w-0 space-y-4">
        <Card className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <p className="font-medium">
            {report.note
              ? c.commented
              : handedIn
                ? c.handedIn
                : {
                    NOT_YET: c.opens(date(6)),
                    OPEN: c.openNow,
                    LATE: c.late(date(12)),
                    CLOSED: c.closed,
                  }[report.handingIn]}
          </p>
          {report.status !== 'HANDED_IN' && (
            <Badge tone={statusTone[report.status]}>
              {c.status[report.status]}
            </Badge>
          )}
        </Card>
        <Stats items={weekNumbers(week, c)} />
        {report.note && (
          <Card className="space-y-1">
            <h3 className="text-sm text-ink-soft">
              {c.note}
              {report.notedBy && ` · ${report.notedBy}`}
            </h3>
            <p className="font-medium whitespace-pre-wrap">{report.note}</p>
          </Card>
        )}
        {command.error && <Alert tone="danger">{command.error}</Alert>}
        {writing ? (
          <Writing
            key={startsOn}
            week={week}
            api={api}
            handedIn={handedIn}
            onOpenFile={openFile}
            onChanged={onChanged}
            locale={locale}
            c={c}
          />
        ) : (
          <>
            {report.fileName && (
              <List>
                <Row
                  lead={
                    <Icon name="clipboard" className="size-5 text-action" />
                  }
                  title={report.fileName}
                  end={
                    <Button
                      kind="soft"
                      icon="download"
                      disabled={command.busy}
                      onClick={() => void openFile()}
                    >
                      {c.openFile}
                    </Button>
                  }
                />
              </List>
            )}
            {/* What is still being written stays the student's own. */}
            {report.answers && (role === 'STUDENT' || handedIn) ? (
              <Card>
                <ReportFields
                  sections={reportForm(report.form, locale)}
                  answers={startAnswers(
                    reportForm(report.form, locale),
                    report.answers,
                    [],
                  )}
                  start={startsOn}
                  locale={locale}
                  c={c}
                />
              </Card>
            ) : (
              !report.fileName && (
                <p className="text-ink-soft">{c.notStarted}</p>
              )
            )}
            {role === 'GUARDIAN' && handedIn && !report.note && (
              <Note
                onSend={(note) => api.note(startsOn, note)}
                onDone={onChanged}
                c={c}
              />
            )}
          </>
        )}
      </div>
      {week.past.length > 0 && (
        <section className="min-w-0 space-y-3">
          <h3 className="text-lg font-semibold">{c.past}</h3>
          <FirstFew items={week.past} few={4} more={c.more}>
            {(shown) => (
              <List>
                {shown.map((item) => (
                  <Row
                    key={item.startsOn}
                    title={c.week(weekNumber(item.startsOn))}
                    note={`${shortDate(locale, item.startsOn)} – ${shortDate(locale, addDays(item.startsOn, 6))}${item.noted ? ` · ${c.notedShort}` : ''}`}
                    end={
                      <Badge plain tone={statusTone[item.status]}>
                        {c.status[item.status]}
                      </Badge>
                    }
                    onClick={() => onOpen(item.startsOn)}
                  />
                ))}
              </List>
            )}
          </FirstFew>
        </section>
      )}
    </div>
  )
}

/** What is written saves itself, also after the report was handed in. */
function Writing({
  week,
  api,
  handedIn,
  onOpenFile,
  onChanged,
  locale,
  c,
}: {
  week: Week
  api: WeekApi
  handedIn: boolean
  onOpenFile: () => Promise<unknown>
  onChanged: () => void
  locale: string
  c: WeekCopy
}) {
  const { report, startsOn } = week
  const sections = reportForm(report.form, locale)
  const [answers, setAnswers] = useState<Answers>(() =>
    startAnswers(sections, report.answers, report.goals),
  )
  const [saved, setSaved] = useState(answers)
  const [problem, setProblem] = useState('')
  const picker = useRef<HTMLInputElement>(null)
  const command = useCommand((error) => weekProblem(error, c))
  /** What the server refused; it is not sent again by itself. */
  const [refused, setRefused] = useState<Answers | null>(null)
  const changed = answers !== saved
  const running = useRef<Promise<unknown>>(Promise.resolve())
  const save = async (
    submit: boolean,
    file?: { name: string; content: string } | null,
  ) => {
    setProblem('')
    const sending = command.run(
      'report',
      [startsOn, answers, submit, file?.name],
      () => api.saveReport(startsOn, { answers, submit, file }),
      '',
    )
    running.current = sending
    const done = await sending
    if (done) setSaved(answers)
    else setRefused(answers)
    return done
  }
  const draft = changed && answers !== refused
  const latest = useRef({ save: () => {}, leave: () => {} })
  useEffect(() => {
    latest.current = {
      save: () => void save(handedIn),
      // After a save that still runs, so the newest text stays.
      leave: () => {
        if (draft)
          void running.current.then(() =>
            api
              .saveReport(startsOn, { answers, submit: handedIn })
              .catch(() => {}),
          )
      },
    }
  })
  useEffect(() => {
    if (!draft || command.busy) return
    const timer = setTimeout(() => latest.current.save(), 1500)
    return () => clearTimeout(timer)
  }, [answers, draft, command.busy])
  useEffect(() => () => latest.current.leave(), [])
  const addFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!/\.docx$/i.test(file.name) || file.size > largestFile)
      return setProblem(c.wrongFile)
    const name = file.name.slice(-120)
    const content = await base64(file)
    // Every Word file begins with these letters.
    if (!content.startsWith('UEsDB')) return setProblem(c.wrongFile)
    await running.current
    if (await save(handedIn, { name, content })) onChanged()
  }
  const required = sections.find(
    (section) => section.kind === 'long' && section.required,
  )
  const says = required
    ? Boolean(String(answers[required.key]).trim())
    : isFilled(answers)
  const handIn = async () => {
    if (!report.fileName && !says)
      return setProblem(
        required ? c.nothing.replace('{field}', required.title) : c.nothingYet,
      )
    if (await save(true)) onChanged()
  }
  return (
    <div className="space-y-6">
      <List>
        <Row
          lead={<Icon name="clipboard" className="size-5 text-action" />}
          title={report.fileName ?? c.useWord}
        >
          <div className="flex flex-wrap gap-2">
            {report.fileName ? (
              <>
                <Button
                  kind="soft"
                  icon="download"
                  disabled={command.busy}
                  onClick={() => void onOpenFile()}
                >
                  {c.openFile}
                </Button>
                {(!handedIn || says) && (
                  <Button
                    kind="softDanger"
                    disabled={command.busy}
                    onClick={async () => {
                      if (await save(handedIn, null)) onChanged()
                    }}
                  >
                    {c.removeFile}
                  </Button>
                )}
              </>
            ) : (
              <>
                <Button
                  kind="soft"
                  icon="download"
                  onClick={() =>
                    download(
                      new Blob(
                        [
                          reportWord(
                            week,
                            answers,
                            locale,
                            c,
                          ) as Uint8Array<ArrayBuffer>,
                        ],
                        { type: wordType },
                      ),
                      `${c.fileName}-${weekNumber(startsOn)}-${week.name}.docx`,
                    )
                  }
                >
                  {c.template}
                </Button>
                <label
                  className={`${buttonClass('soft')} cursor-pointer has-focus-visible:outline-2`}
                >
                  <Icon name="plus" className="size-4" />
                  {c.addFile}
                  <input
                    ref={picker}
                    type="file"
                    className="sr-only"
                    accept={`.docx,${wordType}`}
                    disabled={command.busy}
                    onChange={(event) => void addFile(event)}
                  />
                </label>
              </>
            )}
          </div>
        </Row>
      </List>
      <ReportFields
        sections={sections}
        answers={answers}
        start={startsOn}
        onChange={(next) => {
          setProblem('')
          setAnswers(next)
        }}
        locale={locale}
        c={c}
      />
      {(problem || command.error) && (
        <Alert tone="danger">{problem || command.error}</Alert>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {(!handedIn || answers === refused) && (
          <Button
            disabled={command.busy || report.handingIn === 'NOT_YET'}
            onClick={() => void handIn()}
          >
            {handedIn ? c.handInAgain : c.handIn}
          </Button>
        )}
        <p role="status" className="text-sm text-ink-soft">
          {command.busy
            ? c.saving
            : changed
              ? c.unsaved
              : isFilled(saved) && c.draft}
        </p>
      </div>
    </div>
  )
}

function Note({
  onSend,
  onDone,
  c,
}: {
  onSend: (note: string) => Promise<unknown>
  onDone: () => void
  c: WeekCopy
}) {
  const [note, setNote] = useState('')
  const command = useCommand((error) => weekProblem(error, c))
  return (
    <form
      className="space-y-3"
      onSubmit={async (event) => {
        event.preventDefault()
        const text = note.trim()
        if (text && (await command.run('note', text, () => onSend(text), '')))
          onDone()
      }}
    >
      <Field label={c.noteField} hint={c.noteText}>
        <textarea
          className={fieldClass}
          required
          rows={3}
          maxLength={1000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
      {command.error && <Alert tone="danger">{command.error}</Alert>}
      <Button type="submit" disabled={command.busy || !note.trim()}>
        {c.sendNote}
      </Button>
    </form>
  )
}
