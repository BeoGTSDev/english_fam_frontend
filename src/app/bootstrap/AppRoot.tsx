import { SignInPage, useAuthSession } from '../../features/auth'
import { AppShell } from '../layouts/AppShell'
import { RoleLayout } from '../layouts/RoleLayout'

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
        <SignInPage onSignIn={signIn} />
      )}
    </AppShell>
  )
}
