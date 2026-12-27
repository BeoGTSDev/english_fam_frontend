// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MarkTask, MarkedTasks } from './LongTasks'

afterEach(cleanup)
const part = (en: string, max: number) => ({
  name: { en, vi: en },
  max,
  marks: [{ from: 0, text: { en: `${en} meaning`, vi: '' } }],
})
const guide = [part('Task', 2), part('Words', 3)]

it('saves only when every part has a mark', () => {
  const onSave = vi.fn()
  render(
    <MarkTask
      task={{ guide, sample: 'A sample.' }}
      marks={null}
      busy={false}
      language="en"
      onSave={onSave}
    />,
  )
  const save = screen.getByRole('button', { name: /Save the marks/ })
  fireEvent.click(screen.getAllByRole('radio', { name: '0' })[0]!)
  expect(screen.getByText('Task meaning')).toBeTruthy()
  expect(save.hasAttribute('disabled')).toBe(true)
  fireEvent.click(screen.getAllByRole('radio', { name: '2' })[1]!)
  fireEvent.click(screen.getByRole('button', { name: /2\/5/ }))
  expect(onSave).toHaveBeenCalledWith({ points: [0, 2], comment: '' })
})
it('shows the student the points, the comment and the own answer', () => {
  render(
    <MarkedTasks
      tasks={[
        {
          text: 'Write.',
          answer: 'Hello.',
          guide,
          points: [1, 3],
          comment: 'Good.',
        },
      ]}
      language="en"
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: /4\/5/ }))
  expect(screen.getByText('Hello.')).toBeTruthy()
  expect(screen.getByText('“Good.”')).toBeTruthy()
})
