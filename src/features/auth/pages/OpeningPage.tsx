import { Button, LoadFailed, Spinner } from '../../../shared/ui/ui'
import { useLoginLanguage } from '../hooks/useLoginLanguage'
import { useSlow } from '../hooks/useSlow'
import { emailLoginCopy } from '../login.copy'

/** Under the logo of the opening screen, while a Student who stays signed in is let in. */
export function OpeningPage({
  failed,
  onRetry,
  onSignOut,
}: {
  failed: boolean
  onRetry: () => void
  onSignOut: () => void
}) {
  const { language } = useLoginLanguage()
  const c = emailLoginCopy[language]
  const slow = useSlow(!failed)
  return (
    <main
      lang={language}
      className="mx-auto flex max-w-sm flex-col items-center gap-6 text-center"
    >
      {failed ? (
        <LoadFailed
          message={c.openingFailed}
          retry={c.retry}
          onRetry={onRetry}
        />
      ) : (
        <p role="status" className="flex items-center gap-2.5 text-ink-soft">
          <Spinner />
          {c.opening}
        </p>
      )}
      {(failed || slow) && (
        <Button kind="soft" onClick={onSignOut}>
          {c.signInAgain}
        </Button>
      )}
    </main>
  )
}
