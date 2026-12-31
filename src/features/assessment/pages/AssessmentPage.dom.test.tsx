// @vitest-environment jsdom
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AppError } from '../../../shared/errors/app-error'
import { AssessmentReviewPage } from './AssessmentReviewPage'
import { StudentAssessmentPage } from './StudentAssessmentPage'
import { TestSessionsPage } from './TestSessionsPage'
const id = '11111111-1111-4111-8111-111111111111',
  itemId = '22222222-2222-4222-8222-222222222222',
  planId = '33333333-3333-4333-8333-333333333333'
const envelope = (data: unknown) => ({
  data,
  meta: { request_id: 'synthetic', api_version: 'v1' },
})
const result = (status = 'VERIFIED') => ({
  session_id: id,
  status,
  integrity_state: status === 'VERIFIED' ? 'CLEAR' : 'FLAGGED_FOR_REVIEW',
  ability_verified: status === 'VERIFIED',
  skip_allowed: status === 'VERIFIED',
  review_required: status === 'FLAGGED_FOR_REVIEW',
  timed_out: false,
  calculated_at: new Date().toISOString(),
  domains: [
    {
      domain: 'VOCABULARY',
      raw_score: 2,
      answered_count: 4,
      delivered_count: 4,
      normalized_score: 0.5,
      difficulty_level: 6,
      ability_band: 'A2.1',
      confidence_status: 'HIGH',
      coverage_complete: true,
    },
  ],
})
const inMinutes = (minutes: number) =>
  new Date(Date.now() + minutes * 60_000).toISOString()
const planned = () => ({
  id: planId,
  name: 'January test',
  opens_at: inMinutes(-1),
  last_entry_at: inMinutes(14),
  duration_minutes: 75,
  student_id: itemId,
  student_name: 'Synthetic Learner',
  running: false,
  server_time: inMinutes(0),
})
const question = (n: number) => ({
  id: itemId.slice(0, -1) + n,
  domain: 'VOCABULARY',
  prompt: { text: `Question text ${n}` },
  options: [
    { option_key: 'A', text: 'One' },
    { option_key: 'B', text: 'Two' },
  ],
})
const body = (call: unknown[]) =>
  JSON.parse((call[1] as { body: string }).body) as Record<string, unknown>
const callsTo = (request: ReturnType<typeof vi.fn>, path: string) =>
  request.mock.calls.filter((call) => call[0] === path && call[1]?.body)

/** A computer that shares its camera and screen, without real devices. */
function track() {
  return Object.assign(new EventTarget(), {
    stop: vi.fn(),
    getSettings: () => ({ displaySurface: 'monitor' }),
  })
}
const stream = (own: ReturnType<typeof track>) => ({
  getTracks: () => [own],
  getVideoTracks: () => [own],
})
let screenTrack: ReturnType<typeof track>
beforeEach(() => {
  screenTrack = track()
  vi.stubGlobal('navigator', {
    ...navigator,
    userAgent: 'test',
    language: 'en',
    mediaDevices: {
      getUserMedia: async () => stream(track()),
      getDisplayMedia: async () => stream(screenTrack),
    },
  })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      onend?: () => void
    },
  )
  vi.stubGlobal('speechSynthesis', {
    getVoices: () => [],
    cancel: () => {},
    resume: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    speak: (words: { onend?: () => void }) =>
      window.setTimeout(() => words.onend?.()),
  })
  vi.stubGlobal(
    'webkitSpeechRecognition',
    class {
      onresult?: (event: unknown) => void
      onend?: () => void
      start() {
        window.setTimeout(() => {
          this.onresult?.({ results: [[{ transcript: 'hello' }]] })
          this.onend?.()
        })
      }
      stop() {}
      abort() {}
    },
  )
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

/** The server of one student with one planned test. */
const server = (own: Record<string, () => unknown> = {}) =>
  vi.fn().mockImplementation(async (path: string) => {
    if (own[path]) return envelope(await own[path]())
    if (path === 'test-sessions') return envelope({ items: [planned()] })
    if (path === 'assessment/current')
      return envelope({ session_id: null, placement_state: 'REQUIRED' })
    if (path === 'test-sessions/share')
      return envelope({
        state: 'OK',
        viewers: [],
        exam_session_id: null,
        expires_at: null,
        server_time: null,
      })
    if (path === 'assessment/start')
      return envelope({ session_id: id, status: 'ACTIVE' })
    if (path === 'test-sessions/paper')
      return envelope({
        session_id: id,
        name: 'January test',
        expires_at: inMinutes(75),
        server_time: inMinutes(0),
        questions: [question(1), question(2)],
        answers: [],
      })
    if (path === 'assessment/finish')
      return envelope(result('FLAGGED_FOR_REVIEW'))
    return envelope({ url: null })
  })
const enter = async (user: ReturnType<typeof userEvent.setup>) => {
  for (const name of [/^Speaker/, /^Microphone/, /^Camera/, /^Screen/])
    await user.click(await screen.findByRole('button', { name }))
  const start = screen.getByRole('button', { name: 'Start the test' })
  await waitFor(() => expect(start).toHaveProperty('disabled', false))
  await user.click(start)
  await screen.findByText('Question text 1')
}

it('starts only with everything shared, saves each answer and hands in', async () => {
  const request = server()
  const user = userEvent.setup()
  render(<StudentAssessmentPage request={request} locale="en" />)
  expect(
    await screen.findByRole('button', { name: 'Start the test' }),
  ).toHaveProperty('disabled', true)
  await enter(user)
  await user.click(screen.getByRole('radio', { name: 'Two' }))
  await waitFor(() =>
    expect(callsTo(request, 'test-sessions/answers')).toHaveLength(1),
  )
  expect(body(callsTo(request, 'test-sessions/answers')[0]!)).toMatchObject({
    id: question(1).id,
    response: { option_key: 'B' },
  })
  await user.click(screen.getByRole('button', { name: 'Hand in' }))
  const dialog = within(await screen.findByRole('dialog'))
  dialog.getByText('1 question without an answer')
  await user.click(dialog.getByRole('button', { name: 'Hand in' }))
  await screen.findByText('Handed in')
  expect(screenTrack.stop).toHaveBeenCalled()
})

it('hides the questions while the screen is not shared', async () => {
  const user = userEvent.setup()
  render(<StudentAssessmentPage request={server()} locale="en" />)
  await enter(user)
  screenTrack.dispatchEvent(new Event('ended'))
  await screen.findByText('You stopped sharing')
  expect(screen.queryByText('Question text 1')).toBeNull()
})

it('keeps an answer that could not be sent, and does not hand in without it', async () => {
  let isOnline = false
  const request = server({
    'test-sessions/answers': () => {
      if (!isOnline) throw new AppError('retryable-dependency', 'offline')
      return {}
    },
  })
  const user = userEvent.setup()
  render(<StudentAssessmentPage request={request} locale="en" />)
  await enter(user)
  await user.click(screen.getByRole('radio', { name: 'One' }))
  await screen.findByText(/No network/)
  await user.click(screen.getByRole('button', { name: 'Hand in' }))
  const dialog = within(await screen.findByRole('dialog'))
  await user.click(dialog.getByRole('button', { name: 'Hand in' }))
  await dialog.findByRole('alert')
  expect(callsTo(request, 'assessment/finish')).toHaveLength(0)
  isOnline = true
  await user.click(dialog.getByRole('button', { name: 'Hand in' }))
  await screen.findByText('Handed in')
})

it('asks for a computer on a device that cannot share its screen', async () => {
  vi.stubGlobal('navigator', { ...navigator, mediaDevices: {} })
  render(<StudentAssessmentPage request={server()} locale="en" />)
  await screen.findByText(/on a computer with a camera/)
  expect(screen.queryByRole('button', { name: 'Start the test' })).toBeNull()
})

it('shows the published result once no test is planned', async () => {
  const request = server({
    'test-sessions': () => ({ items: [] }),
    'assessment/current': () => ({ session_id: id, status: 'VERIFIED' }),
    [`assessment/result/${id}`]: () => result(),
  })
  render(<StudentAssessmentPage request={request} locale="en" />)
  await screen.findByText('Level 6')
})

it('tells an excused Student that no placement test is needed', async () => {
  const request = server({
    'test-sessions': () => ({ items: [] }),
    'assessment/current': () => ({
      session_id: null,
      placement_state: 'OVERRIDDEN',
    }),
  })
  render(<StudentAssessmentPage request={request} locale="en" />)
  expect((await screen.findByRole('link')).getAttribute('href')).toBe('#/path')
})

it('offers another try when loading fails, without private details', async () => {
  const request = server({
    'test-sessions': () => {
      throw new AppError('retryable-dependency', 'private detail')
    },
  })
  render(<StudentAssessmentPage request={request} locale="en" />)
  await screen.findByRole('button', { name: 'Try again' })
  expect(screen.queryByText(/private detail/)).toBeNull()
})

it('renders an Admin review with bounded evidence and an audited decision', async () => {
  const flagged = result('FLAGGED_FOR_REVIEW')
  const request = vi.fn().mockImplementation(async (path: string) => {
    if (path.startsWith('admin/assessment-reviews?'))
      return {
        data: [
          {
            session_id: id,
            student_id: itemId,
            student_name: 'Synthetic Learner',
            status: 'FLAGGED_FOR_REVIEW',
          },
        ],
        meta: { next_cursor: null },
      }
    if (path.endsWith('/verify')) {
      flagged.status = 'VERIFIED'
      flagged.ability_verified = true
      flagged.skip_allowed = true
      flagged.review_required = false
      return envelope(result())
    }
    return envelope({
      ...flagged,
      student_id: itemId,
      student_name: 'Synthetic Learner',
      integrity_score: 80,
      events: [
        {
          event_type: 'WINDOW_DEPARTURE',
          received_at: new Date().toISOString(),
          scorable: true,
        },
      ],
    })
  })
  const user = userEvent.setup()
  render(<AssessmentReviewPage request={request} locale="en" />)
  await screen.findByText('Synthetic Learner')
  await user.click(
    screen.getByRole('button', { name: 'Open review: Synthetic Learner' }),
  )
  await screen.findByRole('textbox', { name: /^Why/ })
  await user.type(
    screen.getByRole('textbox', { name: /^Why/ }),
    'Reviewed the synthetic evidence.',
  )
  await user.click(screen.getByRole('button', { name: 'Accept the result' }))
  await screen.findByText('Accepted')
  const command = request.mock.calls.find((call) =>
    call[0].endsWith('/verify'),
  )!
  expect(JSON.parse(command[1].body)).toEqual({
    reason: 'Reviewed the synthetic evidence.',
  })
  expect(new Headers(command[1].headers).get('Idempotency-Key')).toBeTruthy()
})

it('locks a form only after asking, and sends the step once', async () => {
  let isLocked = false
  const times = {
    id: planId,
    name: 'January test',
    opens_at: inMinutes(60),
    last_entry_at: inMinutes(75),
    duration_minutes: 75,
    rejoin_minutes: 10,
    cancelled_at: null,
    published_at: null,
  }
  const request = vi
    .fn()
    .mockImplementation(async (path: string, init?: RequestInit) => {
      const locked_at = isLocked ? inMinutes(0) : null
      if (path === 'admin/test-sessions')
        return envelope({
          items: [{ ...times, locked_at, students: 1, begun: 0, running: 0 }],
          space: { used: 0, all: 1000 },
        })
      if (path.endsWith('/lock')) {
        isLocked = JSON.parse(String(init?.body)).locked
        return envelope({})
      }
      if (init?.method === 'PUT') return envelope({ id: planId })
      if (path.endsWith('/live')) return envelope({ students: [] })
      return envelope({
        ...times,
        locked_at,
        form_rules: {
          kind: 'GRADE',
          counts: { VOCABULARY: 1 },
          easier: 25,
          harder: 25,
          per_topic: 2,
          skip_met: true,
        },
        forms: [
          {
            id,
            base_level: 2,
            minutes: 1,
            shortages: [],
            questions: [
              {
                version_id: itemId,
                domain: 'VOCABULARY',
                level: 2,
                text: 'Form question',
                script: null,
                options: [],
                right: ['cat'],
              },
            ],
          },
        ],
        students: [
          {
            student_id: id,
            student_name: 'An',
            form_id: id,
            exam_session_id: null,
            status: null,
            expires_at: null,
            answered: 0,
            correct: 0,
            asked: 1,
            at_question: null,
            warnings: 0,
            decision: null,
            decision_reason: null,
            domains: [],
            answers: [],
          },
        ],
        log: [],
      })
    })
  const user = userEvent.setup()
  render(<TestSessionsPage request={request} locale="en" />)
  await user.click(await screen.findByRole('button', { name: /January test/ }))
  await user.click(await screen.findByRole('button', { name: 'Lock the form' }))
  const lock = `admin/test-sessions/${planId}/lock`
  expect(callsTo(request, lock)).toHaveLength(0)
  await user.click(screen.getByRole('button', { name: 'Yes, lock it' }))
  await screen.findByText('Ready')
  expect(callsTo(request, lock)).toHaveLength(1)
  expect(body(callsTo(request, lock)[0]!)).toEqual({ locked: true })

  // Another time keeps the form, and leaves it locked.
  await user.click(screen.getByRole('button', { name: 'More actions' }))
  await user.click(screen.getByRole('button', { name: 'Change the time' }))
  expect(screen.queryByText('Questions for each skill')).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await screen.findByText(/still locked/)
  expect(callsTo(request, lock).slice(1).map(body)).toEqual([
    { locked: false },
    { locked: true },
  ])
  const saved = callsTo(request, `admin/test-sessions/${planId}`).find(
    ([, init]) => init?.method === 'PUT',
  )
  expect(body(saved!).form_rules).toMatchObject({ counts: { VOCABULARY: 1 } })
})
