import { useEffect, useRef, useState } from 'react'
import type { AppLanguage } from '../i18n/language'
import type { GivenAnswer, OpenPrompt } from '../question/answer'
import { canRecognise, recognise, type RecognitionProblem } from './recognition'
import { Speak } from './Speak'
import { stopSpeaking } from './speech'
import { Alert, Button, focusRing } from './ui'

const copy = {
  en: {
    model: 'Listen first',
    start: 'Speak',
    again: 'Say it again',
    finish: 'I have finished',
    listening: 'Listening… say it now.',
    heard: 'The browser heard:',
    unable: 'I can’t say this',
    unknown: 'I don’t know',
    given: 'No answer. You will see a good answer after you check.',
    none: 'No answer.',
    label: 'Your answer in English',
    exact: 'Remember capital letters and the mark at the end.',
    noticeTitle: 'Before you speak',
    notice:
      'The company that makes your browser (such as Google, Apple or Microsoft) turns your voice into text. EnglishFam never records or keeps your voice. Children: ask an adult first.',
    agree: 'OK, use the microphone',
    missing:
      'This browser cannot check speaking. Open EnglishFam in Chrome or Edge, or in Safari on an iPhone or iPad.',
    problem: {
      blocked:
        'The microphone is turned off for this page. Allow it in the browser settings, then try again.',
      silent: 'Nothing was heard. Move closer and try again.',
      failed:
        'The speaking check did not work. Check the internet and try again.',
    } satisfies Record<RecognitionProblem, string>,
  },
  vi: {
    model: 'Nghe mẫu trước',
    start: 'Nói',
    again: 'Nói lại',
    finish: 'Nói xong rồi',
    listening: 'Đang nghe… hãy nói đi nào.',
    heard: 'Trình duyệt nghe được:',
    unable: 'Mình không nói được câu này',
    unknown: 'Mình không biết',
    given: 'Chưa trả lời. Đáp án mẫu sẽ hiện sau khi kiểm tra.',
    none: 'Chưa trả lời.',
    label: 'Câu trả lời bằng tiếng Anh',
    exact: 'Nhớ viết hoa đúng chỗ và có dấu ở cuối câu.',
    noticeTitle: 'Trước khi nói',
    notice:
      'Hãng làm ra trình duyệt (như Google, Apple hoặc Microsoft) sẽ đổi giọng nói thành chữ. EnglishFam không ghi âm và không lưu giọng nói. Các con hãy hỏi người lớn trước nhé.',
    agree: 'Đồng ý, dùng micro',
    missing:
      'Trình duyệt này chưa kiểm tra được phần nói. Hãy mở EnglishFam bằng Chrome hoặc Edge, hoặc Safari trên iPhone, iPad.',
    problem: {
      blocked:
        'Trang này chưa được dùng micro. Hãy cho phép trong phần cài đặt của trình duyệt rồi thử lại.',
      silent: 'Chưa nghe thấy gì. Hãy lại gần hơn rồi thử lại.',
      failed: 'Chưa kiểm tra được phần nói. Hãy xem lại mạng rồi thử lại.',
    } satisfies Record<RecognitionProblem, string>,
  },
}
type Props = {
  value: GivenAnswer | null
  onChange: (value: GivenAnswer | null) => void
  disabled: boolean
  language: AppLanguage
}

// Asked once after each page load, before the microphone is used.
let agreed = false

const linkButton = `min-h-11 rounded-lg px-2 font-medium text-action underline-offset-4 hover:underline disabled:text-ink-soft ${focusRing}`

function Spoken({
  words,
  value,
  onChange,
  disabled,
  language,
}: Props & { words: string | null }) {
  const c = copy[language]
  const [state, setState] = useState<
    'idle' | 'notice' | 'listening' | RecognitionProblem
  >('idle')
  const session = useRef<ReturnType<typeof recognise> | null>(null)
  useEffect(() => () => session.current?.cancel(), [])
  const heard = value && 'heard' in value ? (value.heard[0] ?? '') : null

  const listen = () => {
    stopSpeaking()
    onChange(null)
    setState('listening')
    session.current = recognise({
      onHeard: (guesses) => {
        setState('idle')
        onChange({ heard: guesses })
      },
      onProblem: setState,
    })
  }
  return (
    <div className="space-y-4">
      {words && (
        <div className="flex items-center gap-4 rounded-xl bg-brand-subtle p-4">
          <Speak text={words} label={c.model} />
          <p lang="en" className="text-xl font-semibold">
            {words}
          </p>
        </div>
      )}
      {disabled ? null : !canRecognise() ? (
        <Alert tone="danger">{c.missing}</Alert>
      ) : state === 'notice' ? (
        <div className="space-y-3 rounded-xl border border-line p-4">
          <p className="font-semibold">{c.noticeTitle}</p>
          <p className="text-ink-soft">{c.notice}</p>
          <Button
            type="button"
            onClick={() => {
              agreed = true
              listen()
            }}
          >
            {c.agree}
          </Button>
        </div>
      ) : state === 'listening' ? (
        <Button
          type="button"
          icon="check"
          onClick={() => session.current?.finish()}
        >
          {c.finish}
        </Button>
      ) : (
        <Button
          type="button"
          kind={heard ? 'secondary' : 'primary'}
          icon="mic"
          onClick={() => (agreed ? listen() : setState('notice'))}
        >
          {heard ? c.again : c.start}
        </Button>
      )}
      <div role="status" className="empty:-mt-4">
        {state === 'listening' ? (
          <p className="font-medium text-action">{c.listening}</p>
        ) : heard ? (
          <p>
            <span className="text-ink-soft">{c.heard} </span>
            <strong lang="en">{heard}</strong>
          </p>
        ) : heard === '' ? (
          <p className="text-ink-soft">{disabled ? c.none : c.given}</p>
        ) : null}
      </div>
      {(state === 'blocked' || state === 'silent' || state === 'failed') && (
        <Alert tone="danger">{c.problem[state]}</Alert>
      )}
      {heard === null && state !== 'listening' && !disabled && (
        <button
          type="button"
          className={linkButton}
          onClick={() => {
            setState('idle')
            onChange({ heard: [''] })
          }}
        >
          {c.unable}
        </button>
      )}
    </div>
  )
}

function Typed({
  id,
  exact,
  value,
  onChange,
  disabled,
  language,
}: Props & { id: string; exact: boolean }) {
  const c = copy[language]
  const typed = value && 'typed' in value ? value.typed : null
  return (
    <div className="space-y-3">
      <label htmlFor={id} className="block font-medium">
        {c.label}
      </label>
      <input
        id={id}
        lang="en"
        type="text"
        maxLength={300}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        disabled={disabled}
        aria-describedby={exact ? `${id}-help` : undefined}
        value={typed ?? ''}
        onChange={({ target }) =>
          onChange(target.value.trim() ? { typed: target.value } : null)
        }
        className={`min-h-12 w-full rounded-xl border-2 border-line bg-surface px-4 text-lg ${focusRing}`}
      />
      {exact && (
        <p id={`${id}-help`} className="text-sm text-ink-soft">
          {c.exact}
        </p>
      )}
      <div role="status" className="empty:-mt-3">
        {typed === '' && (
          <p className="text-ink-soft">{disabled ? c.none : c.given}</p>
        )}
      </div>
      {typed === null && !disabled && (
        <button
          type="button"
          className={linkButton}
          onClick={() => onChange({ typed: '' })}
        >
          {c.unknown}
        </button>
      )}
    </div>
  )
}

/** The place to say or type an answer. */
export function OpenAnswer({
  id,
  open,
  ...props
}: Props & { id: string; open: OpenPrompt }) {
  return open.kind === 'speak' ? (
    <Spoken words={open.words} {...props} />
  ) : (
    <Typed id={`${id}-typed`} exact={open.exact} {...props} />
  )
}
