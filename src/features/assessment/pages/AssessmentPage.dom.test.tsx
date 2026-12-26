// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { AppError } from '../../../shared/errors/app-error'
import { AssessmentReviewPage } from './AssessmentReviewPage'
import { StudentAssessmentPage } from './StudentAssessmentPage'
const id = '11111111-1111-4111-8111-111111111111',
  itemId = '22222222-2222-4222-8222-222222222222'
const envelope = (data: unknown) => ({
  data,
  meta: { request_id: 'synthetic', api_version: 'v1' },
})
const question = () => ({
  session_id: id,
  exam_question_id: itemId,
  sequence_no: 1,
  question_type: 'MULTIPLE_CHOICE',
  prompt: { text: 'Choose the suitable word.' },
  options: [
    { option_key: 'A', text: 'One', display_order: 1 },
    { option_key: 'B', text: 'Two', display_order: 2 },
  ],
  expires_at: new Date(Date.now() + 60000).toISOString(),
  server_time: new Date().toISOString(),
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
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
it.each(['VERIFIED', 'ACTIVE'])(
  'recovers failed current-attempt discovery for %s without a new admission',
  async (status) => {
    let reads = 0
    const request = vi.fn().mockImplementation(async (path: string) => {
      if (path === 'assessment/current') {
        if (++reads === 1)
          throw new AppError(
            'retryable-dependency',
            'private discovery failure',
          )
        return envelope({ session_id: id, status })
      }
      if (path.startsWith('assessment/next-question'))
        return envelope(
          status === 'ACTIVE'
            ? question()
            : { session_id: id, status, complete: true },
        )
      if (path === 'assessment/event')
        return envelope({ session_id: id, recorded: true })
      if (path.startsWith('assessment/result/')) return envelope(result())
      throw new Error('Unexpected test request')
    })
    const user = userEvent.setup()
    render(<StudentAssessmentPage request={request} locale="en" />)
    const recovery = await screen.findByRole('button', {
      name: 'Reload the test',
    })
    expect(
      (
        screen.getByRole('button', {
          name: 'Start placement',
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true)
    await user.click(recovery)
    if (status === 'ACTIVE') {
      await screen.findByText('Choose the suitable word.')
      await waitFor(() =>
        expect(
          request.mock.calls.filter((call) => call[0] === 'assessment/event'),
        ).toHaveLength(1),
      )
    } else await screen.findByText(/Your lessons follow/)
    expect(reads).toBe(2)
    expect(
      request.mock.calls.some((call) => call[0] === 'assessment/start'),
    ).toBe(false)
  },
)
it('runs the student flow with server acknowledgments and safe projected content', async () => {
  const request = vi.fn().mockImplementation(async (path: string) => {
    if (path === 'assessment/current') return envelope({ session_id: null })
    if (path === 'assessment/start')
      return envelope({ session_id: id, status: 'ACTIVE' })
    if (path.startsWith('assessment/next-question'))
      return envelope({ ...question(), answer_key: { private: 'hidden' } })
    if (path === 'assessment/answer')
      return envelope({
        session_id: id,
        exam_question_id: itemId,
        accepted: true,
        answer_revision_no: 1,
        session_status: 'SUBMITTED',
      })
    if (path === 'assessment/finish') return envelope(result())
    throw new Error('Unexpected test request')
  })
  const user = userEvent.setup()
  render(<StudentAssessmentPage request={request} locale="en" />)
  await waitFor(() =>
    expect(
      (
        screen.getByRole('button', {
          name: 'Start placement',
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false),
  )
  await user.click(screen.getByRole('button', { name: 'Start placement' }))
  expect(await screen.findByText('Choose the suitable word.')).toBeDefined()
  expect(
    (screen.getByRole('button', { name: 'Answer' }) as HTMLButtonElement)
      .disabled,
  ).toBe(true)
  await user.click(screen.getByRole('radio', { name: 'Two' }))
  await user.click(screen.getByRole('button', { name: 'Answer' }))
  expect(await screen.findByText(/Your lessons follow/)).toBeDefined()
  expect(screen.queryByText('hidden')).toBeNull()
  const answer = request.mock.calls.find(
    (call) => call[0] === 'assessment/answer',
  )!
  expect(JSON.parse(answer[1].body)).toEqual({
    session_id: id,
    exam_question_id: itemId,
    response: { option_key: 'B' },
    answer_revision_no: 1,
  })
})
it('freezes an uncertain answer and retries exactly the same command/key', async () => {
  let answers = 0
  const request = vi.fn().mockImplementation(async (path: string) => {
    if (path === 'assessment/current')
      return envelope({ session_id: id, status: 'ACTIVE' })
    if (path.startsWith('assessment/next-question')) return envelope(question())
    if (path === 'assessment/answer') {
      if (++answers === 1)
        throw new AppError('retryable-dependency', 'private transport detail')
      return envelope({
        session_id: id,
        exam_question_id: itemId,
        accepted: true,
        answer_revision_no: 1,
        session_status: 'SUBMITTED',
      })
    }
    if (path === 'assessment/finish') return envelope(result())
    throw new Error('Unexpected test request')
  })
  const user = userEvent.setup()
  render(<StudentAssessmentPage request={request} locale="en" />)
  await waitFor(() =>
    expect(
      (
        screen.getByRole('button', {
          name: 'Resume assessment',
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false),
  )
  await user.click(screen.getByRole('button', { name: 'Resume assessment' }))
  await screen.findByRole('radio', { name: 'Two' })
  await user.click(screen.getByRole('radio', { name: 'Two' }))
  await user.click(screen.getByRole('button', { name: 'Answer' }))
  const retry = await screen.findByRole('button', {
    name: 'Retry the same answer',
  })
  expect(
    (
      screen
        .getByRole('radio', { name: 'One' })
        .closest('fieldset') as HTMLFieldSetElement
    ).disabled,
  ).toBe(true)
  expect(screen.queryByText('private transport detail')).toBeNull()
  await user.click(retry)
  await screen.findByText(/Your lessons follow/)
  const commands = request.mock.calls.filter(
    (call) => call[0] === 'assessment/answer',
  )
  expect(commands).toHaveLength(2)
  expect(commands[0][1].body).toBe(commands[1][1].body)
  expect(new Headers(commands[0][1].headers).get('Idempotency-Key')).toBe(
    new Headers(commands[1][1].headers).get('Idempotency-Key'),
  )
})
it('aborts outstanding feature requests when the signed-in view unmounts', async () => {
  let resolve!: (value: unknown) => void
  const request = vi.fn().mockImplementation(
    () =>
      new Promise((done) => {
        resolve = done
      }),
  )
  const view = render(<StudentAssessmentPage request={request} locale="en" />)
  const signal = request.mock.calls[0][1].signal as AbortSignal
  view.unmount()
  expect(signal.aborted).toBe(true)
  await act(async () => resolve(envelope({ session_id: null })))
  expect(request).toHaveBeenCalledOnce()
})
it('waits for authoritative timeout disposition instead of inventing completion in the browser', async () => {
  let resolve!: (value: unknown) => void
  const request = vi.fn().mockImplementation(async (path: string) => {
    if (path === 'assessment/current')
      return envelope({ session_id: id, status: 'ACTIVE' })
    if (path.startsWith('assessment/next-question'))
      return envelope({
        ...question(),
        expires_at: new Date().toISOString(),
        server_time: new Date().toISOString(),
      })
    if (path === 'assessment/finish')
      return new Promise((done) => {
        resolve = done
      })
    throw new Error('Unexpected test request')
  })
  const user = userEvent.setup()
  render(<StudentAssessmentPage request={request} locale="en" />)
  await waitFor(() =>
    expect(
      (
        screen.getByRole('button', {
          name: 'Resume assessment',
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false),
  )
  await user.click(screen.getByRole('button', { name: 'Resume assessment' }))
  await waitFor(() =>
    expect(
      request.mock.calls.some((call) => call[0] === 'assessment/finish'),
    ).toBe(true),
  )
  expect(screen.queryByText('Placement result', { exact: true })).toBeNull()
  await act(async () =>
    resolve(envelope({ ...result('FLAGGED_FOR_REVIEW'), timed_out: true })),
  )
  expect(
    await screen.findByText(/The administrator looks at it first/),
  ).toBeDefined()
  expect(screen.queryByText(/Your lessons follow/)).toBeNull()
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
it('shows unavailable configuration safely and offers retry without mock success', async () => {
  const request = vi
    .fn()
    .mockRejectedValue(
      new AppError('retryable-dependency', 'private configuration payload'),
    )
  render(<StudentAssessmentPage request={request} locale="vi-VN" />)
  // The microphone notice of a browser without speech recognition is separate.
  await screen.findByRole('button', { name: 'Tải lại bài' })
  expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
  expect(screen.queryByText('private configuration payload')).toBeNull()
  expect(screen.queryByText('Đã xác minh', { exact: true })).toBeNull()
})
it('tells an excused Student that no placement test is needed', async () => {
  const request = vi
    .fn()
    .mockResolvedValue(
      envelope({ session_id: null, placement_state: 'OVERRIDDEN' }),
    )
  render(<StudentAssessmentPage request={request} locale="en" />)
  await screen.findByText(/You do not need this test/)
  expect(screen.queryByRole('button', { name: 'Start placement' })).toBeNull()
})
it('keeps the answered question on the screen until the next one is here', async () => {
  let asked = 0
  let deliver = (_next: unknown) => {}
  const request = vi.fn().mockImplementation(async (path: string) => {
    if (path === 'assessment/current')
      return envelope({ session_id: id, status: 'ACTIVE' })
    if (path.startsWith('assessment/next-question'))
      return ++asked === 1
        ? envelope(question())
        : new Promise((resolve) => (deliver = resolve))
    if (path === 'assessment/answer')
      return envelope({
        session_id: id,
        exam_question_id: itemId,
        accepted: true,
        answer_revision_no: 1,
        session_status: 'ACTIVE',
      })
    return envelope({ session_id: id, recorded: true })
  })
  const user = userEvent.setup()
  render(<StudentAssessmentPage request={request} locale="en" />)
  await waitFor(() =>
    expect(
      screen
        .getByRole('button', { name: 'Resume assessment' })
        .hasAttribute('disabled'),
    ).toBe(false),
  )
  await user.click(screen.getByRole('button', { name: 'Resume assessment' }))
  await user.click(await screen.findByRole('radio', { name: 'Two' }))
  await user.click(screen.getByRole('button', { name: 'Answer' }))
  await waitFor(() => expect(asked).toBe(2))
  expect(screen.getByText('Choose the suitable word.')).toBeDefined()
  expect(screen.queryByRole('button', { name: 'Resume assessment' })).toBeNull()
  await act(async () =>
    deliver(
      envelope({
        ...question(),
        exam_question_id: '33333333-3333-4333-8333-333333333333',
        sequence_no: 2,
        prompt: { text: 'The second question.' },
      }),
    ),
  )
  expect(await screen.findByText('The second question.')).toBeDefined()
  expect(
    screen
      .getAllByRole('radio')
      .some((box) => (box as HTMLInputElement).checked),
  ).toBe(false)
})
