/** The browser's own speech recognition. Its maker turns the voice into text. */
export type RecognitionProblem = 'blocked' | 'silent' | 'failed'

type Guess = { transcript: string }
type Recogniser = {
  lang: string
  maxAlternatives: number
  interimResults: boolean
  continuous: boolean
  onresult: ((event: { results: ArrayLike<ArrayLike<Guess>> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}
type RecogniserClass = new () => Recogniser

const recogniser = (): RecogniserClass | null => {
  if (typeof window === 'undefined') return null
  const host = window as unknown as Record<string, RecogniserClass | undefined>
  return host.SpeechRecognition ?? host.webkitSpeechRecognition ?? null
}
export const canRecognise = () => recogniser() !== null
const longestAnswer = 20_000

/** Listens once. Returns a way to finish early and a way to give up. */
export function recognise(events: {
  onHeard: (guesses: string[]) => void
  onProblem: (problem: RecognitionProblem) => void
}): { finish: () => void; cancel: () => void } {
  const Recognition = recogniser()
  if (!Recognition) {
    events.onProblem('failed')
    return { finish: () => {}, cancel: () => {} }
  }
  const session = new Recognition()
  session.lang = 'en-US'
  session.maxAlternatives = 3
  session.interimResults = false
  session.continuous = false
  let guesses: string[] = []
  let problem: RecognitionProblem = 'silent'
  let over = false
  const timer = setTimeout(() => session.stop(), longestAnswer)
  const close = () => {
    clearTimeout(timer)
    over = true
  }
  session.onresult = ({ results }) => {
    const parts = Array.from(results, (result) =>
      Array.from(result, (guess) => guess.transcript.trim()),
    )
    // The first guess of every part, then single parts with other guesses.
    guesses = [
      parts.map((part) => part[0] ?? '').join(' '),
      ...(parts.length === 1 ? parts[0]!.slice(1) : []),
    ]
      .filter(Boolean)
      .map((guess) => guess.slice(0, 500))
  }
  session.onerror = ({ error }) => {
    problem =
      error === 'not-allowed' || error === 'service-not-allowed'
        ? 'blocked'
        : error === 'no-speech' || error === 'aborted'
          ? 'silent'
          : 'failed'
  }
  session.onend = () => {
    if (over) return
    close()
    if (guesses.length > 0) events.onHeard(guesses)
    else events.onProblem(problem)
  }
  try {
    session.start()
  } catch {
    close()
    events.onProblem('failed')
  }
  return {
    finish: () => session.stop(),
    cancel: () => {
      close()
      session.abort()
    },
  }
}
