import { Alert } from '../../../shared/ui/ui'

/** The result of the last change, kept in view while scrolling. */
export function Notices({ notice, error }: { notice: string; error: string }) {
  if (!notice && !error) return null
  return (
    <div className="sticky top-18 z-10 lg:top-4">
      <Alert tone={error ? 'danger' : 'success'}>{error || notice}</Alert>
    </div>
  )
}
