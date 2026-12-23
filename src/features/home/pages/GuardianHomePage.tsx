import { languageOf } from '../../../shared/i18n/language'
import { EmptyState } from '../../../shared/ui/ui'
import { Welcome } from '../components/Welcome'

const copy = {
  en: {
    hello: 'Hello',
    intro: 'Follow how your students are doing in English.',
    title: 'Progress is not ready yet',
    text: 'This page will show the students linked to you once progress tracking is built.',
  },
  vi: {
    hello: 'Xin chào',
    intro: 'Theo dõi việc học tiếng Anh của các con.',
    title: 'Phần theo dõi tiến độ chưa sẵn sàng',
    text: 'Khi làm xong, trang này sẽ hiện những học sinh được gán cho bạn.',
  },
}

export function GuardianHomePage({
  locale,
  displayName,
}: {
  locale: string
  displayName: string
}) {
  const c = copy[languageOf(locale)]
  return (
    <div className="space-y-8">
      <Welcome title={`${c.hello}, ${displayName}!`}>{c.intro}</Welcome>
      <EmptyState icon="users" title={c.title}>
        {c.text}
      </EmptyState>
    </div>
  )
}
