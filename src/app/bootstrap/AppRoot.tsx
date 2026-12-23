import { SessionNotice, SignInPage, useAuthSession } from '../../features/auth'
import { languageOf } from '../../shared/i18n/language'
import { AppShell } from '../layouts/AppShell'
import { RoleLayout } from '../layouts/RoleLayout'

export function AppRoot() {
  const { profile, notice, signIn, signOut, request } = useAuthSession()
  return (
    <AppShell>
      {notice && profile && (
        <SessionNotice code={notice} language={languageOf(profile.locale)} />
      )}
      {profile ? (
        <RoleLayout
          key={profile.profile_id}
          role={profile.role}
          displayName={profile.display_name}
          locale={profile.locale}
          request={request}
          onSignOut={() => void signOut()}
        />
      ) : (
        <SignInPage onSignIn={signIn} notice={notice} />
      )}
    </AppShell>
  )
}
