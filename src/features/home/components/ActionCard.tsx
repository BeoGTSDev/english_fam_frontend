import { Icon, type IconName } from '../../../shared/ui/Icon'
import { focusRing } from '../../../shared/ui/ui'

export function ActionCard({
  href,
  icon,
  title,
  text,
}: {
  href: string
  icon: IconName
  title: string
  text: string
}) {
  return (
    <a
      href={href}
      className={`flex items-center gap-4 rounded-2xl border border-line-soft bg-white p-5 shadow-card transition-colors hover:border-action ${focusRing}`}
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-subtle text-action">
        <Icon name={icon} className="size-6" />
      </span>
      <span className="min-w-0 grow">
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-ink-soft">{text}</span>
      </span>
      <Icon name="next" className="size-5 text-ink-soft" />
    </a>
  )
}
