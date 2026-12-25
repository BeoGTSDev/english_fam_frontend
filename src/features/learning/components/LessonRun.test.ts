import { expect, it } from 'vitest'
import type { StepQuestion } from '../../content'
import { isRight } from './LessonRun'

const say = (answer: string) =>
  ({ kind: 'say', options: [], answers: [answer] }) as unknown as StepQuestion

it('hears short forms and numbers as the full words', () => {
  const hears = (answer: string, ...heard: string[]) =>
    isRight(say(answer), { heard })
  expect(hears('I am ten years old.', "I'm 10 years old")).toBe(true)
  expect(hears("He doesn't like tea.", 'he does not like tea')).toBe(true)
  expect(hears("He doesn't like tea.", "he don't like tea")).toBe(false)
  expect(hears('Four.', 'fourteen')).toBe(false)
  expect(isRight(say("I'm happy."), { typed: 'I am happy' })).toBe(false)
})
