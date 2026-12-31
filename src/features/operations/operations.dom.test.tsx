// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import { AppError } from '../../shared/errors/app-error'
import { ChangesPage, OperationsPage } from './index'

const now = '2026-12-24T07:00:00Z'
const warning = (
  kind: string,
  level = 'WARNING',
  ended: string | null = null,
) => ({
  kind,
  level,
  started_at: kind.startsWith('PLAN') ? null : '2026-12-24T05:43:00Z',
  ended_at: ended,
})
const health = (changes = {}) => ({
  checked_at: now,
  database: { response_ms: 70 },
  assessments: { waiting_review: 0, in_progress: 0 },
  accounts: { students_without_grade: 0 },
  traffic: { requests_today: 1240, sign_ins_today: 5 },
  plan: {
    used: {
      traffic_bytes: 6e8,
      storage_bytes: 4e7,
      map_day: 12,
      map_total: 340,
    },
    map_since: '2026-12-25',
    limits: {
      traffic_bytes: 5e9,
      storage_bytes: 5e8,
      map_day: 1500,
      map_total: 60_000,
    },
  },
  waiting_approval: {
    questions: 0,
    lessons: 0,
    writing_tasks: 0,
    words: 0,
    stories: 0,
  },
  warnings: { active: [], past: [] },
  ...changes,
})
const history = {
  bucket_minutes: 15,
  since: '2026-12-24T03:00:00Z',
  points: [
    {
      at: '2026-12-24T03:00:00Z',
      average_ms: 60,
      slowest_ms: 90,
      requests: 12,
    },
    {
      at: '2026-12-24T06:30:00Z',
      average_ms: 80,
      slowest_ms: 95,
      requests: 30,
    },
  ],
}
const group = (id: string, action: string, changes = {}) => ({
  id,
  day: '2026-12-24',
  action,
  outcome: 'SUCCEEDED',
  actor_name: 'Lan',
  target_name: null,
  items: 1,
  last_at: '2026-12-24T05:43:00Z',
  ...changes,
})
const groups = [
  group('one', 'QUESTION_BATCH_APPROVED', { items: 123 }),
  group('two', 'ACCOUNT_PASSWORD_VIEWED', { target_name: 'An' }),
  group('three', 'SOMETHING_NEW', { outcome: 'FAILED', day: '2026-12-23' }),
]
const paths: string[] = []
/** Answers like the server; `state` may change between two checks. */
const server = (state: { health: () => unknown }) =>
  vi.fn(async (path: string) => {
    paths.push(path)
    if (path.endsWith('/health')) return { data: state.health() }
    if (path.includes('/history')) return { data: history }
    if (path.includes('/changes'))
      return path.includes('cursor=three')
        ? {
            data: [group('four', 'LESSON_RELEASED')],
            meta: { next_cursor: null },
          }
        : { data: groups, meta: { next_cursor: 'three' } }
    if (path.includes('/audit'))
      return {
        data: [
          {
            id: 'a',
            created_at: '2026-12-24T05:43:10Z',
            target_name: null,
            items: 2,
            names: [
              { en: 'Cat', vi: 'Con mèo' },
              { en: 'Dog', vi: 'Con chó' },
            ],
          },
        ],
        meta: { next_cursor: null },
      }
    return { data: [], meta: { next_cursor: null } }
  }) as unknown as AuthorizedApiRequest
const show = (state: { health: () => unknown }) =>
  render(<OperationsPage request={server(state)} locale="vi-VN" />)

beforeEach(() => {
  paths.length = 0
  vi.useFakeTimers({ now: new Date(now), shouldAdvanceTime: true })
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response()),
  )
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('shows how the system is, what waits and what was changed', async () => {
  show({
    health: () =>
      health({
        waiting_approval: {
          questions: 0,
          lessons: 3,
          writing_tasks: 0,
          words: 534,
        },
        warnings: {
          active: [],
          past: [warning('DATABASE_SLOW', 'WARNING', now)],
        },
      }),
  })
  await screen.findByText('Mọi thứ đang chạy tốt')
  screen.getByText('70 ms')
  screen.getByText('Khỏe')
  screen.getByText('1.240')
  screen.getByText('Truyền 0,6/5 GB')
  screen.getByText('trên 1.500')
  screen.getByText('trên 60.000, từ 25/12')
  screen.getByText('Cơ sở dữ liệu trả lời chậm')
  screen.getByText('Hôm nay, 12:43 – 14:00')
  await screen.findByText('Duyệt 123 câu hỏi đầu vào')
  screen.getByText('Xem mật khẩu: An')
  screen.getByText('Thay đổi khác')
  const chart = await screen.findByRole('slider')
  expect(chart.getAttribute('aria-valuetext')).toBe(
    '13:30, 80 ms, chậm nhất 95 ms, 30 lượt',
  )
  act(() => chart.focus())
  await userEvent.keyboard('{Home}')
  expect(chart.getAttribute('aria-valuetext')).toContain('10:00, 60 ms')
})

it('changes the look of the whole site once the server agrees', async () => {
  let refused = true
  const answer = server({ health })
  const request = vi.fn(async (path: string) => {
    if (path !== 'admin/site') return answer(path)
    if (refused) throw new AppError('forbidden', 'private', { status: 403 })
    return { data: { concept: 'NONE' } }
  }) as unknown as AuthorizedApiRequest
  render(<OperationsPage request={request} locale="vi-VN" />)
  const everyday = await screen.findByRole('radio', { name: 'Ngày thường' })
  await userEvent.click(everyday)
  await screen.findByText('Chưa đổi được concept. Hãy thử lại.')
  expect((everyday as HTMLInputElement).checked).toBe(false)
  refused = false
  await userEvent.click(everyday)
  await vi.waitFor(() =>
    expect(document.documentElement.dataset.concept).toBe('NONE'),
  )
  expect(request).toHaveBeenLastCalledWith(
    'admin/site',
    expect.objectContaining({ body: '{"concept":"NONE"}' }),
  )
})

it('says what is wrong, since when and what to do', async () => {
  show({
    health: () =>
      health({
        warnings: {
          active: [warning('SERVER_BUSY'), warning('PLAN_TRAFFIC', 'CRITICAL')],
          past: [],
        },
      }),
  })
  const worst = await screen.findByRole('alert')
  within(worst).getByText('Sắp hết lượng truyền tải miễn phí')
  await userEvent.click(
    within(worst).getByRole('button', { name: 'Xem chi tiết' }),
  )
  expect(
    within(worst).getByRole('link', { name: 'Mở Render' }).getAttribute('href'),
  ).toBe('https://dashboard.render.com/billing')
  screen.getByText('Mạng đang nghẽn')
  screen.getByText('Từ 12:43')
  screen.getByText('Nghẽn')
  expect(screen.queryByText('Mọi thứ đang chạy tốt')).toBeNull()
})

it('tells the own slow connection apart from the server', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      vi.setSystemTime(Date.now())
      await new Promise((resolve) => setTimeout(resolve, 1500))
      return new Response()
    }),
  )
  show({ health })
  await vi.advanceTimersByTimeAsync(5000)
  await screen.findByText('Do mạng phía bạn')
  screen.getByText('Mọi thứ đang chạy tốt')
})

const unreachable = () => {
  throw new AppError('retryable-dependency', 'private', {
    code: 'NETWORK_UNAVAILABLE',
  })
}

it('gives a sleeping server time to start and goes on by itself', async () => {
  let answer: () => unknown = unreachable
  show({ health: () => answer() })
  await screen.findByText('Máy chủ đang khởi động')
  expect(screen.queryByRole('alert')).toBeNull()
  await act(() => vi.advanceTimersByTimeAsync(100_000))
  within(await screen.findByRole('alert')).getByText('Máy chủ không trả lời')
  answer = health
  await act(() => vi.advanceTimersByTimeAsync(5_000))
  await screen.findByText('Mọi thứ đang chạy tốt')
})

it('asks twice before it says that the database is gone', async () => {
  show({
    health: () => {
      throw new AppError('retryable-dependency', 'private', { status: 503 })
    },
  })
  await screen.findByText('Đang hỏi lại…')
  await act(() => vi.advanceTimersByTimeAsync(5_000))
  await screen.findByText('Cơ sở dữ liệu không trả lời')
})

it('says when only this device is offline', async () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  show({ health: unreachable })
  await screen.findByText('Máy của bạn mất mạng')
})

it('reads the whole log by time, kind and page, and opens a line', async () => {
  render(<ChangesPage request={server({ health })} locale="vi-VN" />)
  await userEvent.click(await screen.findByText('Duyệt 123 câu hỏi đầu vào'))
  await screen.findByText('Con mèo')
  expect(paths.at(-1)).toBe('admin/operations/audit?group=one')
  await userEvent.click(
    screen.getByRole('button', { name: 'Xem thay đổi cũ hơn' }),
  )
  await screen.findByText('Đăng bài học')
  expect(
    screen.queryByRole('button', { name: 'Xem thay đổi cũ hơn' }),
  ).toBeNull()

  await userEvent.click(screen.getByRole('radio', { name: '7 ngày' }))
  await vi.waitFor(() =>
    expect(paths).toContain(
      'admin/operations/changes?from=2026-12-17T17%3A00%3A00.000Z&page_size=30',
    ),
  )
  await userEvent.click(screen.getByRole('combobox', { name: /^Loại/ }))
  await userEvent.click(screen.getByRole('option', { name: 'Nội dung' }))
  await vi.waitFor(() => expect(paths.join()).toContain('&kind=CONTENT&'))

  await userEvent.click(screen.getByRole('button', { name: 'Chọn ngày giờ' }))
  await userEvent.click(screen.getByRole('combobox', { name: /^Đến: Giờ/ }))
  await userEvent.click(screen.getByRole('option', { name: '08:30' }))
  await vi.waitFor(() =>
    expect(paths.join()).toContain(
      'from=2026-12-17T17%3A00%3A00.000Z&to=2026-12-24T01%3A30%3A00.000Z',
    ),
  )
})
