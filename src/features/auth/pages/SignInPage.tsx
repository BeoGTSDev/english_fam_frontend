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
      <div lang={language}>
        <LoginPage onSignIn={onSignIn} copy={emailLoginCopy[language]}>
          <button
            type="button"
            lang={other}
            title={other === 'vi' ? 'Tiếng Việt' : 'English'}
            aria-label={other === 'vi' ? 'Tiếng Việt' : 'English'}
            className="auth-language-toggle"
            onClick={() => choose(other)}
          >
            {other.toUpperCase()}
          </button>
        </LoginPage>
      </div>
    </>
  )
}
