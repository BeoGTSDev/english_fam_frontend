import { familyTimeZone, languageOf } from '../../shared/i18n/language'
import type { ChangeGroup, WarningKind } from './operations-api'

const en = {
  title: 'Monitoring',
  loading: 'Loading…',
  failed: 'The system could not be checked.',
  retry: 'Try again',
  refresh: 'Reload',
  ok: 'Everything is working',
  starting: 'The server is starting',
  startingText:
    'The free server sleeps when nobody uses it. This takes up to a minute.',
  again: 'Asking once more…',
  checked: (time: string) => `Checked at ${time}`,
  since: (time: string) => `Since ${time}`,
  checkNow: 'Check now',
  details: 'What to do',
  OFFLINE: {
    title: 'You have no internet',
    text: 'This device is not connected. The page goes on by itself.',
  },
  problems: {
    SERVER_DOWN: {
      title: 'The server does not answer',
      text: 'Nobody can use the website right now.',
      steps: [
        'Open Render and choose english-fam-backend.',
        'Suspended: this month’s free traffic is used up, and it comes back on the 1st.',
        'Failed: press Manual Deploy, then Deploy latest commit.',
      ],
      link: 'https://dashboard.render.com',
    },
    DATABASE_DOWN: {
      title: 'The database does not answer',
      text: 'Nobody can sign in or study right now.',
      steps: [
        'Open Supabase and choose the EnglishFam project.',
        'Paused: press Restore and wait a few minutes.',
        'Otherwise wait 10 minutes, then check again.',
      ],
      link: 'https://supabase.com/dashboard',
    },
    DATABASE_SLOW: {
      title: 'The database is slow',
      text: 'Pages open more slowly, but everything works. It usually passes by itself.',
    },
    SERVER_SLOW: {
      title: 'The server is slow',
      text: 'Pages open more slowly, but everything works. It usually passes by itself.',
    },
    SERVER_BUSY: {
      title: 'The network is congested',
      text: 'Far more visits than usual arrive at once. If your family is not online, somebody else is calling the website.',
    },
    SERVER_ERRORS: {
      title: 'Some requests failed',
      text: 'Somebody may have had to press a button twice.',
    },
    BACKGROUND_DELAYED: {
      title: 'Progress is updated late',
      text: 'Students can go on; what they handed in is saved. If it stays, restart the server on Render.',
    },
    PLAN_TRAFFIC: {
      title: 'The free traffic is nearly used up',
      text: 'At 100%, Render stops the website until the 1st of next month.',
      steps: [
        'Open Render, then Billing, to see the exact number.',
        'Use the website less until the 1st.',
      ],
      link: 'https://dashboard.render.com/billing',
    },
    PLAN_STORAGE: {
      title: 'The free storage is nearly full',
      text: 'At 100%, nothing new can be saved.',
      steps: [
        'Open Supabase, then Usage, to see the exact number.',
        'Free some space or choose a larger plan.',
      ],
      link: 'https://supabase.com/dashboard',
    },
  } as Record<
    WarningKind | 'SERVER_DOWN',
    { title: string; text: string; steps?: string[]; link?: string }
  >,
  open: (link: string): string =>
    link.includes('render') ? 'Open Render' : 'Open Supabase',
  response: 'Database response',
  fast: 'Fast',
  oneSlow: 'Slow this once',
  slow: 'Slow',
  late: 'Progress is late',
  network: 'Network',
  healthy: 'Healthy',
  congested: 'Congested',
  unknown: 'Not measured',
  fromHere: (ms: string) => `${ms} from here`,
  yourSide: 'Your own connection',
  serverSide: 'The server',
  tooMany: 'Too many visits',
  traffic: 'Requests today',
  signIns: (count: number) => `${count} sign-in${count === 1 ? '' : 's'}`,
  tests: (count: number) => `${count} in a test`,
  someFailed: 'Some failed',
  plan: 'Free plan used',
  planTraffic: (used: string, of: string) => `${used} of ${of} GB sent`,
  planStorage: (used: string, of: string) => `${used} of ${of} MB stored`,
  chart: 'Response time',
  visits: 'Requests',
  slowLine: 'Slow',
  slowest: (ms: string) => `slowest ${ms}`,
  requests: (count: string) => `${count} requests`,
  range: 'Time shown',
  ranges: { '24h': '24 hours', '7d': '7 days', '30d': '30 days' },
  measuringSince: (day: string) => `Measured since ${day}.`,
  gaps: 'Gaps are times when the server slept.',
  noPoints: 'The first numbers come in a few minutes.',
  todo: 'Waiting for you',
  nothingToDo: 'Nothing is waiting.',
  tasks: {
    questions: 'Approve placement questions',
    lessons: 'Approve lessons',
    tasks: 'Approve writing tasks',
    words: 'Approve words',
    results: 'Decide placement results',
    grades: 'Students without a grade',
  },
  past: 'Earlier warnings',
  history: 'Recent changes',
  seeAll: 'See all',
  all: 'All changes',
  back: 'Monitoring',
  noHistory: 'No change has been recorded yet.',
  noMatch: 'Nothing was changed in that time.',
  more: 'Show older changes',
  today: 'Today',
  yesterday: 'Yesterday',
  filters: {
    time: 'Time',
    all: 'All',
    day: 'Today',
    week: '7 days',
    month: '30 days',
    custom: 'Choose date and time',
    noCustom: 'Clear date and time',
    from: 'From',
    to: 'To',
    hour: 'Hour',
    kind: 'Type',
    kinds: { ACCOUNTS: 'Accounts', CONTENT: 'Content', RESULTS: 'Results' },
    anyKind: 'Every type',
    person: 'Person',
    anyone: 'Everybody',
    date: { day: 'Day', month: 'Month', year: 'Year', none: '—' },
    wrongOrder: '“To” has to be later than “From”.',
  },
  erased: 'Deleted account',
  failedMark: 'Did not succeed',
  other: 'Other change',
  items: (count: number) => `${count} item${count === 1 ? '' : 's'}`,
  times: (count: number) => `${count} times`,
  actions: {
    ACCOUNT_PROVISIONED: 'Account created',
    ACCOUNT_PROVISION_FAILED: 'Creating an account',
    ACCOUNT_STATUS_CHANGED: 'Account status changed',
    ACCOUNT_PASSWORD_RESET: 'New password set',
    ACCOUNT_DETAILS_CHANGED: 'Account details changed',
    ACCOUNT_PASSWORD_VIEWED: 'Password viewed',
    ACCOUNT_PROVISIONING_REJECTED: 'Creating an account',
    OWN_PASSWORD_CHANGED: 'Changed their own password',
    ACCOUNT_ERASED: 'Account deleted permanently',
    DELETION_CODE_CHANGED: 'Deletion code set',
    DELETION_CODE_REJECTED: 'Wrong deletion code entered',
    STUDENT_GRADE_CHANGED: 'School grade changed',
    GUARDIAN_ASSIGNMENT_CREATED: 'Guardian linked to a student',
    GUARDIAN_ASSIGNMENT_REVOKED: 'Guardian link removed',
    PLACEMENT_OVERRIDDEN: 'Placement test skipped',
    PLACEMENT_OVERRIDE_REVOKED: 'Placement test required again',
    CURRICULUM_VERSION_APPROVED: 'Curriculum approved',
    QUESTION_BATCH_APPROVED: 'Placement questions approved',
    QUESTION_VERSION_APPROVED: 'Question approved',
    QUESTION_CREATED: 'Question created',
    LESSON_RELEASED: 'Lessons published',
    LESSON_VERSION_PUBLISHED: 'Lessons published',
    ASSESSMENT_BLUEPRINT_CREATED: 'Placement test prepared',
    ASSESSMENT_BLUEPRINT_VERSION_CREATED: 'Placement test prepared',
    ASSESSMENT_BLUEPRINT_VERSION_APPROVED: 'Placement test opened',
    ASSESSMENT_STARTED: 'Placement test started',
    ASSESSMENT_RESUMED: 'Placement test continued',
    ASSESSMENT_SUBMITTED: 'Placement test sent in',
    ASSESSMENT_FINALIZED: 'Placement test marked',
    ASSESSMENT_REVIEWED: 'Placement result decided',
    QUESTION_VERSION_CREATED: 'Questions written',
    QUESTION_VERSION_DRAFT_UPDATED: 'Questions edited',
    QUESTION_VERSION_REVIEW_SUBMITTED: 'Questions sent for approval',
    QUESTION_VERSION_DEPRECATED: 'Questions withdrawn',
    WRITING_TASKS_APPROVED: 'Writing tasks approved',
    VOCABULARY_WORDS_APPROVED: 'Words approved',
    LESSON_VERSION_APPROVED: 'Lessons approved',
    LESSON_VERSION_REVIEW_SUBMITTED: 'Lessons sent for approval',
    ACTIVITY_VERSION_APPROVED: 'Exercises approved',
    ACTIVITY_VERSION_PUBLISHED: 'Exercises published',
    ACTIVITY_VERSION_REVIEW_SUBMITTED: 'Exercises sent for approval',
    CURRICULUM_VERSION_CREATED: 'Curriculum prepared',
    CURRICULUM_IMPORT_CREATED: 'Curriculum loaded',
    CURRICULUM_IMPORT_VALIDATED: 'Curriculum checked',
    CONTENT_IMPORT_CREATED: 'Content loaded',
    CONTENT_IMPORT_VALIDATED: 'Content checked',
    CONTENT_IMPORT_MATERIALIZED: 'Content saved',
    CONTENT_UPLOAD_INTENT_CREATED: 'File upload started',
    CONTENT_ASSET_FINALIZED: 'File uploaded',
    CONTENT_ASSET_APPROVED: 'File approved',
    WRITING_PIECE_MARKED: 'Writing marked',
    ASSESSMENT_ANSWER_ACCEPTED: 'Placement answers sent',
    ASSESSMENT_DEADLINE_APPLIED: 'Placement time ran out',
    GUARDIAN_RELATIONSHIP_CHANGED: 'Relationship changed',
    OWN_DETAILS_CHANGED: 'Changed their own details',
  } as Record<string, string>,
}
const vi: typeof en = {
  title: 'Theo dõi hệ thống',
  loading: 'Đang tải…',
  failed: 'Không kiểm tra được hệ thống.',
  retry: 'Thử lại',
  refresh: 'Tải lại',
  ok: 'Mọi thứ đang chạy tốt',
  starting: 'Máy chủ đang khởi động',
  startingText: 'Máy chủ miễn phí ngủ khi không ai dùng. Đợi khoảng 1 phút.',
  again: 'Đang hỏi lại…',
  checked: (time: string) => `Kiểm tra lúc ${time}`,
  since: (time: string) => `Từ ${time}`,
  checkNow: 'Kiểm tra ngay',
  details: 'Xem chi tiết',
  OFFLINE: {
    title: 'Máy của bạn mất mạng',
    text: 'Thiết bị này chưa có internet. Có mạng lại là trang tự chạy tiếp.',
  },
  problems: {
    SERVER_DOWN: {
      title: 'Máy chủ không trả lời',
      text: 'Lúc này chưa ai dùng được web.',
      steps: [
        'Mở Render, chọn english-fam-backend.',
        'Nếu thấy Suspended: đã hết lượng miễn phí tháng này, ngày 1 sẽ chạy lại.',
        'Nếu thấy Failed: bấm Manual Deploy, rồi Deploy latest commit.',
      ],
      link: 'https://dashboard.render.com',
    },
    DATABASE_DOWN: {
      title: 'Cơ sở dữ liệu không trả lời',
      text: 'Lúc này chưa ai đăng nhập hay học được.',
      steps: [
        'Mở Supabase, chọn dự án EnglishFam.',
        'Nếu thấy Paused: bấm Restore rồi đợi vài phút.',
        'Nếu không, đợi 10 phút rồi kiểm tra lại.',
      ],
      link: 'https://supabase.com/dashboard',
    },
    DATABASE_SLOW: {
      title: 'Cơ sở dữ liệu trả lời chậm',
      text: 'Trang mở chậm hơn nhưng vẫn dùng được. Thường sẽ tự hết.',
    },
    SERVER_SLOW: {
      title: 'Máy chủ trả lời chậm',
      text: 'Trang mở chậm hơn nhưng vẫn dùng được. Thường sẽ tự hết.',
    },
    SERVER_BUSY: {
      title: 'Mạng đang nghẽn',
      text: 'Lượt truy cập cùng lúc cao hơn bình thường rất nhiều. Nếu nhà mình không ai dùng thì có người lạ đang gọi vào web.',
    },
    SERVER_ERRORS: {
      title: 'Có lượt truy cập bị lỗi',
      text: 'Có người có thể đã phải bấm lại.',
    },
    BACKGROUND_DELAYED: {
      title: 'Tiến độ cập nhật trễ',
      text: 'Học sinh vẫn học được, bài đã nộp vẫn được lưu. Nếu kéo dài, hãy khởi động lại máy chủ trên Render.',
    },
    PLAN_TRAFFIC: {
      title: 'Sắp hết lượng truyền tải miễn phí',
      text: 'Khi đủ 100%, Render dừng web đến ngày 1 tháng sau.',
      steps: [
        'Mở Render, vào Billing để xem con số chính xác.',
        'Dùng web ít lại cho đến ngày 1.',
      ],
      link: 'https://dashboard.render.com/billing',
    },
    PLAN_STORAGE: {
      title: 'Sắp hết chỗ lưu trữ miễn phí',
      text: 'Khi đủ 100%, web không lưu thêm được gì.',
      steps: [
        'Mở Supabase, vào Usage để xem con số chính xác.',
        'Dọn bớt dữ liệu hoặc chọn gói lớn hơn.',
      ],
      link: 'https://supabase.com/dashboard',
    },
  },
  open: (link: string): string =>
    link.includes('render') ? 'Mở Render' : 'Mở Supabase',
  response: 'Cơ sở dữ liệu trả lời',
  fast: 'Nhanh',
  oneSlow: 'Lần này hơi chậm',
  slow: 'Chậm',
  late: 'Tiến độ trễ',
  network: 'Mạng',
  healthy: 'Khỏe',
  congested: 'Nghẽn',
  unknown: 'Chưa đo được',
  fromHere: (ms: string) => `${ms} từ máy bạn`,
  yourSide: 'Do mạng phía bạn',
  serverSide: 'Do máy chủ',
  tooMany: 'Quá nhiều lượt',
  traffic: 'Lượt truy cập hôm nay',
  signIns: (count: number) => `${count} lần đăng nhập`,
  tests: (count: number) => `${count} bài đang làm`,
  someFailed: 'Có lượt bị lỗi',
  plan: 'Gói miễn phí đã dùng',
  planTraffic: (used: string, of: string) => `Truyền ${used}/${of} GB`,
  planStorage: (used: string, of: string) => `Lưu ${used}/${of} MB`,
  chart: 'Tốc độ trả lời',
  visits: 'Lượt truy cập',
  slowLine: 'Chậm',
  slowest: (ms: string) => `chậm nhất ${ms}`,
  requests: (count: string) => `${count} lượt`,
  range: 'Khoảng thời gian',
  ranges: { '24h': '24 giờ', '7d': '7 ngày', '30d': '30 ngày' },
  measuringSince: (day: string) => `Bắt đầu đo từ ${day}.`,
  gaps: 'Khoảng trống là lúc máy chủ ngủ.',
  noPoints: 'Vài phút nữa sẽ có số đo đầu tiên.',
  todo: 'Việc cần bạn',
  nothingToDo: 'Không có việc nào đang chờ.',
  tasks: {
    questions: 'Duyệt câu hỏi đầu vào',
    lessons: 'Duyệt bài học',
    tasks: 'Duyệt bài viết',
    words: 'Duyệt từ vựng',
    results: 'Duyệt kết quả đầu vào',
    grades: 'Học sinh chưa có lớp',
  },
  past: 'Cảnh báo đã qua',
  history: 'Thay đổi gần đây',
  seeAll: 'Xem tất cả',
  all: 'Tất cả thay đổi',
  back: 'Theo dõi hệ thống',
  noHistory: 'Chưa có thay đổi nào.',
  noMatch: 'Không có thay đổi nào trong khoảng này.',
  more: 'Xem thay đổi cũ hơn',
  today: 'Hôm nay',
  yesterday: 'Hôm qua',
  filters: {
    time: 'Thời gian',
    all: 'Tất cả',
    day: 'Hôm nay',
    week: '7 ngày',
    month: '30 ngày',
    custom: 'Chọn ngày giờ',
    noCustom: 'Bỏ chọn ngày giờ',
    from: 'Từ',
    to: 'Đến',
    hour: 'Giờ',
    kind: 'Loại',
    kinds: { ACCOUNTS: 'Tài khoản', CONTENT: 'Nội dung', RESULTS: 'Kết quả' },
    anyKind: 'Mọi loại',
    person: 'Người',
    anyone: 'Mọi người',
    date: { day: 'Ngày', month: 'Tháng', year: 'Năm', none: '—' },
    wrongOrder: '“Đến” phải sau “Từ”.',
  },
  erased: 'Tài khoản đã xóa',
  failedMark: 'Không thành công',
  other: 'Thay đổi khác',
  items: (count: number) => `${count} mục`,
  times: (count: number) => `${count} lần`,
  actions: {
    ACCOUNT_PROVISIONED: 'Tạo {n} tài khoản',
    ACCOUNT_PROVISION_FAILED: 'Tạo tài khoản',
    ACCOUNT_STATUS_CHANGED: 'Đổi trạng thái tài khoản',
    ACCOUNT_PASSWORD_RESET: 'Đặt mật khẩu mới',
    ACCOUNT_DETAILS_CHANGED: 'Sửa thông tin tài khoản',
    ACCOUNT_PASSWORD_VIEWED: 'Xem mật khẩu',
    ACCOUNT_PROVISIONING_REJECTED: 'Tạo tài khoản',
    OWN_PASSWORD_CHANGED: 'Tự đổi mật khẩu',
    ACCOUNT_ERASED: 'Xóa vĩnh viễn tài khoản',
    DELETION_CODE_CHANGED: 'Đặt mã xóa vĩnh viễn',
    DELETION_CODE_REJECTED: 'Nhập sai mã xóa vĩnh viễn',
    STUDENT_GRADE_CHANGED: 'Đổi lớp của học sinh',
    GUARDIAN_ASSIGNMENT_CREATED: 'Gán phụ huynh cho học sinh',
    GUARDIAN_ASSIGNMENT_REVOKED: 'Bỏ gán phụ huynh',
    PLACEMENT_OVERRIDDEN: 'Miễn bài đầu vào',
    PLACEMENT_OVERRIDE_REVOKED: 'Yêu cầu làm lại bài đầu vào',
    CURRICULUM_VERSION_APPROVED: 'Duyệt chương trình học',
    QUESTION_BATCH_APPROVED: 'Duyệt {n} câu hỏi đầu vào',
    QUESTION_VERSION_APPROVED: 'Duyệt {n} câu hỏi',
    QUESTION_CREATED: 'Tạo {n} câu hỏi',
    LESSON_RELEASED: 'Đăng {n} bài học',
    LESSON_VERSION_PUBLISHED: 'Đăng {n} bài học',
    ASSESSMENT_BLUEPRINT_CREATED: 'Chuẩn bị bài đầu vào',
    ASSESSMENT_BLUEPRINT_VERSION_CREATED: 'Chuẩn bị bài đầu vào',
    ASSESSMENT_BLUEPRINT_VERSION_APPROVED: 'Mở bài đầu vào',
    ASSESSMENT_STARTED: 'Bắt đầu bài đầu vào',
    ASSESSMENT_RESUMED: 'Làm tiếp bài đầu vào',
    ASSESSMENT_SUBMITTED: 'Nộp bài đầu vào',
    ASSESSMENT_FINALIZED: 'Chấm bài đầu vào',
    ASSESSMENT_REVIEWED: 'Duyệt kết quả đầu vào',
    QUESTION_VERSION_CREATED: 'Soạn {n} câu hỏi',
    QUESTION_VERSION_DRAFT_UPDATED: 'Sửa {n} câu hỏi',
    QUESTION_VERSION_REVIEW_SUBMITTED: 'Gửi duyệt {n} câu hỏi',
    QUESTION_VERSION_DEPRECATED: 'Gỡ {n} câu hỏi',
    WRITING_TASKS_APPROVED: 'Duyệt {n} bài viết',
    VOCABULARY_WORDS_APPROVED: 'Duyệt {n} từ vựng',
    LESSON_VERSION_APPROVED: 'Duyệt {n} bài học',
    LESSON_VERSION_REVIEW_SUBMITTED: 'Gửi duyệt {n} bài học',
    ACTIVITY_VERSION_APPROVED: 'Duyệt {n} bài tập',
    ACTIVITY_VERSION_PUBLISHED: 'Đăng {n} bài tập',
    ACTIVITY_VERSION_REVIEW_SUBMITTED: 'Gửi duyệt {n} bài tập',
    CURRICULUM_VERSION_CREATED: 'Chuẩn bị chương trình học',
    CURRICULUM_IMPORT_CREATED: 'Nạp chương trình học',
    CURRICULUM_IMPORT_VALIDATED: 'Kiểm tra chương trình học',
    CONTENT_IMPORT_CREATED: 'Nạp nội dung',
    CONTENT_IMPORT_VALIDATED: 'Kiểm tra nội dung',
    CONTENT_IMPORT_MATERIALIZED: 'Lưu nội dung',
    CONTENT_UPLOAD_INTENT_CREATED: 'Bắt đầu tải tệp lên',
    CONTENT_ASSET_FINALIZED: 'Tải {n} tệp lên',
    CONTENT_ASSET_APPROVED: 'Duyệt {n} tệp',
    WRITING_PIECE_MARKED: 'Chấm {n} bài viết',
    ASSESSMENT_ANSWER_ACCEPTED: 'Trả lời {n} câu đầu vào',
    ASSESSMENT_DEADLINE_APPLIED: 'Hết giờ bài đầu vào',
    GUARDIAN_RELATIONSHIP_CHANGED: 'Đổi quan hệ',
    OWN_DETAILS_CHANGED: 'Tự sửa thông tin',
  },
}
export type OperationsCopy = typeof en
export const operationsCopy = (locale: string) =>
  languageOf(locale) === 'vi' ? vi : en

/** Vietnam time everywhere, as the server groups the days. */
export function operationsFormat(locale: string, c: OperationsCopy) {
  const date = (options: Intl.DateTimeFormatOptions) => {
    const format = new Intl.DateTimeFormat(locale, {
      timeZone: familyTimeZone,
      hourCycle: 'h23',
      ...options,
    })
    return (value: string | number) => format.format(new Date(value))
  }
  const number = new Intl.NumberFormat(locale)
  const time = date({ hour: '2-digit', minute: '2-digit' })
  const day = date({ day: 'numeric', month: 'numeric' })
  const now = Date.now()
  const dayName = (value: string | number) =>
    dayOf(value) === dayOf(now)
      ? c.today
      : dayOf(value) === dayOf(now - 86_400_000)
        ? c.yesterday
        : day(value)
  return {
    time,
    day,
    dayName,
    exactTime: date({ timeStyle: 'medium' }),
    /** Only the time for today, otherwise with its day. */
    moment: (value: string | number) =>
      dayOf(value) === dayOf(now)
        ? time(value)
        : `${time(value)}, ${dayName(value)}`,
    number: (value: number) => number.format(value),
    ms: (value: number) => `${number.format(value)} ms`,
  }
}
export type OperationsFormat = ReturnType<typeof operationsFormat>

/** The calendar day in Vietnam, such as 2026-12-24. */
export const dayOf = (value: string | number) =>
  new Date(value).toLocaleDateString('sv-SE', { timeZone: familyTimeZone })

/** "Duyệt 123 câu hỏi đầu vào": how many it was belongs into the sentence. */
export function changeTitle(
  c: OperationsCopy,
  { action, items, actor, target }: ChangeGroup,
) {
  const text = c.actions[action] ?? c.other
  const many = items > 1
  const counted = text.includes('{n}')
  const title = counted ? text.replace('{n} ', many ? `${items} ` : '') : text
  // The name is not repeated for what people do to their own account.
  const about =
    target && target !== actor && action !== 'ACCOUNT_ERASED'
      ? `${title}: ${personName(c, target)}`
      : title
  return many && !counted ? `${about}, ${c.times(items)}` : about
}

/** The name the server leaves when an account was deleted permanently. */
export const personName = (c: OperationsCopy, name: string) =>
  name === 'Erased account' ? c.erased : name
