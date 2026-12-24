import { languageOf } from '../../shared/i18n/language'
import type { SchoolGrade } from './accounts.types'
import { AppError } from '../../shared/errors/app-error'

const en = {
  accounts: 'Accounts',
  myProfile: 'My profile',
  accountsIntro:
    'Only an administrator can create accounts. Give each person their email and password yourself.',
  create: 'Create an account',
  role: 'Account type',
  STUDENT: 'Student',
  GUARDIAN: 'Guardian',
  ADMIN: 'Administrator',
  name: 'Name',
  email: 'Email for signing in',
  password: 'First password',
  passwordHint:
    'At least 12 characters. Write it down now, because it is not shown again.',
  suggest: 'Suggest a password',
  closeForm: 'Close form',
  manage: 'Manage',
  search: 'Search by name or email',
  show: 'Show',
  all: 'All',
  noMatch: 'No account matches.',
  noMatchHint: 'Try another name, or show all account types.',
  showPassword: 'Show password',
  language: 'App language',
  submitCreate: 'Create account',
  created: 'Account created for',
  ACTIVE: 'Active',
  SUSPENDED: 'Paused',
  DISABLED: 'Deleted',
  pause: 'Pause',
  remove: 'Delete',
  reactivate: 'Reactivate',
  restore: 'Restore',
  newPassword: 'Set a new password',
  newPasswordLabel: 'New password',
  newPasswordEffect:
    'The old password stops working, and this person is signed out everywhere.',
  newPasswordSave: 'Save new password',
  newPasswordSaved: 'New password set for',
  inUse: 'In use',
  deleted: 'Deleted accounts',
  deletedIntro:
    'These people cannot sign in. Their learning data is kept, and you can restore an account at any time.',
  noDeleted: 'No deleted accounts.',
  deletedOn: 'Deleted on',
  removeSaved: 'Account deleted:',
  restoreSaved: 'Account restored:',
  confirmPause: 'This person will be signed out and cannot sign in. Pause',
  confirmRemove:
    'This person will be signed out and cannot sign in. The learning data is kept, and you can restore the account under Deleted accounts. Delete',
  placement: {
    REQUIRED: 'Placement test: not started',
    IN_PROGRESS: 'Placement test: in progress',
    COMPLETED: 'Placement test: finished',
    RETEST_REQUIRED: 'Placement test: needs a retest',
    OVERRIDDEN: 'Placement test: skipped',
  },
  grade: 'Set school grade',
  gradeLabel: 'School grade',
  gradeHint:
    'The placement test starts at the level of this grade. Change it every new school year.',
  gradeSave: 'Save grade',
  gradeSaved: 'School grade saved for',
  noGrade: 'No grade yet',
  gradeName: (grade: SchoolGrade) =>
    grade === 'PRESCHOOL'
      ? 'Preschool'
      : grade === 'ADULT'
        ? 'Adult'
        : `Grade ${grade.slice(6)}`,
  skip: 'Skip placement test',
  skipReason: 'Why can this student skip the placement test?',
  skipHint:
    'Only administrators can see the reason. The app will not know the English level of this student.',
  skipSaved: 'Placement test skipped for',
  unskip: 'Require placement test',
  confirmUnskip: 'This person will have to take the placement test. Require it',
  unskipSaved: 'Placement test required again for',
  confirm: 'Yes, continue',
  cancel: 'Cancel',
  statusChanged: 'Account updated:',
  assignments: 'Guardians and students',
  assignmentsIntro:
    'A guardian can only follow the students you link to them here.',
  guardian: 'Guardian',
  chooseGuardian: 'Choose a guardian',
  student: 'Student to link',
  chooseStudent: 'Choose a student',
  link: 'Link student',
  linked: 'Linked students',
  noneLinked: 'No students are linked to this guardian yet.',
  noGuardians: 'There are no guardian accounts yet. Create one first.',
  noStudents: 'There are no other active students to link.',
  unlink: 'Unlink',
  confirmUnlink:
    'The guardian will no longer be able to follow this student. Unlink',
  linkSaved: 'Student linked:',
  unlinkSaved: 'Student unlinked:',
  loading: 'Loading…',
  working: 'Saving…',
  retry: 'Try again',
  errors: {
    ACCOUNT_PROVISIONING_REJECTED:
      'This email is already used by another account. It may be a deleted one, which you can restore.',
    ASSIGNMENT_ALREADY_ACTIVE: 'This student is already linked.',
    PLACEMENT_OVERRIDE_NOT_ALLOWED:
      'This student has already started the placement test, so it cannot be skipped.',
    PLACEMENT_NOT_OVERRIDDEN: 'The placement test is already required.',
    ASSIGNMENT_ALREADY_REVOKED: 'This student was already unlinked.',
    validation: 'Please check the details and try again.',
    forbidden: 'Your account is not allowed to do this.',
    uncertain:
      'The server did not confirm this. Press the same button again to check. It will not be done twice.',
    load: 'The list could not be loaded.',
    other: 'This could not be done. Please try again.',
  },
}
export type AccountsCopy = typeof en
const vi: AccountsCopy = {
  accounts: 'Tài khoản',
  myProfile: 'Hồ sơ của tôi',
  accountsIntro:
    'Chỉ quản trị viên tạo được tài khoản. Bạn tự đưa email và mật khẩu cho từng người.',
  create: 'Tạo tài khoản',
  role: 'Loại tài khoản',
  STUDENT: 'Học sinh',
  GUARDIAN: 'Phụ huynh',
  ADMIN: 'Quản trị viên',
  name: 'Tên',
  email: 'Email để đăng nhập',
  password: 'Mật khẩu đầu tiên',
  passwordHint:
    'Ít nhất 12 ký tự. Hãy ghi lại ngay, vì mật khẩu sẽ không hiện lại.',
  suggest: 'Gợi ý mật khẩu',
  closeForm: 'Đóng biểu mẫu',
  manage: 'Quản lý',
  search: 'Tìm theo tên hoặc email',
  show: 'Hiển thị',
  all: 'Tất cả',
  noMatch: 'Không có tài khoản nào khớp.',
  noMatchHint: 'Thử tên khác, hoặc hiện tất cả loại tài khoản.',
  showPassword: 'Hiện mật khẩu',
  language: 'Ngôn ngữ của ứng dụng',
  submitCreate: 'Tạo tài khoản',
  created: 'Đã tạo tài khoản cho',
  ACTIVE: 'Đang hoạt động',
  SUSPENDED: 'Tạm dừng',
  DISABLED: 'Đã xóa',
  pause: 'Tạm dừng',
  remove: 'Xóa',
  reactivate: 'Mở lại',
  restore: 'Khôi phục',
  newPassword: 'Đặt mật khẩu mới',
  newPasswordLabel: 'Mật khẩu mới',
  newPasswordEffect:
    'Mật khẩu cũ sẽ không dùng được nữa, và người này bị đăng xuất ở mọi nơi.',
  newPasswordSave: 'Lưu mật khẩu mới',
  newPasswordSaved: 'Đã đặt mật khẩu mới cho',
  inUse: 'Đang dùng',
  deleted: 'Tài khoản đã xóa',
  deletedIntro:
    'Những người này không đăng nhập được. Dữ liệu học vẫn được giữ, và bạn khôi phục được bất cứ lúc nào.',
  noDeleted: 'Chưa có tài khoản nào bị xóa.',
  deletedOn: 'Đã xóa lúc',
  removeSaved: 'Đã xóa tài khoản:',
  restoreSaved: 'Đã khôi phục tài khoản:',
  confirmPause:
    'Người này sẽ bị đăng xuất và không đăng nhập được. Tạm dừng tài khoản',
  confirmRemove:
    'Người này sẽ bị đăng xuất và không đăng nhập được. Dữ liệu học vẫn được giữ, và bạn khôi phục được trong mục Tài khoản đã xóa. Xóa tài khoản',
  placement: {
    REQUIRED: 'Bài đầu vào: chưa làm',
    IN_PROGRESS: 'Bài đầu vào: đang làm',
    COMPLETED: 'Bài đầu vào: đã làm xong',
    RETEST_REQUIRED: 'Bài đầu vào: cần làm lại',
    OVERRIDDEN: 'Bài đầu vào: được miễn',
  },
  grade: 'Chọn lớp',
  gradeLabel: 'Lớp đang học',
  gradeHint:
    'Bài đầu vào bắt đầu ở mức của lớp này. Bạn nhớ đổi mỗi khi lên lớp mới.',
  gradeSave: 'Lưu lớp',
  gradeSaved: 'Đã lưu lớp cho',
  noGrade: 'Chưa chọn lớp',
  gradeName: (grade) =>
    grade === 'PRESCHOOL'
      ? 'Mầm non'
      : grade === 'ADULT'
        ? 'Người lớn'
        : `Lớp ${grade.slice(6)}`,
  skip: 'Miễn bài đầu vào',
  skipReason: 'Vì sao học sinh này được miễn bài đầu vào?',
  skipHint:
    'Chỉ quản trị viên xem được lý do. Ứng dụng sẽ không biết trình độ tiếng Anh của học sinh này.',
  skipSaved: 'Đã miễn bài đầu vào cho',
  unskip: 'Yêu cầu làm bài đầu vào',
  confirmUnskip: 'Người này sẽ phải làm bài đầu vào. Yêu cầu làm bài',
  unskipSaved: 'Đã yêu cầu làm lại bài đầu vào cho',
  confirm: 'Đúng, tiếp tục',
  cancel: 'Hủy',
  statusChanged: 'Đã cập nhật tài khoản:',
  assignments: 'Phụ huynh và học sinh',
  assignmentsIntro:
    'Phụ huynh chỉ theo dõi được những học sinh mà bạn gán cho họ ở đây.',
  guardian: 'Phụ huynh',
  chooseGuardian: 'Chọn phụ huynh',
  student: 'Học sinh cần gán',
  chooseStudent: 'Chọn học sinh',
  link: 'Gán học sinh',
  linked: 'Học sinh đã gán',
  noneLinked: 'Phụ huynh này chưa được gán học sinh nào.',
  noGuardians: 'Chưa có tài khoản phụ huynh. Hãy tạo trước.',
  noStudents: 'Không còn học sinh đang hoạt động nào để gán.',
  unlink: 'Bỏ gán',
  confirmUnlink: 'Phụ huynh sẽ không theo dõi được học sinh này nữa. Bỏ gán',
  linkSaved: 'Đã gán học sinh:',
  unlinkSaved: 'Đã bỏ gán học sinh:',
  loading: 'Đang tải…',
  working: 'Đang lưu…',
  retry: 'Thử lại',
  errors: {
    ACCOUNT_PROVISIONING_REJECTED:
      'Email này đã dùng cho tài khoản khác. Có thể đó là tài khoản đã xóa, bạn khôi phục lại được.',
    ASSIGNMENT_ALREADY_ACTIVE: 'Học sinh này đã được gán rồi.',
    PLACEMENT_OVERRIDE_NOT_ALLOWED:
      'Học sinh này đã bắt đầu bài đầu vào nên không miễn được nữa.',
    PLACEMENT_NOT_OVERRIDDEN: 'Bài đầu vào vốn đang được yêu cầu.',
    ASSIGNMENT_ALREADY_REVOKED: 'Học sinh này đã được bỏ gán rồi.',
    validation: 'Hãy kiểm tra lại thông tin rồi thử lại.',
    forbidden: 'Tài khoản của bạn không được làm việc này.',
    uncertain:
      'Máy chủ chưa xác nhận. Hãy bấm lại đúng nút đó để kiểm tra. Việc này sẽ không bị làm hai lần.',
    load: 'Không tải được danh sách.',
    other: 'Chưa làm được. Hãy thử lại.',
  },
}

export const accountsCopy = (locale: string): AccountsCopy =>
  languageOf(locale) === 'vi' ? vi : en

/** Server text is never shown; only known codes select a message. */
export function errorMessage(error: unknown, c: AccountsCopy): string {
  if (!(error instanceof AppError)) return c.errors.other
  if (
    error.code === 'ACCOUNT_PROVISIONING_REJECTED' ||
    error.code === 'ASSIGNMENT_ALREADY_ACTIVE' ||
    error.code === 'PLACEMENT_OVERRIDE_NOT_ALLOWED' ||
    error.code === 'PLACEMENT_NOT_OVERRIDDEN' ||
    error.code === 'ASSIGNMENT_ALREADY_REVOKED'
  )
    return c.errors[error.code]
  if (error.kind === 'validation') return c.errors.validation
  if (error.kind === 'forbidden') return c.errors.forbidden
  if (error.kind === 'retryable-dependency' || error.kind === 'unknown')
    return c.errors.uncertain
  return c.errors.other
}
