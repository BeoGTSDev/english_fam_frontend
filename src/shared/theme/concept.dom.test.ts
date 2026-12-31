// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { currentConcept, startConcept } from './concept'

const answer = (concept: string) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ data: { concept } })),
  )
const shown = () => document.documentElement.dataset.concept

beforeEach(() => {
  localStorage.clear()
  vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.test')
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it('starts with Tết, then follows what the administrator chose', async () => {
  answer('NONE')
  startConcept()
  expect(shown()).toBe('TET')
  await vi.waitFor(() => expect(shown()).toBe('NONE'))

  // The next visit starts with it at once, also while the server is asleep.
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('asleep')))
  startConcept()
  expect(currentConcept()).toBe('NONE')
})

it('keeps the look when the server names one that is unknown', async () => {
  answer('OTHER')
  startConcept()
  await new Promise((done) => setTimeout(done, 20))
  expect(shown()).toBe('TET')
})
