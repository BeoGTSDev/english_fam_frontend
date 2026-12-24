// @vitest-environment jsdom
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import { AppError } from '../../shared/errors/app-error'
import { ApprovalProvider } from '../../shared/approvals'
import { CurriculumPage, LessonsPanel, PlacementQuestionsPage } from './index'

afterEach(cleanup)

const skill = { skill_code: 'S', name_en: 'Articles', name_vi: 'Mạo từ' }
const options = [
  { option_key: 'A', text: 'cat', display_order: 1 },
  { option_key: 'B', text: 'dog', display_order: 2 },
]
const question = (id: string, level: number, status = 'DRAFT') => ({
  version_id: id,
  question_code: `PT-${id}`,
  difficulty: level,
  status,
  prompt_payload: { text: `Prompt ${id}` },
  options,
  correct_option_key: 'B',
  skills: [skill],
})
const lesson = (id: string, level: number, status = 'DRAFT') => ({
  version_id: id,
  lesson_code: `LS-${id}`,
  title_en: `Lesson ${id}`,
  title_vi: `Bài ${id}`,
  level,
  status,
  skills: [skill],
})
const server = (answers: Record<string, () => unknown>) => {
  const calls: { path: string; body: unknown }[] = []
  const request = vi.fn(async (path: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET'
    calls.push({ path: `${method} ${path}`, body: init?.body })
    const match = Object.keys(answers).find((key) =>
      `${method} ${path}`.startsWith(key),
    )
    if (!match) throw new Error(`Unexpected ${method} ${path}`)
    return answers[match]!()
  }) as unknown as AuthorizedApiRequest
  return { request, calls }
}
const page = (data: unknown[]) => ({ data, meta: { next_cursor: null } })

test('approves only the drafts on screen, after a second question', async () => {
  const user = userEvent.setup()
  const { request, calls } = server({
    'GET admin/questions': () =>
      page([
        question('one', 1),
        question('two', 2),
        question('old', 1, 'APPROVED'),
      ]),
    'GET admin/assessment-blueprints': () => ({
      data: { ready: false, blueprints: [], pool: [] },
    }),
    'POST admin/question-approvals': () => ({ data: { approved_count: 1 } }),
  })
  render(
    <ApprovalProvider locale="en-US">
      <PlacementQuestionsPage request={request} locale="en-US" />
    </ApprovalProvider>,
  )
  await screen.findByText('Prompt one')
  expect(screen.queryByText('Prompt old')).toBeNull()
  expect(screen.getAllByText('Correct answer:')).toHaveLength(2)
  await user.click(screen.getByRole('combobox', { name: /Level/ }))
  await user.click(screen.getByRole('option', { name: 'Level 1' }))
  await user.click(
    screen.getByRole('button', { name: 'Approve these 1 questions' }),
  )
  expect(calls.some((call) => call.path.startsWith('POST'))).toBe(false)
  await user.click(screen.getByRole('button', { name: 'Yes, approve' }))
  await screen.findByText('1/1 · 100%')
  expect(screen.queryByText('Prompt one')).toBeNull()
  expect(calls.find((call) => call.path.startsWith('POST'))?.body).toBe(
    JSON.stringify({ version_ids: ['one'] }),
  )
})

test('opens the placement test step by step', async () => {
  const user = userEvent.setup()
  const state = { blueprint: false, version: '' }
  const { request, calls } = server({
    'GET admin/questions': () => page([]),
    'GET admin/assessment-blueprints': () => ({
      data: {
        ready: true,
        pool: [
          {
            domain: 'GRAMMAR',
            levels: [{ level: 1, approved: 9, required: 6 }],
          },
        ],
        blueprints: state.blueprint
          ? [
              {
                id: 'bp',
                status: 'ACTIVE',
                versions: state.version
                  ? [{ id: 'v1', status: state.version }]
                  : [],
              },
            ]
          : [],
      },
    }),
    'POST admin/assessment-blueprints/bp/versions': () => {
      state.version = 'DRAFT'
      return {}
    },
    'POST admin/assessment-blueprint-versions/v1/approve': () => {
      state.version = 'APPROVED'
      return {}
    },
    'POST admin/assessment-blueprints': () => {
      state.blueprint = true
      return {}
    },
  })
  render(
    <ApprovalProvider locale="en-US">
      <PlacementQuestionsPage request={request} locale="en-US" />
    </ApprovalProvider>,
  )
  await screen.findByText('6/6')
  await user.click(
    screen.getByRole('button', { name: 'Open the placement test' }),
  )
  await user.click(screen.getByRole('button', { name: 'Yes, open it' }))
  await screen.findByText('Open to students')
  expect(calls.filter((call) => call.path.startsWith('POST'))).toHaveLength(3)
})

test('publishing a lesson continues with the next one', async () => {
  const user = userEvent.setup()
  const published = new Set<string>()
  const { request } = server({
    'GET admin/lessons': () =>
      page(
        ['a', 'b'].map((id) =>
          lesson(id, 1, published.has(id) ? 'PUBLISHED' : 'DRAFT'),
        ),
      ),
    'GET admin/lesson-versions/': () => ({
      data: {
        ...lesson('a', 1),
        summary_en: 'Summary',
        summary_vi: 'Tóm tắt',
        content_payload: {
          sections: [
            {
              heading_en: 'Rule',
              heading_vi: 'Quy tắc',
              body_en: 'Use an.',
              body_vi: 'Dùng an.',
              examples: [{ en: 'an egg', vi: 'một quả trứng' }],
            },
          ],
        },
        activities: [
          {
            version_id: 'x',
            activity_type: 'PRACTICE',
            prompt_payload: {
              text: 'an ___',
              explanation: { en: 'E', vi: 'V' },
            },
            options,
            correct_option_key: 'A',
          },
        ],
      },
    }),
    'POST admin/lesson-releases': () => {
      published.add('a')
      return {}
    },
  })
  render(
    <ApprovalProvider locale="vi-VN">
      <LessonsPanel request={request} locale="vi-VN" />
    </ApprovalProvider>,
  )
  await user.click(
    await screen.findByRole('button', { name: 'Đọc và quyết định: Bài a' }),
  )
  await screen.findByText('một quả trứng')
  await user.click(screen.getByRole('button', { name: 'Đăng cho học sinh' }))
  const next = await screen.findByRole('dialog', { name: 'Bài b' })
  expect(within(next).getByRole('status').textContent).toContain(
    'Đã đăng: Bài a',
  )
  await waitFor(() => expect(screen.getByText('1/2')).toBeTruthy())
})

test('shows the goals of one grade', async () => {
  const user = userEvent.setup()
  const grade = (number: number) => ({
    grade_number: number,
    title_en: `Grade ${number}`,
    title_vi: `Lớp ${number}`,
    outcomes: [
      {
        outcome_code: `O${number}`,
        statement_en: `Goal of ${number}`,
        statement_vi: `Mục tiêu ${number}`,
        skills: [skill],
      },
    ],
  })
  const { request } = server({
    'GET admin/curriculum/versions': () => ({
      data: {
        versions: [
          {
            version_id: 'c',
            name_en: 'Programme',
            name_vi: 'Chương trình',
            status: 'DRAFT',
            grades: [grade(1), grade(10)],
          },
        ],
      },
    }),
  })
  render(<CurriculumPage request={request} locale="en-US" />)
  await screen.findByText('Goal of 1')
  await user.click(screen.getByRole('combobox', { name: /Grade/ }))
  await user.click(screen.getByRole('option', { name: 'Grade 10' }))
  expect(screen.getByText('Goal of 10')).toBeTruthy()
  expect(screen.getByText(/share the same goals/)).toBeTruthy()
})

test('publishes every waiting lesson with the real count, and only the refused one again', async () => {
  const user = userEvent.setup()
  const ids = Array.from({ length: 23 }, (_, index) => `n${index + 10}`)
  const published = new Set<string>()
  let broken = true
  const { request, calls } = server({
    'GET admin/lesson-versions/': () => new Promise(() => {}),
    'GET admin/lessons': () =>
      page(
        ids.map((id) =>
          lesson(id, 1, published.has(id) ? 'PUBLISHED' : 'DRAFT'),
        ),
      ),
    'POST admin/lesson-releases': () => {
      const { version_ids } = JSON.parse(String(calls.at(-1)!.body)) as {
        version_ids: string[]
      }
      if (broken && version_ids.includes('n15'))
        throw new AppError('conflict', 'private')
      version_ids.forEach((id) => published.add(id))
      return {}
    },
  })
  render(
    <ApprovalProvider locale="vi-VN">
      <LessonsPanel request={request} locale="vi-VN" />
    </ApprovalProvider>,
  )
  await user.click(await screen.findByRole('button', { name: /\b23\b/ }))
  await user.click(screen.getByRole('button', { name: 'Đúng, đăng hết' }))
  await screen.findByText('22/23 · 95%')
  expect(screen.getByRole('alert').textContent).toContain('Còn 1 bài học')
  expect(await screen.findByText('Bài n15')).toBeTruthy()
  broken = false
  await user.click(screen.getByRole('button', { name: 'Duyệt lại 1 mục này' }))
  await screen.findByText('1/1 · 100%')
  expect(published.size).toBe(23)
})

test('approves more questions than one request may hold', async () => {
  const user = userEvent.setup()
  const ids = Array.from({ length: 123 }, (_, index) => `q${index}`)
  const { request, calls } = server({
    'GET admin/questions': () => page(ids.map((id) => question(id, 1))),
    'GET admin/assessment-blueprints': () => ({
      data: { ready: false, blueprints: [], pool: [] },
    }),
    'POST admin/question-approvals': () => ({ data: {} }),
  })
  render(
    <ApprovalProvider locale="en-US">
      <PlacementQuestionsPage request={request} locale="en-US" />
    </ApprovalProvider>,
  )
  await user.click(
    await screen.findByRole('button', { name: 'Approve these 123 questions' }),
  )
  await user.click(screen.getByRole('button', { name: /^Yes/ }))
  const sent = () =>
    calls
      .filter((call) => call.path === 'POST admin/question-approvals')
      .map((call) => JSON.parse(String(call.body)).version_ids as string[])
  await screen.findByText('123/123 · 100%')
  expect(Math.max(...sent().map((group) => group.length))).toBe(16)
  expect(new Set(sent().flat()).size).toBe(123)
})
