import type { SignInHandler } from '../auth.types'
import {
  SessionNotice,
  type SessionNoticeCode,
} from '../components/SessionNotice'
import { useLoginLanguage } from '../hooks/useLoginLanguage'
import { emailLoginCopy } from '../login.copy'
import { LoginPage } from './LoginPage'

export function SignInPage({
  onSignIn,
  notice = null,
}: {
  onSignIn: SignInHandler
  notice?: SessionNoticeCode | null
}) {
  const { language, choose } = useLoginLanguage()
  const other = language === 'vi' ? 'en' : 'vi'
  return (
    <>
      {notice && <SessionNotice code={notice} language={language} />}
      <div lang={language} className="relative">
        <LoginPage onSignIn={onSignIn} copy={emailLoginCopy[language]} />
        <button
          type="button"
          lang={other}
          className="absolute top-4 right-4 min-h-11 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          onClick={() => choose(other)}
        >
          {other === 'vi' ? 'Tiếng Việt' : 'English'}
        </button>
      </div>
    </>
  )
}
