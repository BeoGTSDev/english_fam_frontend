import type { AppLanguage } from '../../../shared/i18n/language'
import { Icon } from '../../../shared/ui/Icon'

export type SessionNoticeCode =
  | 'expired'
  | 'ended'
  | 'sign-out-unconfirmed'
  | 'unverified'

const copy: Record<AppLanguage, Record<SessionNoticeCode, string>> = {
  en: {
    expired: 'You were signed out because time was up. Please sign in again.',
    ended: 'You were signed out. Please sign in again.',
    'sign-out-unconfirmed':
      'You are signed out on this device, but the server could not confirm it.',
    unverified: 'The connection is weak. What you see may not be up to date.',
  },
  vi: {
    expired: 'Đã hết giờ nên bạn được đăng xuất. Hãy đăng nhập lại nhé.',
    ended: 'Bạn đã được đăng xuất. Hãy đăng nhập lại nhé.',
    'sign-out-unconfirmed':
      'Đã đăng xuất trên máy này nhưng máy chủ chưa xác nhận được.',
    unverified: 'Kết nối đang yếu. Nội dung bạn thấy có thể chưa mới nhất.',
  },
}

export function SessionNotice({
  code,
  language,
}: {
  code: SessionNoticeCode
  language: AppLanguage
}) {
  return (
    <p
      role="status"
      lang={language}
      className="flex items-center justify-center gap-2 bg-warning-soft px-4 py-3 text-center text-ink"
    >
      <Icon name="alert" className="size-5 shrink-0 text-warning" />
      {copy[language][code]}
    </p>
  )
}
