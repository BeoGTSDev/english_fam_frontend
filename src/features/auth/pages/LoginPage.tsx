import type { ReactNode } from 'react'
import type { SignInHandler } from '../auth.types'
import { LoginForm } from '../components/LoginForm'
import { LoginThemeToggle } from '../components/LoginThemeToggle'
import { cycleTheme, useTheme } from '../../../shared/theme/theme-store'
import { People } from '../../../shared/people/People'
import { englishLoginCopy, type LoginCopy } from '../login.copy'
import '../styles/login.css'

interface LoginPageProps {
  onSignIn: SignInHandler
  copy?: LoginCopy
  /** Beside the choice of colors. */
  children?: ReactNode
}

export function LoginPage({ onSignIn, copy, children }: LoginPageProps) {
  const theme = useTheme()
  const resolvedCopy = copy ?? englishLoginCopy

  return (
    <main className="auth-page sky">
      <div className="roofs" />
      <div className="roofs n" />
      <div className="auth-ground" />
      <div className="tet-branch" />
      <div className="tet-lanterns" />
      <People
        who={[
          ['be', 'cheer'],
          ['me', 'wave'],
        ]}
        className="auth-family auth-family--left"
      />
      <People
        who={[
          ['chi', 'wave'],
          ['an', 'cheer'],
        ]}
        className="auth-family"
      />

      <section className="auth-card">
        {children}
        <LoginThemeToggle
          theme={theme}
          switchToThemeLabel={resolvedCopy.switchToTheme}
          onCycleTheme={cycleTheme}
        />
        <LoginForm onSignIn={onSignIn} copy={resolvedCopy} />
      </section>
    </main>
  )
}
