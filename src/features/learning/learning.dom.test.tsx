// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import { AppError } from '../../shared/errors/app-error'
import { ChoiceQuestion } from './components/ChoiceQuestion'
import { learningCopy } from './learning.copy'
import { LearningPathPage, LessonPage, ReviewPage } from './index'

beforeEach(() => {
  window.scrollTo = () => {}
})
afterEach(() => {
  cleanup()
  window.location.hash = ''
})

type Answer = (body: Record<string, unknown>) => unknown
const server = (answers: Record<string, Answer>) => {
  const calls: { path: string; body: Record<string, unknown> }[] = []
  const request = vi.fn(async (path: string, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${path.replace('student/', '')}`
    const body = JSON.parse(String(init?.body ?? '{}')) as Record<
      string,
      unknown
    >
    calls.push({ path: key, body })
    if (!answers[key]) throw new Error(`Unexpected ${key}`)
    return { data: answers[key](body) }
  }) as unknown as AuthorizedApiRequest
  return { request, calls }
}
const question = (text: string) => ({
  question_version_id: `v-${text}`,
  prompt: { text },
  options: [
    { option_key: 'A', text: `${text} yes` },
    { option_key: 'B', text: `${text} no` },
  ],
})
const lesson = (status: string) => ({
  session_id: 's1',
  status,
  lesson: {
    title_en: 'I can swim',
    title_vi: 'Mình biết bơi',
    summary_en: 'Say what you can do.',
    summary_vi: 'Nói điều bạn làm được.',
    content_payload: {
      sections: [
        {
          heading_en: 'can',
          heading_vi: 'can',
          body_en: 'Body',
          body_vi: 'Nội dung',
          examples: [{ en: 'I can swim.', vi: 'Mình biết bơi.' }],
        },
      ],
    },
  },
})
const marked = (option: unknown) => ({
  correct: option === 'A',
  correct_option_key: 'A',
  explanation: { en: 'Because A.', vi: 'Vì A.' },
})
const open = (request: AuthorizedApiRequest, param: string) =>
  render(<LessonPage request={request} locale="en" param={param} />)

it('keeps practice closed until the lesson has been read', async () => {
  const user = userEvent.setup()
  const { request, calls } = server({
    'GET learning-sessions/s1': () => lesson('IN_PROGRESS'),
    'POST learning-sessions/s1/complete': () => ({}),
  })
  const view = open(request, 's1/quiz')
  expect(
    await screen.findByText('Read the lesson first, then come back here.'),
  ).toBeDefined()
  view.rerender(<LessonPage request={request} locale="en" param="s1" />)
  await user.click(screen.getByRole('button', { name: /I have read it/ }))
  await waitFor(() => expect(window.location.hash).toBe('#/lesson/s1/practice'))
  expect(calls.at(-1)?.path).toBe('POST learning-sessions/s1/complete')
  expect(screen.getByRole('link', { name: 'Quiz' })).toBeDefined()
})

it('leads through a six-step lesson, simpler after two mistakes, and keeps the place', async () => {
  window.localStorage.clear()
  const user = userEvent.setup()
  const pick = (prompt_vi: string) => ({
    kind: 'choose',
    prompt_vi,
    options: [
      { text: 'had', why_vi: 'Vì sao sai.' },
      { text: 'has', right: true },
    ],
    why_vi: 'Vì sao đúng.',
  })
  const { request } = server({
    'GET learning-sessions/s1': () => {
      const value = lesson('IN_PROGRESS')
      return {
        ...value,
        lesson: {
          ...value.lesson,
          words: [
            ['cat', 'con mèo', '🐱'],
            ['dog', 'con chó', '🐶'],
          ].map(([word, meaning_vi, picture]) => ({
            id: word,
            word,
            meaning_vi,
            example_en: `A ${word}.`,
            picture,
          })),
          content_payload: {
            steps: [
              { type: 'warmup', goal_vi: 'Mục tiêu', questions: [] },
              {
                type: 'idea',
                title_vi: 'Ý một',
                explain_vi: 'Giải thích',
                examples: [
                  { en: 'He has.', vi: 'Anh ấy có.', wrong: 'He have.' },
                ],
                checks: [pick('Câu thử')],
                again: {
                  explain_vi: 'Cách dễ hơn',
                  example: { en: 'She has.', vi: 'Cô ấy có.' },
                  question: pick('Câu dễ'),
                },
              },
              {
                type: 'wrap',
                summary_vi: ['Nhớ has'],
                question: {
                  kind: 'type',
                  prompt_vi: 'Gõ từ',
                  answers: ['has'],
                  why_vi: 'Đúng là has.',
                },
              },
            ],
          },
        },
      }
    },
    'POST learning-sessions/s1/complete': () => ({}),
  })
  const view = open(request, 's1')
  const press = (name: string) =>
    user.click(screen.getByRole('button', { name }))
  await screen.findByText('Mục tiêu')
  await press('Continue')
  expect(screen.getByText('He have.')).toBeDefined()
  await press('Continue')
  const miss = async () => {
    await user.click(screen.getByRole('radio', { name: 'had' }))
    await press('Answer')
  }
  await miss()
  expect(screen.getByText('Vì sao sai.')).toBeDefined()
  await miss()
  expect(screen.getByText('Cách dễ hơn')).toBeDefined()
  await user.click(screen.getByRole('radio', { name: 'has' }))
  await press('Answer')
  expect(screen.getByText('Correct!')).toBeDefined()
  await press('Continue')
  view.unmount()

  open(request, 's1')
  await screen.findByText('Nhớ has')
  await press('Continue')
  await user.type(screen.getByRole('textbox'), 'Has.')
  await press('Answer')
  await press('Continue')
  const say = async (meaning: string, word: string) => {
    expect(
      screen.getByText(`How do you say “${meaning}” in English?`),
    ).toBeDefined()
    await user.click(screen.getByRole('radio', { name: word }))
    await press('Answer')
  }
  await say('con mèo', 'dog')
  await say('con mèo', 'dog')
  await press('Continue')
  await say('con chó', 'dog')
  await press('Continue')
  // The missed word comes back once.
  await say('con mèo', 'cat')
  await press('Continue')
  expect(screen.getByText('Ý một')).toBeDefined()
  await press('Go to practice')
  await waitFor(() => expect(window.location.hash).toBe('#/lesson/s1/practice'))
  expect(window.localStorage.getItem('efa.lesson.s1')).toBeNull()
})

it('explains each practice answer and sends an uncertain answer again safely', async () => {
  const user = userEvent.setup()
  let lost = true
  const { request, calls } = server({
    'GET learning-sessions/s1': () => lesson('COMPLETED'),
    'GET learning-sessions/s1/practice': () => ({
      activities: ['one', 'two'].map((id) => ({
        activity_version_id: id,
        question: question(id),
      })),
    }),
    'POST learning-sessions/s1/practice/one': (body) => {
      if (lost) {
        lost = false
        throw new AppError('retryable-dependency', 'private')
      }
      return marked(body.option_key)
    },
    'POST learning-sessions/s1/practice/two': (body) => marked(body.option_key),
  })
  open(request, 's1/practice')
  await screen.findByText('Question 1 of 2')
  const check = () => screen.getByRole('button', { name: 'Answer' })
  expect((check() as HTMLButtonElement).disabled).toBe(true)
  await user.click(screen.getByLabelText('one no'))
  await user.click(check())
  await screen.findByText(/connection was lost/)
  await user.click(check())
  await screen.findByText('Not quite.')
  expect(screen.getByText('Because A.')).toBeDefined()
  const sent = calls.filter((call) => call.path.endsWith('/one'))
  expect(sent[0]!.body.attempt_id).toBe(sent[1]!.body.attempt_id)
  await user.click(screen.getByRole('button', { name: 'Next question' }))
  await user.click(screen.getByLabelText('two yes'))
  await user.click(check())
  await screen.findByText('Correct!')
  await user.click(screen.getByRole('button', { name: 'See how it went' }))
  expect(screen.getByText('1 of 2 correct')).toBeDefined()
  await user.click(screen.getByRole('button', { name: 'Take the quiz' }))
  expect(window.location.hash).toBe('#/lesson/s1/quiz')
})

it('sends the whole quiz once and shows every answer afterwards', async () => {
  const user = userEvent.setup()
  const { request, calls } = server({
    'GET learning-sessions/s1': () => lesson('COMPLETED'),
    'GET learning-sessions/s1/quiz': () => ({
      kind: 'QUIZ',
      mastery_test_opens_at: null,
      last_result: { question_count: 2, correct_count: 1, passed: false },
      questions: ['one', 'two'].map((id) => ({
        activity_version_id: id,
        question: question(id),
      })),
    }),
    'POST learning-sessions/s1/quiz': () => ({
      kind: 'QUIZ',
      question_count: 2,
      correct_count: 2,
      passed: true,
      mastery_test_opens_at: '2027-01-02T00:00:00Z',
      results: ['one', 'two'].map((id) => ({
        activity_version_id: id,
        selected_option_key: 'A',
        ...marked('A'),
      })),
    }),
  })
  open(request, 's1/quiz')
  await screen.findByText('Last time: 1 of 2 correct')
  await user.click(screen.getByLabelText('one yes'))
  expect(screen.getByText('1 question left')).toBeDefined()
  await user.click(screen.getByLabelText('two yes'))
  await user.click(screen.getByRole('button', { name: 'Send my answers' }))
  await screen.findByText('You passed the quiz!')
  expect(screen.getAllByText('Correct!')).toHaveLength(2)
  expect(calls.at(-1)?.body.answers).toEqual([
    { activity_version_id: 'one', option_key: 'A' },
    { activity_version_id: 'two', option_key: 'A' },
  ])
})

it('says so when a lesson has no quiz or cannot be loaded', async () => {
  const { request } = server({
    'GET learning-sessions/s1': () => lesson('COMPLETED'),
    'GET learning-sessions/s1/quiz': () => {
      throw new AppError('not-found', 'private', { code: 'QUIZ_NOT_AVAILABLE' })
    },
  })
  open(request, 's1/quiz')
  await screen.findByText('This lesson has no quiz right now.')
  cleanup()
  open(server({}).request, 's1')
  await screen.findByRole('button', { name: 'Try again' })
})

const step = (id: string, extra: object = {}) => ({
  id,
  skill_id: id,
  domain: 'GRM',
  level: 2,
  title_en: `Lesson ${id}`,
  title_vi: `Bài ${id}`,
  skill_name_en: 'Skill',
  skill_name_vi: 'Kỹ năng',
  mastery_state: 'NOT_LEARNED',
  session_id: null,
  reason_code: 'PROGRESSION',
  status: 'READY',
  ...extra,
})

it('shows the next lesson first, locks later ones and starts a lesson', async () => {
  const user = userEvent.setup()
  const { request, calls } = server({
    'GET roadmap': () => ({
      items: [
        step('1'),
        step('2', { status: 'LOCKED' }),
        ...['3', '4', '5', '6', '7'].map((id) => step(id)),
      ],
      completed: [
        step('0', { session_id: 'old', mastery_state: 'MASTERED' }),
        step('00', { session_id: 'failed', test_passed: false }),
      ],
    }),
    'GET homework': () => ({
      open: [
        {
          id: 'h',
          skill_id: '3',
          lesson_version_id: 'v3',
          title_en: 'Lesson 3',
          title_vi: 'Bài 3',
          domain: 'VOC',
          level: 1,
          due_on: '2027-01-03',
          quiz: null,
          finished_at: null,
          locked: false,
          late: true,
        },
      ],
      finished: [],
    }),
    'POST learning-sessions': () => lesson('IN_PROGRESS'),
  })
  render(<LearningPathPage request={request} locale="en" />)
  await screen.findByRole('button', { name: 'Start' })
  expect(screen.getByText('Opens after the lessons before it')).toBeDefined()
  screen.getByText(/Homework, overdue since/)
  expect(screen.getByText('Lesson 7')).toBeDefined()
  expect(screen.getAllByText('Test not passed yet')).toHaveLength(1)
  await user.click(screen.getByRole('button', { name: 'Start' }))
  await waitFor(() => expect(window.location.hash).toBe('#/lesson/s1'))
  expect(calls.at(-1)?.body).toEqual({ roadmap_item_id: '1' })
  await user.click(
    screen.getByRole('button', { name: /^Open again: Lesson 0,/ }),
  )
  expect(window.location.hash).toBe('#/lesson/old')
})

it('explains a path that is not ready yet', async () => {
  const { request } = server({
    'GET homework': () => ({ open: [], finished: [] }),
    'GET roadmap': () => {
      throw new AppError('not-found', 'private', {
        code: 'ROADMAP_NOT_AVAILABLE',
      })
    },
  })
  render(<LearningPathPage request={request} locale="vi-VN" />)
  await screen.findByText('Lộ trình của bạn chưa sẵn sàng')
})

const day = {
  date: '2027-01-02',
  lessons_completed: 0,
  answers: 0,
  correct_answers: 0,
  texts_handed_in: 0,
  words_answered: 0,
  games_played: 0,
  points: 0,
  goal: 10,
  goal_reached: false,
}
const home = {
  student_id: 's',
  display_name: 'An',
  school_grade: 'GRADE_3',
  next_step: 'LEARN',
  placement_state: 'OVERRIDDEN',
  plan: { actions: [] },
  activity: { today: day, streak_days: 0, days: [day], last_active_on: null },
  rewards: { stars: 0, badges: [] },
  words_due: 3,
  lessons: { completed: 0, available: 1 },
  mastery: { learning: 0, needs_review: 0, mastered: 0 },
}

it('reviews due questions and says when there are none', async () => {
  const user = userEvent.setup()
  let due = [{ review_item_id: 'r1', question: question('old') }]
  const { request } = server({
    'GET home': () => home,
    'GET review-queue?page_size=50': () => due,
    'POST review-queue/r1/complete': (body) => {
      due = []
      return marked(body.option_key)
    },
  })
  render(<ReviewPage request={request} locale="en" />)
  await user.click(await screen.findByLabelText('old yes'))
  await user.click(screen.getByRole('button', { name: 'Answer' }))
  await user.click(
    await screen.findByRole('button', { name: 'See how it went' }),
  )
  expect(screen.getByText('Excellent work!')).toBeDefined()
  await user.click(screen.getByRole('button', { name: 'More reviews' }))
  await screen.findByText('3 words are waiting')
  expect(screen.getByRole('link').getAttribute('href')).toBe('#/words')
})

it('keeps a mistake until it is put right', async () => {
  const user = userEvent.setup()
  let items = [
    {
      session_id: 's1',
      activity_version_id: 'a1',
      question: question('A long text.\n\nWhich one?'),
      selected_option_key: 'B',
      ...marked('B'),
    },
  ]
  const { request, calls } = server({
    'GET mistakes': () => ({ total: items.length, items }),
    'POST learning-sessions/s1/practice/a1': (body) => {
      items = []
      return marked(body.option_key)
    },
  })
  render(<ReviewPage request={request} locale="en" param="mistakes" />)
  const row = await screen.findByRole('button', { name: /^Which one\?/ })
  expect(screen.queryByText('Because A.')).toBeNull()
  await user.click(row)
  expect(screen.getByText('Because A.')).toBeDefined()
  await user.click(screen.getByRole('button', { name: 'Start' }))
  await user.click(screen.getByLabelText(/yes$/))
  await user.click(screen.getByRole('button', { name: 'Answer' }))
  await user.click(
    await screen.findByRole('button', { name: 'See how it went' }),
  )
  await user.click(screen.getByRole('button', { name: 'Back to my mistakes' }))
  await screen.findByText('No mistakes left')
  expect(calls.filter((call) => call.path === 'GET mistakes')).toHaveLength(2)
})

describe('a listening question', () => {
  const listening = {
    ...question('Who is speaking?'),
    prompt: {
      text: 'Who is speaking?',
      listen: { text: 'A: Hello, Mum.\nB: Hi, Ben.', rate: 0.8 },
    },
  }
  const spoken: { text: string; rate: number; pitch: number }[] = []
  const open = (voices: { lang: string }[]) => {
    spoken.length = 0
    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      class {
        rate = 1
        pitch = 1
        text: string
        constructor(text: string) {
          this.text = text
        }
      },
    )
    vi.stubGlobal('speechSynthesis', {
      cancel: () => {},
      getVoices: () => voices,
      speak: (line: (typeof spoken)[number]) => spoken.push(line),
      addEventListener: () => {},
      removeEventListener: () => {},
    })
    render(
      <ChoiceQuestion
        question={{
          id: 'a1',
          text: listening.prompt.text,
          listen: listening.prompt.listen,
          open: null,
          options: [{ key: 'A', text: 'Ben' }],
        }}
        selected={null}
        onSelect={() => {}}
        language="en"
        c={learningCopy('en')}
      />,
    )
  }
  afterEach(() => vi.unstubAllGlobals())

  it('is read aloud by two speakers and never shows the words first', async () => {
    open([{ lang: 'en-US' }])
    expect(screen.queryByText(/Hello, Mum/)).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Listen' }))
    expect(spoken.map((line) => [line.text, line.rate, line.pitch])).toEqual([
      ['Hello, Mum.', 0.8, 1],
      ['Hi, Ben.', 0.8, 1.4],
    ])
  })
  it('explains what to do when the device has no English voice', () => {
    open([{ lang: 'vi-VN' }])
    expect(screen.getByRole('alert').textContent).toContain(
      'cannot read English aloud',
    )
    expect(screen.queryByRole('button', { name: 'Listen' })).toBeNull()
  })
})

describe('tests as at school', () => {
  const summary = (over: object = {}) => ({
    id: 't1',
    kind: 'SHORT',
    level: 4,
    question_count: 2,
    correct_count: null,
    finished_at: null,
    seconds_left: 900,
    ...over,
  })
  const paper = (over: object = {}, done = false) => ({
    ...summary(over),
    questions: ['one', 'two'].map((id, index) => ({
      domain: index ? 'GRM' : 'LIS',
      question: question(id),
      given: index ? null : { option_key: 'B' },
      result: done
        ? {
            ...marked(index ? undefined : 'B'),
            skill_id: `s${index}`,
            title_en: `Lesson ${id}`,
            title_vi: `Bài ${id}`,
          }
        : null,
    })),
  })
  const list = (tests: object[]) => ({
    level: 4,
    kinds: [{ kind: 'SHORT', minutes: 15, question_count: 15 }],
    tests,
  })
  const finished = { finished_at: '2027-01-01T01:00:00Z', seconds_left: null }
  const path = () => ({
    items: [
      {
        skill_id: 's1',
        domain: 'GRM',
        level: 4,
        title_en: 'Lesson two',
        title_vi: 'Bài two',
        skill_name_en: 'Two',
        skill_name_vi: 'Hai',
        mastery_state: 'NOT_LEARNED',
        session_id: 'open',
        id: 'i1',
        reason_code: 'PROGRESSION',
        status: 'READY',
      },
    ],
    completed: [],
  })
  const show = (request: AuthorizedApiRequest) =>
    render(<ReviewPage request={request} locale="en" param="tests" />)

  it('starts a test, asks before handing in too early and shows what to learn', async () => {
    const user = userEvent.setup()
    const { request, calls } = server({
      'GET practice-tests': () => list([]),
      'POST practice-tests': () => paper(),
      'POST practice-tests/t1': (body) =>
        body.finish
          ? paper({ ...finished, correct_count: 1 }, true)
          : summary(),
      'GET roadmap': path,
    })
    show(request)
    await user.click(
      await screen.findByRole('button', { name: /15-minute test/ }),
    )
    await user.click(screen.getByRole('button', { name: 'Start' }))
    await screen.findByText('1 of 2 answered')
    screen.getByText('15 minutes left')
    await user.click(screen.getByRole('button', { name: 'Hand in' }))
    screen.getByText('1 question has no answer. Hand in now?')
    await user.click(screen.getByRole('button', { name: 'Keep going' }))
    await user.click(screen.getByLabelText('two yes'))
    await user.click(screen.getByRole('button', { name: 'Hand in' }))
    await screen.findByText('5 out of 10')
    // Only what was answered here, so another device keeps its answers.
    expect(
      calls.filter((call) => call.body.finish).at(-1)?.body.answers,
    ).toEqual([{ question_version_id: 'v-two', option_key: 'A' }])
    // A lesson that is not on the path is only named.
    expect(screen.queryByRole('button', { name: 'Lesson one' })).toBeNull()
    await user.click(await screen.findByRole('button', { name: 'Lesson two' }))
    expect(window.location.hash).toBe('#/lesson/open')
  })

  it('goes on with an open test and hands it in when the time is over', async () => {
    const user = userEvent.setup()
    const { request, calls } = server({
      'GET practice-tests': () => list([summary({ seconds_left: 1 })]),
      'GET practice-tests/t1': () => paper({ seconds_left: 1 }),
      'POST practice-tests/t1': () =>
        paper({ ...finished, correct_count: 0 }, true),
      'GET roadmap': path,
    })
    show(request)
    await user.click(await screen.findByRole('button', { name: 'Continue' }))
    await screen.findByText('0 out of 10', undefined, { timeout: 3000 })
    expect(
      calls.filter((call) => call.path === 'POST practice-tests/t1'),
    ).toHaveLength(1)
  })

  it('shows the result when the test ended on another device', async () => {
    const user = userEvent.setup()
    let ended = false
    const { request } = server({
      'GET practice-tests': () => list([summary()]),
      'GET practice-tests/t1': () =>
        ended ? paper({ ...finished, correct_count: 1 }, true) : paper(),
      'POST practice-tests/t1': () => {
        ended = true
        return summary({ ...finished, correct_count: 1 })
      },
      'GET roadmap': path,
    })
    show(request)
    await user.click(await screen.findByRole('button', { name: 'Continue' }))
    await user.click(await screen.findByLabelText('two yes'))
    await screen.findByText('5 out of 10', undefined, { timeout: 3000 })
  })

  it('leads to the placement test while there is no path yet', async () => {
    show(
      server({
        'GET practice-tests': () => {
          throw new AppError('not-found', 'private', {
            code: 'ROADMAP_NOT_AVAILABLE',
          })
        },
      }).request,
    )
    await screen.findByText('Your path is not ready yet')
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
  })

  it('lists finished tests and says when a grade has too few questions', async () => {
    const user = userEvent.setup()
    const { request } = server({
      'GET practice-tests': () =>
        list([summary({ ...finished, correct_count: 1 })]),
      'POST practice-tests': () => {
        throw new AppError('conflict', 'private', {
          code: 'PRACTICE_TEST_NOT_READY',
        })
      },
    })
    show(request)
    await screen.findByText('Finished tests')
    await user.click(screen.getAllByRole('button', { name: /15-minute/ })[0]!)
    await user.click(screen.getByRole('button', { name: 'Start' }))
    await screen.findByText(/not enough questions/)
  })
})
