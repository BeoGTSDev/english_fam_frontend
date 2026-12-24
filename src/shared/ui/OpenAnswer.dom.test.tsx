// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { act, useState } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { GivenAnswer, OpenPrompt } from '../question/answer'
import { OpenAnswer } from './OpenAnswer'

class Recognition {
  static last: Recognition
  lang = ''
  onresult: ((event: unknown) => void) | null = null
  onerror: ((event: unknown) => void) | null = null
  onend: (() => void) | null = null
  start = vi.fn()
  stop = vi.fn(() => this.onend?.())
  abort = vi.fn()
  constructor() {
    Recognition.last = this
  }
  hear(...guesses: string[]) {
    this.onresult?.({
      results: [guesses.map((transcript) => ({ transcript }))],
    })
    this.onend?.()
  }
  fail(error: string) {
    this.onerror?.({ error })
    this.onend?.()
  }
}
const given = vi.fn()
function Page({ open }: { open: OpenPrompt }) {
  const [value, setValue] = useState<GivenAnswer | null>(null)
  return (
    <OpenAnswer
      id="q"
      open={open}
      value={value}
      onChange={(answer) => {
        given(answer)
        setValue(answer)
      }}
      disabled={false}
      language="en"
    />
  )
}
beforeEach(() => given.mockClear())
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
const press = (name: RegExp) =>
  userEvent.click(screen.getByRole('button', { name }))

it('explains where the voice goes before the microphone is first used', async () => {
  vi.stubGlobal('webkitSpeechRecognition', Recognition)
  render(<Page open={{ kind: 'speak', words: 'I am ready.' }} />)
  await press(/^Speak$/)
  expect(screen.getByText(/never records or keeps your voice/)).toBeTruthy()
  expect(Recognition.last).toBeUndefined()
  await press(/use the microphone/)
  expect(Recognition.last.start).toHaveBeenCalledOnce()
  expect(Recognition.last.lang).toBe('en-US')
  act(() => Recognition.last.hear('I am ready', 'I am Reddy'))
  expect(given).toHaveBeenLastCalledWith({
    heard: ['I am ready', 'I am Reddy'],
  })
  expect(screen.getByText('I am ready')).toBeTruthy()

  // The second time it starts at once, and problems are explained.
  await press(/Say it again/)
  act(() => Recognition.last.fail('not-allowed'))
  expect(screen.getByRole('alert').textContent).toMatch(/turned off/)
  expect(given).toHaveBeenLastCalledWith(null)
  await press(/can’t say this/)
  expect(given).toHaveBeenLastCalledWith({ heard: [''] })
})
it('offers a way on when the browser cannot check speaking', async () => {
  render(<Page open={{ kind: 'speak', words: null }} />)
  expect(screen.getByRole('alert').textContent).toMatch(/Chrome or Edge/)
  expect(screen.queryByRole('button', { name: /^Speak$/ })).toBeNull()
  await press(/can’t say this/)
  expect(given).toHaveBeenLastCalledWith({ heard: [''] })
})
it('takes a typed answer', async () => {
  render(<Page open={{ kind: 'write', exact: true }} />)
  const box = screen.getByLabelText('Your answer in English')
  expect(screen.getByText(/capital letters/)).toBeTruthy()
  await userEvent.type(box, 'A cat.')
  expect(given).toHaveBeenLastCalledWith({ typed: 'A cat.' })
  await userEvent.clear(box)
  expect(given).toHaveBeenLastCalledWith(null)
  await press(/don’t know/)
  expect(given).toHaveBeenLastCalledWith({ typed: '' })
})
