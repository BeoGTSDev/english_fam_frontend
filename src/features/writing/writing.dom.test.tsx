// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import { ApprovalProvider } from '../../shared/approvals'
import { AppError } from '../../shared/errors/app-error'
import {
  AdminLessonsPage,
  GuardianWritingPage,
  StudentWritingPage,
  WaitingToMark,
  WritingTaskPage,
} from './index'

afterEach(cleanup)

const task = (id = 't', grade = 1) => ({
  id,
  school_grade: grade,
  title_en: `Task ${id}`,
  title_vi: `Đề ${id}`,
  skill_name_en: 'Sentences',
  skill_name_vi: 'Câu',
  prompt_en: 'Write about a cat.',
  prompt_vi: 'Viết về con mèo.',
  hints: [{ en: 'Its colour', vi: 'Màu của nó' }],
  min_words: 3,
  max_words: 9,
})
const marks = { topic: 2, ideas: 2, sentences: 1, accuracy: 0, clear: 2 }
const piece = (status: string, body: string, extra: object = {}) => ({
  id: 'p',
  status,
  body,
  marks: null,
  comment: null,
  ...extra,
})
const detail = (pieces: unknown[], extra: object = {}) => ({
  data: {
    task: task(),
    has_marker: true,
    sample_answer: null,
    pieces,
    ...extra,
  },
})
type Answer = (body: Record<string, unknown>) => unknown
const server = (answers: Record<string, Answer>) => {
  const sent: { path: string; body: Record<string, unknown> }[] = []
  const request = vi.fn(async (path: string, init?: RequestInit) => {
    const name = `${init?.method ?? 'GET'} ${path}`
    const body = init?.body ? JSON.parse(init.body as string) : {}
    if (init?.body) sent.push({ path, body })
    if (!answers[name]) throw new AppError('not-found', 'private')
    return answers[name](body)
  }) as unknown as AuthorizedApiRequest
  return { request, sent }
}
const button = (name: string | RegExp) => screen.getByRole('button', { name })

test('shows the tasks of the own grade first', async () => {
  const { request } = server({
    'GET student/writing': () => ({
      data: {
        school_grade: 2,
        tasks: [
          { ...task('own', 2), status: 'DRAFT' },
          { ...task('other', 1), status: null },
        ],
      },
    }),
  })
  render(<StudentWritingPage request={request} locale="en" />)
  const links = await screen.findAllByRole('link')
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    '#/writing-task/own',
    '#/writing-task/other',
  ])
  expect(links[0]!.textContent).toContain('Not finished')
  screen.getByText('For your grade')
  screen.getByText('More to try')
})

test('says when writing opens for a new student', async () => {
  const request = vi.fn(async () => {
    throw new AppError('conflict', 'x', { code: 'ROADMAP_NOT_AVAILABLE' })
  }) as unknown as AuthorizedApiRequest
  render(<StudentWritingPage request={request} locale="en" />)
  await screen.findByText('Writing opens after the placement test')
})

test('keeps the last words when the student leaves the page', async () => {
  const { request, sent } = server({
    'GET student/writing/t': () => detail([]),
    'POST student/writing/t': ({ body }) =>
      detail([piece('DRAFT', body as string)]),
  })
  const page = render(
    <WritingTaskPage request={request} locale="en" param="t" />,
  )
  await userEvent.type(
    await screen.findByLabelText('Your text in English'),
    'My cat',
  )
  expect(button('Hand in')).toHaveProperty('disabled', true)
  page.unmount()
  await waitFor(() =>
    expect(sent.map((call) => call.body)).toEqual([
      { body: 'My cat', submit: false },
    ]),
  )
})

test('hands a text in once and then waits for the parent', async () => {
  let fail = true
  const { request, sent } = server({
    'GET student/writing/t': () => detail([piece('DRAFT', 'My cat is red')]),
    'POST student/writing/t': ({ body }) => {
      if (fail) throw new AppError('unknown', 'private')
      return detail([piece('SUBMITTED', body as string)])
    },
  })
  const page = render(
    <WritingTaskPage request={request} locale="en" param="t" />,
  )
  await screen.findByText(/^4 words · /)
  await userEvent.click(button('Hand in'))
  expect(sent).toEqual([])
  await userEvent.click(button('Yes, hand in'))
  await screen.findByText(/was not handed in/)
  expect(screen.getByLabelText('Your text in English')).toHaveProperty(
    'value',
    'My cat is red',
  )
  fail = false
  await userEvent.click(button('Hand in'))
  await userEvent.click(button('Yes, hand in'))
  await screen.findByText('Handed in. Your parent will mark it.')
  expect(screen.queryByRole('textbox')).toBeNull()
  page.unmount()
  expect(sent).toHaveLength(2)
  expect(sent[1]!.body).toEqual({ body: 'My cat is red', submit: true })
})

test('shows marks and the example, then lets the student write again', async () => {
  const { request } = server({
    'GET student/writing/t': () =>
      detail(
        [piece('MARKED', 'My cat is red', { marks, comment: 'Lovely!' })],
        { sample_answer: 'This is my cat.' },
      ),
  })
  render(<WritingTaskPage request={request} locale="en" param="t" />)
  await screen.findByText('Lovely!')
  screen.getByText('This is my cat.')
  expect(screen.getAllByText('Well done')).toHaveLength(3)
  await userEvent.click(button('Write it again'))
  expect(screen.getByRole('textbox')).toHaveProperty('value', 'My cat is red')
})

test('a parent answers all five questions before sending', async () => {
  let waiting: object[] = [
    {
      ...piece('SUBMITTED', 'My cat is red'),
      student_name: 'Lan',
      submitted_at: '2026-12-20T10:00:00Z',
      task: { ...task(), sample_answer: 'This is my cat.' },
    },
  ]
  const { request, sent } = server({
    'GET guardian/writing': () => ({ data: waiting }),
    'POST guardian/writing/p/marks': () => {
      waiting = [{ ...waiting[0]!, status: 'MARKED', marks: { ...marks } }]
      return { data: { piece_id: 'p', status: 'MARKED' } }
    },
  })
  render(
    <>
      <WaitingToMark request={request} locale="en" />
      <GuardianWritingPage request={request} locale="en" />
    </>,
  )
  await screen.findByText('1 text is waiting for you')
  await userEvent.click(button(/Read and mark/))
  screen.getByText('My cat is red')
  const answers = screen.getAllByLabelText('Well done')
  expect(answers).toHaveLength(5)
  for (const answer of answers.slice(1)) await userEvent.click(answer)
  screen.getByText('1 question left')
  expect(button('Send the marks')).toHaveProperty('disabled', true)
  await userEvent.click(screen.getAllByLabelText('Partly')[0]!)
  await userEvent.click(button('Send the marks'))
  await screen.findByText('Done. Lan can see the marks now.')
  await screen.findByText(/Nothing to mark now/)
  await userEvent.click(button(/^Read: Lan/))
  screen.getByText('Not yet')
  expect(screen.queryByRole('radio')).toBeNull()
  expect(sent).toEqual([
    {
      path: 'guardian/writing/p/marks',
      body: {
        marks: { topic: 1, ideas: 2, sentences: 2, accuracy: 2, clear: 2 },
        comment: null,
      },
    },
  ])
})

test('an administrator approves only the tasks on screen', async () => {
  const tasks = [
    { ...task('one', 1), status: 'DRAFT', sample_answer: 'A' },
    { ...task('two', 2), status: 'DRAFT', sample_answer: 'B' },
    { ...task('three', 2), status: 'DRAFT', sample_answer: 'C' },
    { ...task('old', 2), status: 'APPROVED', sample_answer: 'D' },
  ]
  const { request, sent } = server({
    'GET admin/lessons?page_size=100': () => ({ data: [], meta: {} }),
    'GET admin/writing-tasks': () => ({ data: tasks }),
    'POST admin/writing-task-approvals': () => ({
      data: { approved_count: 1 },
    }),
  })
  render(
    <ApprovalProvider locale="en">
      <AdminLessonsPage request={request} locale="en" />
    </ApprovalProvider>,
  )
  await userEvent.click(screen.getByLabelText('Writing tasks'))
  await screen.findByText('Task one')
  expect(screen.queryByText('Task old')).toBeNull()
  await userEvent.click(button('Read: Task one'))
  screen.getByText('A')
  await userEvent.click(button('Approve'))
  // The next draft opens by itself.
  await screen.findByText('B')
  await userEvent.click(button('Close'))
  await userEvent.click(screen.getByRole('combobox', { name: /Grade/ }))
  await userEvent.click(screen.getByRole('option', { name: 'Grade 2' }))
  await userEvent.click(button('Approve these 2 tasks'))
  await userEvent.click(button('Yes, approve'))
  await screen.findByText('2/2 · 100%')
  expect(sent.map((call) => call.body)).toEqual([
    { task_ids: ['one'] },
    { task_ids: ['two', 'three'] },
  ])
})
