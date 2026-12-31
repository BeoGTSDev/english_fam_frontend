import { useEffect } from 'react'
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
  // Going back from here returns to the public page, which main.ts opens.
  useEffect(() => {
    const leave = () => {
      if (!window.location.hash) window.location.reload()
    }
    window.addEventListener('hashchange', leave)
    return () => window.removeEventListener('hashchange', leave)
  }, [])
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
