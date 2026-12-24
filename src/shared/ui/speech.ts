import { useEffect, useState } from 'react'

export type Script = { text: string; rate: number }

const engine = () =>
  typeof window !== 'undefined' && 'speechSynthesis' in window
    ? window.speechSynthesis
    : null
const isEnglish = (voice: SpeechSynthesisVoice) => /^en\b/i.test(voice.lang)

export const canSpeak = () => engine() !== null
export const stopSpeaking = () => engine()?.cancel()

/** "A:" and "B:" at the start of a line name two speakers and are not read out. */
export function speechLines(text: string) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const part = /^([AB]):\s*(.+)$/.exec(line)
      return { second: part?.[1] === 'B', text: part?.[2] ?? line }
    })
}

/**
 * Prefers a voice stored on the device. Some browsers only offer online voices;
 * they receive the lesson text, never anything about the student.
 */
export function speak(
  { text, rate }: Script,
  events: { onEnd?: () => void; onError?: () => void } = {},
) {
  const synth = engine()
  if (!synth) return events.onError?.()
  synth.cancel()
  const english = synth
    .getVoices()
    .filter(isEnglish)
    .sort((a, b) => Number(b.localService) - Number(a.localService))
  const main = english.find((voice) => /^en[-_]US/i.test(voice.lang))
  const other = english.find((voice) => voice !== (main ?? english[0]))
  const lines = speechLines(text)
  lines.forEach((line, index) => {
    const speech = new SpeechSynthesisUtterance(line.text)
    const voice = line.second ? (other ?? main) : (main ?? english[0])
    speech.lang = voice?.lang ?? 'en-US'
    if (voice) speech.voice = voice
    speech.rate = rate
    // With one voice on the device, a different pitch tells the speakers apart.
    if (line.second && !other) speech.pitch = 1.4
    if (index === lines.length - 1) speech.onend = () => events.onEnd?.()
    speech.onerror = (event) => {
      if (event.error === 'canceled' || event.error === 'interrupted')
        events.onEnd?.()
      else events.onError?.()
    }
    synth.speak(speech)
  })
}

/** True once it is certain that this device has no English voice. */
export function useNoEnglishVoice() {
  const [missing, setMissing] = useState(() => !canSpeak())
  useEffect(() => {
    const synth = engine()
    if (!synth) return
    const check = () => {
      const voices = synth.getVoices()
      setMissing(voices.length > 0 && !voices.some(isEnglish))
    }
    check()
    synth.addEventListener?.('voiceschanged', check)
    return () => synth.removeEventListener?.('voiceschanged', check)
  }, [])
  return missing
}
