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
    none: 'No answer.',
    label: 'Your answer in English',
    exact: 'Remember capital letters and the mark at the end.',
    more: 'Go on speaking',
    clear: 'Start again',
    words: (n: number, least: number) =>
      least ? `${n} of at least ${least} words` : `${n} words`,
    talk: (prepare: number, seconds: number) =>
      `${prepare ? `Think for ${prepare} seconds, then talk` : 'Talk'} for about ${seconds} seconds. You can speak sentence by sentence.`,
    noticeTitle: 'Before you speak',
    notice:
      'The company that makes your browser (such as Google, Apple or Microsoft) turns your voice into text. The English Family never records or keeps your voice. Children: ask an adult first.',
    recordNotice:
      'Your voice is recorded in this part, so that the administrator can mark it. The recording is deleted when the results are out. The company that makes your browser also turns your voice into text. Children: ask an adult first.',
    agree: 'OK, use the microphone',
    missing:
      'This browser cannot check speaking. Open The English Family in Chrome or Edge, or in Safari on an iPhone or iPad.',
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
    none: 'Chưa trả lời.',
    label: 'Câu trả lời bằng tiếng Anh',
    exact: 'Nhớ viết hoa đúng chỗ và có dấu ở cuối câu.',
    more: 'Nói tiếp',
    clear: 'Nói lại từ đầu',
    words: (n: number, least: number) =>
      least ? `${n} từ, cần ít nhất ${least} từ` : `${n} từ`,
    talk: (prepare: number, seconds: number) =>
      `${prepare ? `Nghĩ ${prepare} giây, rồi nói` : 'Nói'} khoảng ${seconds} giây. Bạn có thể nói từng câu một.`,
    noticeTitle: 'Trước khi nói',
    notice:
      'Hãng làm ra trình duyệt (như Google, Apple hoặc Microsoft) sẽ đổi giọng nói thành chữ. The English Family không ghi âm và không lưu giọng nói. Nếu còn nhỏ, bạn hỏi người lớn trước nhé.',
    recordNotice:
      'Phần này có ghi âm giọng nói để quản trị viên chấm. Bản ghi âm được xóa khi có kết quả. Hãng làm ra trình duyệt cũng đổi giọng nói thành chữ. Nếu còn nhỏ, bạn hỏi người lớn trước nhé.',
    agree: 'Đồng ý, dùng micro',
    missing:
      'Trình duyệt này chưa kiểm tra được phần nói. Hãy mở The English Family bằng Chrome hoặc Edge, hoặc Safari trên iPhone, iPad.',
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
  /** Starts to record the voice; without it the voice is never kept. */
  onRecord?: () => void
}

// Asked once after each page load, before the microphone is used, and again
// before the voice is recorded.
const agreed = { use: false, record: false }

const linkButton = `-ml-2 min-h-11 rounded-lg px-2 font-medium text-action underline-offset-4 hover:underline disabled:text-ink-soft ${focusRing}`

function Spoken({
  words,
  adding = false,
  value,
  onChange,
  disabled,
  language,
  onRecord,
}: Props & {
  words: string | null
  /** Each time adds to a longer talk instead of taking its place. */
  adding?: boolean
}) {
  const c = copy[language]
  const consent = onRecord ? 'record' : 'use'
  const [state, setState] = useState<
    'idle' | 'notice' | 'listening' | RecognitionProblem
  >('idle')
  const session = useRef<ReturnType<typeof recognise> | null>(null)
  useEffect(() => () => session.current?.cancel(), [])
  const heard = !value
    ? null
    : 'heard' in value
      ? (value.heard[0] ?? '')
      : 'typed' in value
        ? value.typed
        : null

  const listen = () => {
    stopSpeaking()
    onRecord?.()
    if (!adding) onChange(null)
    setState('listening')
    session.current = recognise({
      onHeard: (guesses) => {
        setState('idle')
        onChange(
          adding
            ? { typed: `${heard ?? ''} ${guesses[0]}`.trim().slice(0, 5000) }
            : { heard: guesses },
        )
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
          <p className="text-ink-soft">
            {onRecord ? c.recordNotice : c.notice}
          </p>
          <Button
            type="button"
            onClick={() => {
              agreed[consent] = true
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
          kind="tinted"
          icon="mic"
          onClick={() => (agreed[consent] ? listen() : setState('notice'))}
        >
          {!heard ? c.start : adding ? c.more : c.again}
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
          <p className="text-ink-soft">{c.none}</p>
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
            onChange(adding ? { typed: '' } : { heard: [''] })
          }}
        >
          {c.unable}
        </button>
      )}
      {adding && heard && state !== 'listening' && !disabled && (
        <button
          type="button"
          className={linkButton}
          onClick={() => onChange(null)}
        >
          {c.clear}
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
        {typed === '' && <p className="text-ink-soft">{c.none}</p>}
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

function Long({
  id,
  open,
  ...props
}: Props & { id: string; open: Extract<OpenPrompt, { kind: 'long' }> }) {
  const c = copy[props.language]
  const typed = props.value && 'typed' in props.value ? props.value.typed : ''
  return (
    <div className="space-y-3">
      {!open.talk && (
        <p className="text-sm text-ink-soft">
          {c.words(typed.match(/\S+/g)?.length ?? 0, open.least)}
        </p>
      )}
      {open.talk ? (
        <>
          <p className="text-ink-soft">{c.talk(open.prepare, open.seconds)}</p>
          <Spoken words={null} adding {...props} />
        </>
      ) : (
        <textarea
          id={id}
          lang="en"
          aria-label={c.label}
          rows={10}
          maxLength={5000}
          spellCheck={false}
          autoCorrect="off"
          disabled={props.disabled}
          value={typed}
          onChange={({ target }) =>
            props.onChange(target.value ? { typed: target.value } : null)
          }
          className={`w-full rounded-xl border-2 border-line bg-surface p-4 text-lg leading-relaxed ${focusRing}`}
        />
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
  return open.kind === 'long' ? (
    <Long id={`${id}-long`} open={open} {...props} />
  ) : open.kind === 'speak' ? (
    <Spoken words={open.words} {...props} />
  ) : (
    <Typed id={`${id}-typed`} exact={open.exact} {...props} />
  )
}
