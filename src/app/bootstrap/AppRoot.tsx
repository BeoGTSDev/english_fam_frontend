import { AppShell } from '../layouts/AppShell'
import { RoleLayout } from '../layouts/RoleLayout'
import { LoginPage } from '../../features/auth/pages/LoginPage'
import { useAuthSession } from '../../features/auth/hooks/useAuthSession'
import { englishLoginCopy } from '../../features/auth/login.copy'

export function AppRoot() {
  const { profile, notice, signIn, signOut, request } = useAuthSession()
  return (
    <AppShell>
      {notice && (
        <p role="status" className="p-4 text-center">
          {notice}
        </p>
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
        <LoginPage
          onSignIn={signIn}
          copy={{
            ...englishLoginCopy,
            usernameLabel: 'Email',
            usernamePlaceholder: 'Enter your account email',
            usernameRequired: 'Enter your account email.',
          }}
        />
      )}
    </AppShell>
  )
}
