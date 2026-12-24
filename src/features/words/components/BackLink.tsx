import { Icon } from '../../../shared/ui/Icon'
import { focusRing } from '../../../shared/ui/ui'

export function BackLink({ text }: { text: string }) {
  return (
    <a
      href="#/words"
      className={`-mt-2 -mb-1 inline-flex min-h-11 items-center gap-1.5 rounded-lg font-medium text-ink-soft hover:text-ink ${focusRing}`}
    >
      <Icon name="back" />
      {text}
    </a>
  )
}
