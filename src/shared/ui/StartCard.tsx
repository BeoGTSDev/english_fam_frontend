import { Button, buttonClass, Card } from './ui'

/** What to do now, with the only filled button around. */
export function StartCard({
  title,
  text,
  action,
  disabled,
  ...go
}: {
  title: string
  text?: string
  action: string
  disabled?: boolean
} & ({ href: string } | { onStart: () => void })) {
  const wide = 'w-full sm:w-auto'
  return (
    <Card className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 p-4">
      <div className="min-w-0 grow basis-64">
        <p className="text-lg font-bold">{title}</p>
        {text && <p className="text-sm text-ink-soft">{text}</p>}
      </div>
      {'href' in go ? (
        <a href={go.href} className={`${buttonClass()} ${wide}`}>
          {action}
        </a>
      ) : (
        <Button className={wide} disabled={disabled} onClick={go.onStart}>
          {action}
        </Button>
      )}
    </Card>
  )
}
