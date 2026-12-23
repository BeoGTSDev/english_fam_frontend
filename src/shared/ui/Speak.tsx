import { useEffect } from 'react'
import { Icon } from './Icon'
import { focusRing } from './ui'

const supported = () =>
  typeof window !== 'undefined' && 'speechSynthesis' in window

/** Reads English aloud with the device's own voice; nothing leaves the device. */
export function Speak({ text, label }: { text: string; label: string }) {
  useEffect(
    () => () => {
      if (supported()) window.speechSynthesis.cancel()
    },
    [],
  )
  if (!supported()) return null
  return (
    <button
      type="button"
      aria-label={`${label}: ${text}`}
      title={label}
      className={`grid size-11 shrink-0 place-items-center rounded-full bg-white text-action shadow-card hover:bg-slate-50 ${focusRing}`}
      onClick={() => {
        const speech = new SpeechSynthesisUtterance(text)
        speech.lang = 'en-US'
        speech.rate = 0.85
        window.speechSynthesis.cancel()
        window.speechSynthesis.speak(speech)
      }}
    >
      <Icon name="volume" />
    </button>
  )
}
