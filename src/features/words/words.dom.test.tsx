// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import { ApprovalProvider } from '../../shared/approvals'
import { AppError } from '../../shared/errors/app-error'
import { WordGamePage, WordPracticePage, WordsPage, WordsPanel } from './index'
import { shuffled } from './shuffle'

afterEach(cleanup)

const names = ['cat', 'dog', 'sun', 'bed', 'pen']
const word = (name: string, extra: object = {}) => ({
  id: name,
  word: name,
  meaning_vi: `nghĩa ${name}`,
  example_en: `I see a ${name}.`,
  picture: null,
  ...extra,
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

test('shows what is due and groups the words by how well they are known', async () => {
  const { request } = server({
    'GET student/words': () => ({
      data: {
        due_count: 2,
        words: [
          word('cat', { stage: 1 }),
          word('dog', { stage: null }),
          word('sun', { stage: 6 }),
        ],
      },
    }),
  })
  render(<WordsPage request={request} locale="en" />)
  expect(await screen.findByText('2 words for today')).toBeTruthy()
  expect(screen.getByText('cat')).toBeTruthy()
  expect(screen.queryByText('dog')).toBeNull()
  await userEvent.click(screen.getByLabelText('Known well · 1'))
  expect(screen.getByText('sun')).toBeTruthy()
  expect(screen.queryByText('cat')).toBeNull()
  expect(
    screen.getByRole('link', { name: /Build the word/ }).getAttribute('href'),
  ).toBe('#/word-game/LETTERS')
})

test('explains why there are no words before the placement test', async () => {
  const { request } = server({
    'GET student/words': () => {
      throw new AppError('conflict', 'private', {
        code: 'ROADMAP_NOT_AVAILABLE',
      })
    },
  })
  render(<WordsPage request={request} locale="en" />)
  expect(
    await screen.findByText('First, find your starting point'),
  ).toBeTruthy()
})

test('new words are read first, then answered by choosing or typing', async () => {
  const options = names.slice(0, 4).map((name) => word(name))
  const { request, sent } = server({
    'GET student/words/practice': () => ({
      data: {
        cards: [
          word('cat', { is_new: true, question: 'MEANING', options }),
          word('dog', { is_new: false, question: 'TYPE', options }),
        ],
      },
    }),
    'POST student/words/cat/answers': () => ({ data: { correct: true } }),
    'POST student/words/dog/answers': () => ({ data: { correct: false } }),
  })
  render(<WordPracticePage request={request} locale="en" />)
  expect(await screen.findByText('I see a cat.')).toBeTruthy()
  expect(screen.queryByText('I see a dog.')).toBeNull()
  await userEvent.click(button('I am ready'))
  await userEvent.click(screen.getByLabelText('nghĩa cat'))
  await userEvent.click(button('Answer'))
  await userEvent.click(await screen.findByRole('button', { name: /Next/ }))
  await userEvent.type(screen.getByRole('textbox'), 'dgo')
  await userEvent.click(button('Answer'))
  expect((await screen.findByText('dog')).tagName).toBe('STRONG')
  expect(sent.map(({ body }) => body)).toEqual([
    { attempt_id: expect.any(String), choice: 'cat' },
    { attempt_id: expect.any(String), typed: 'dgo' },
  ])
})

const gameServer = (saved = true) =>
  server({
    'GET student/word-games': () => ({
      data: { words: names.map((name) => word(name)) },
    }),
    ...(saved
      ? { 'POST student/word-games': () => ({ data: { round_id: 'r' } }) }
      : {}),
  })

test('pairs: one wrong try costs the word, and the round is saved once', async () => {
  const { request, sent } = gameServer()
  render(<WordGamePage request={request} locale="en" param="PAIRS" />)
  const words = within(await screen.findByRole('list', { name: 'Words' }))
  const meanings = within(screen.getByRole('list', { name: 'Meanings' }))
  await userEvent.click(words.getByText('cat'))
  await userEvent.click(meanings.getByText('nghĩa dog'))
  expect(screen.getByText('Not a pair. Try again.')).toBeTruthy()
  for (const name of names) {
    await userEvent.click(words.getByText(name))
    await userEvent.click(meanings.getByText(`nghĩa ${name}`))
  }
  expect(await screen.findByText('4 of 5 correct')).toBeTruthy()
  expect(sent).toEqual([
    {
      path: 'student/word-games',
      body: {
        round_id: expect.any(String),
        game: 'PAIRS',
        word_count: 5,
        correct_count: 4,
      },
    },
  ])
})

test('letters: builds each word, and a failed save can be repeated', async () => {
  const { request, sent } = gameServer(false)
  render(<WordGamePage request={request} locale="en" param="LETTERS" />)
  const build = async (letters: string) => {
    for (const letter of letters)
      await userEvent.click(
        within(screen.getByRole('list', { name: 'Letters' })).getByText(letter),
      )
  }
  await screen.findByText('nghĩa cat')
  await build('tac')
  expect(screen.getByText('Not quite. Try again.')).toBeTruthy()
  for (const name of names) {
    await build(name)
    expect(screen.getByText('Right!')).toBeTruthy()
    await userEvent.click(button(/^(Next|Finish)$/))
  }
  expect(await screen.findByText('4 of 5 correct')).toBeTruthy()
  await userEvent.click(
    await screen.findByRole('button', { name: 'Save again' }),
  )
  expect(sent).toHaveLength(2)
  expect(sent[1]).toEqual(sent[0])
})

test('listen and choose: counts the right meanings', async () => {
  const { request, sent } = gameServer()
  render(<WordGamePage request={request} locale="en" param="LISTEN" />)
  for (const name of names) {
    await userEvent.click(await screen.findByLabelText(`nghĩa ${name}`))
    await userEvent.click(button('Answer'))
    await userEvent.click(
      await screen.findByRole('button', { name: /Next|See how/ }),
    )
  }
  expect(sent[0]!.body).toMatchObject({ game: 'LISTEN', correct_count: 5 })
  expect(sent).toHaveLength(1)
})

test('the administrator approves the words of one lesson and moves on', async () => {
  const row = (name: string, lesson: string, status = 'DRAFT') =>
    word(name, {
      lesson_id: lesson,
      lesson_title_en: `Lesson ${lesson}`,
      lesson_title_vi: `Bài ${lesson}`,
      level: 1,
      status,
    })
  const { request, sent } = server({
    'GET admin/words': () => ({
      data: [row('cat', 'a'), row('dog', 'a', 'APPROVED'), row('sun', 'b')],
    }),
    'POST admin/word-approvals': () => ({ data: { approved_count: 1 } }),
  })
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
  render(
    <ApprovalProvider locale="en">
      <WordsPanel request={request} locale="en" />
    </ApprovalProvider>,
  )
  await userEvent.click(await screen.findByRole('button', { name: /Lesson a/ }))
  expect(screen.getByText('I see a cat.')).toBeTruthy()
  await userEvent.click(button('Approve these words'))
  expect(await screen.findByText('Approved: Lesson a.')).toBeTruthy()
  expect(screen.getByRole('dialog', { name: 'Lesson b' })).toBeTruthy()
  expect(sent).toEqual([
    { path: 'admin/word-approvals', body: { word_ids: ['cat'] } },
  ])
})

test('shuffling keeps every item and changes the order', () => {
  for (let round = 0; round < 20; round++) {
    const result = shuffled(['a', 'b', 'c'])
    expect([...result].sort()).toEqual(['a', 'b', 'c'])
    expect(result.join('')).not.toBe('abc')
  }
  expect(shuffled(['a'])).toEqual(['a'])
})
