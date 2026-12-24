import { useEffect, useState } from 'react'
import type { AppLanguage } from '../i18n/language'
import { Icon } from './Icon'
import {
  canSpeak,
  speak,
  speechLines,
  stopSpeaking,
  useNoEnglishVoice,
  type Script,
} from './speech'
import { Alert, Button, focusRing } from './ui'

const copy = {
  en: {
    listen: 'Listen',
    again: 'Listen again',
    playing: 'Playing…',
    words: 'Words read aloud',
    missing:
      'This device cannot read English aloud. Ask an adult to add an English voice in the device settings, or use another phone or computer.',
    failed: 'The sound did not play. Check the volume and try again.',
  },
  vi: {
    listen: 'Nghe',
    again: 'Nghe lại',
    playing: 'Đang đọc…',
    words: 'Nội dung được đọc',
    missing:
      'Máy này chưa đọc được tiếng Anh. Hãy nhờ người lớn thêm giọng đọc tiếng Anh trong phần cài đặt của máy, hoặc dùng điện thoại hay máy tính khác.',
    failed: 'Chưa phát được âm thanh. Hãy kiểm tra âm lượng rồi thử lại.',
  },
}

/** Reads one English example aloud. */
export function Speak({
  text,
  label,
  rate = 0.85,
}: {
  text: string
  label: string
  rate?: number
}) {
  useEffect(() => stopSpeaking, [])
  if (!canSpeak()) return null
  return (
    <button
      type="button"
      aria-label={`${label}: ${text}`}
      title={label}
      className={`grid size-11 shrink-0 place-items-center rounded-full bg-action/12 text-action-hover hover:bg-action/20 ${focusRing}`}
      onClick={() => speak({ text, rate })}
    >
      <Icon name="volume" />
    </button>
  )
}

/** What is read aloud, with a face for each of two speakers. */
export function SpokenLines({ text }: { text: string }) {
  return speechLines(text).map((line, index) => (
    <p key={index} lang="en">
      {text.includes('\n') && (line.second ? '👩 ' : '👦 ')}
      {line.text}
    </p>
  ))
}

/** The sound of a listening question. The words stay hidden until `reveal`. */
export function Listen({
  script,
  language,
  reveal = false,
}: {
  script: Script
  language: AppLanguage
  reveal?: boolean
}) {
  const c = copy[language]
  const missing = useNoEnglishVoice()
  const [state, setState] = useState<'new' | 'playing' | 'played' | 'failed'>(
    'new',
  )
  useEffect(() => {
    setState('new')
    return stopSpeaking
  }, [script.text])
  return (
    <div className="mb-5 space-y-3 last:mb-0">
      {missing ? (
        <Alert tone="danger">{c.missing}</Alert>
      ) : (
        <Button
          type="button"
          kind="tinted"
          icon="volume"
          onClick={() => {
            setState('playing')
            speak(script, {
              onEnd: () => setState('played'),
              onError: () => setState('failed'),
            })
          }}
        >
          {state === 'playing'
            ? c.playing
            : state === 'played'
              ? c.again
              : c.listen}
        </Button>
      )}
      {state === 'failed' && <Alert tone="danger">{c.failed}</Alert>}
      {reveal && (
        <div className="rounded-xl bg-canvas px-4 py-3">
          <p className="text-sm text-ink-soft">{c.words}</p>
          <SpokenLines text={script.text} />
        </div>
      )}
    </div>
  )
}
