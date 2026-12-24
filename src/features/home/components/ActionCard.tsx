import { Icon, type IconName } from '../../../shared/ui/Icon'
import { focusRing } from '../../../shared/ui/ui'

type Props = { icon: IconName; title: string; text: string } & (
  | { href: string; onClick?: never; disabled?: never }
  | { href?: never; onClick: () => void; disabled?: boolean }
)

/** A large link, or a button when something must happen before the page opens. */
export function ActionCard({
  icon,
  title,
  text,
  href,
  onClick,
  disabled,
}: Props) {
  const style = `flex w-full items-center gap-4 rounded-2xl border border-line-soft bg-surface p-5 text-left shadow-card transition-colors hover:border-action disabled:opacity-60 ${focusRing}`
  const content = (
    <>
      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-subtle text-action">
        <Icon name={icon} className="size-6" />
      </span>
      <span className="min-w-0 grow">
        <span className="block font-semibold">{title}</span>
        {text && <span className="block text-sm text-ink-soft">{text}</span>}
      </span>
      <Icon name="next" className="size-5 text-ink-soft" />
    </>
  )
  return href === undefined ? (
    <button
      type="button"
      className={style}
      disabled={disabled}
      onClick={onClick}
    >
      {content}
    </button>
  ) : (
    <a href={href} className={style}>
      {content}
    </a>
  )
}
