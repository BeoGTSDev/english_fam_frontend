import { FirstDetails } from '../../features/accounts'
import {
  OpeningPage,
  SessionNotice,
  SignInPage,
  useAuthSession,
} from '../../features/auth'
import { languageOf } from '../../shared/i18n/language'
import { Launch } from '../../shared/ui/Launch'
import { AppShell } from '../layouts/AppShell'
import { RoleLayout } from '../layouts/RoleLayout'

export function AppRoot() {
  const { profile, notice, opening, open, signIn, signOut, request } =
    useAuthSession()
  const app = profile && (
    <RoleLayout
      key={profile.profile_id}
      role={profile.role}
      displayName={profile.display_name}
      locale={profile.locale}
      request={request}
      onSignOut={() => void signOut()}
    />
  )
  return (
    <AppShell>
      {notice && profile && (
        <SessionNotice code={notice} language={languageOf(profile.locale)} />
      )}
      {profile ? (
        profile.role === 'ADMIN' ? (
          app
        ) : (
          <FirstDetails
            key={profile.profile_id}
            request={request}
            locale={profile.locale}
            displayName={profile.display_name}
            onSignOut={() => void signOut()}
          >
            {app}
          </FirstDetails>
        )
      ) : (
        !opening && <SignInPage onSignIn={signIn} notice={notice} />
      )}
      <Launch
        waiting={
          opening && (
            <OpeningPage
              failed={opening === 'failed'}
              onRetry={() => void open()}
              onSignOut={() => void signOut()}
            />
          )
        }
      />
    </AppShell>
  )
}
