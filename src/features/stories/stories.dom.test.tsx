// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import { AppError } from '../../shared/errors/app-error'
import { StoriesPage, StoryPage } from './index'

afterEach(cleanup)
beforeEach(() => {
  window.scrollTo = vi.fn()
})

const word = (text: string, meaning: string) => ({
  id: text,
  word: text,
  meaning_vi: meaning,
  example_en: `Example ${text}.`,
  picture: null,
})
const heading = (id: string, level: number) => ({
  id,
  level,
  title_en: `Story ${id}`,
  title_vi: `Truyện ${id}`,
  picture: '🐱',
})
const server = (answers: Record<string, () => unknown>) => {
  const sent: unknown[] = []
  const request = vi.fn(async (path: string, init?: RequestInit) => {
    if (init?.body) sent.push(JSON.parse(init.body as string))
    if (!answers[path]) throw new AppError('not-found', 'private')
    return { data: answers[path]() }
  }) as unknown as AuthorizedApiRequest
  return { request, sent }
}

test('lists the own level first, then the nearest easier ones', async () => {
  const { request } = server({
    'student/stories': () => ({
      level: 3,
      stories: [1, 2, 3, 4].map((level) => ({
        ...heading(`${level}`, level),
        read: level === 1,
      })),
    }),
  })
  render(<StoriesPage request={request} locale="en" />)
  const links = await screen.findAllByRole('link')
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    '#/story/3',
    '#/story/2',
    '#/story/1',
    '#/story/4',
  ])
  expect(links[2]!.textContent).toContain('Read')
})

test('explains why there is no story before the placement test', async () => {
  const request = vi.fn(async () => {
    throw new AppError('conflict', 'private', {
      code: 'ROADMAP_NOT_AVAILABLE',
    })
  }) as unknown as AuthorizedApiRequest
  render(<StoriesPage request={request} locale="en" />)
  await screen.findByText('Stories open after the placement test')
})

test('shows the meaning of a tapped word, then asks the questions', async () => {
  const user = userEvent.setup()
  const { request, sent } = server({
    'student/dictionary': () => ({
      words: [word('stop', 'dừng'), word('ice cream', 'kem')],
    }),
    'student/stories/s': () => ({
      ...heading('s', 1),
      body: [{ en: 'We stopped for ice creams.', vi: 'Chúng tôi ghé ăn kem.' }],
      questions: [
        {
          key: 'q1',
          text: 'Why did they stop?',
          options: [
            { key: 'a', text: 'For food' },
            { key: 'b', text: 'For a rest' },
          ],
        },
      ],
    }),
    'student/stories/s/answers': () => ({
      correct: true,
      correct_key: 'a',
      explanation_en: 'They wanted ice cream.',
      explanation_vi: 'Họ muốn ăn kem.',
    }),
  })
  render(<StoryPage request={request} locale="en" param="s" />)
  await user.click(await screen.findByText('stopped'))
  await screen.findByText('dừng')
  await user.click(screen.getByText('ice'))
  await screen.findByText('kem')
  await user.click(screen.getByText('for'))
  await screen.findByText('No meaning for this word yet.')
  await user.keyboard('{Escape}')
  expect(screen.queryByText('No meaning for this word yet.')).toBeNull()
  expect(screen.queryByText('Chúng tôi ghé ăn kem.')).toBeNull()
  await user.click(screen.getByLabelText('Show Vietnamese'))
  screen.getByText('Chúng tôi ghé ăn kem.')

  await user.click(screen.getByRole('button', { name: 'Answer 1 questions' }))
  await user.click(screen.getByLabelText('For food'))
  await user.click(screen.getByRole('button', { name: /answer/i }))
  await screen.findByText('They wanted ice cream.')
  expect(sent).toEqual([
    {
      attempt_id: expect.any(String),
      question_key: 'q1',
      option_key: 'a',
    },
  ])
})
